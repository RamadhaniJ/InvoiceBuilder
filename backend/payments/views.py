from pathlib import Path
import base64
from io import BytesIO
from django.http import HttpResponse
from django.template.loader import render_to_string
from playwright.sync_api import sync_playwright
from weasyprint import HTML
from django.utils import timezone
from barcode import Code128
from barcode.writer import ImageWriter

from django.db.models import Q, When,Case, Value, IntegerField
from django.shortcuts import render, get_object_or_404
from rest_framework.response import Response
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from payments.models import ProjectPaymentRecord, Receipt
from invoices.models import InvoiceMain
from payments.serializer import (
    MiniListInvoiceDataSerializer, ProjectPaymentRecordSerializer,
    ListProjectPaymentRecordSerializer
 ) 
from rest_framework.views import APIView

from users.authentication import CustomJWTCookieAuth

# Create your views here.
 
class MiniListInvoiceDataView(generics.ListAPIView):
    authentication_classes = [CustomJWTCookieAuth]
    permission_classes = [IsAuthenticated]
    serializer_class = MiniListInvoiceDataSerializer

    def get_queryset(self):
        queryset = InvoiceMain.objects.filter(
            project__client__added_by = self.request.user
        )

        query = self.request.query_params.get("search","").strip()
        if query:
            queryset = queryset.filter(
                   Q(project__title__icontains = query) |
                   Q(project__client__full_name__icontains = query) | 
                   Q(invoice_code__icontains = query)
                ).annotate(
                    priority = Case(
                        When(invoice_code__istartswith = query, then=Value(1)),
                        When(project__title__istartswith = query, then=Value(2)),
                        When(project__client__full_name__istartswith = query, then=Value(3)),
                        default=Value(4),
                        output_field=IntegerField(),
                    )

            ).order_by('priority')
        return queryset[:6]



class CreateProjectPaymentRecordsView(generics.CreateAPIView):
    authentication_classes = [CustomJWTCookieAuth]
    permission_classes = [IsAuthenticated]
    serializer_class = ProjectPaymentRecordSerializer



class UpdateDeleteProjectPaymentRecordsView(generics.RetrieveUpdateDestroyAPIView):
    authentication_classes = [CustomJWTCookieAuth]
    permission_classes = [IsAuthenticated]
    serializer_class = ProjectPaymentRecordSerializer
    lookup_field = "id"

    def get_queryset(self):
        return ProjectPaymentRecord.objects.filter(
            invoice__project__client__added_by = self.request.user
        )


class ListProjectPaymentRecordsView(generics.ListAPIView):
    authentication_classes = [CustomJWTCookieAuth]
    permission_classes = [IsAuthenticated]
    serializer_class =ListProjectPaymentRecordSerializer

    def get_queryset(self):
        return ProjectPaymentRecord.objects.filter(
            invoice__project__client__added_by = self.request.user
        ).select_related(
            "invoice",
            "invoice__project",
            "invoice__project__client",
            "confirmed_by",
        ).prefetch_related(
            'payment_receipts'
        )





def render_thermal_pdf_with_playwright(html_string):
    """Render HTML into a continuous 80mm thermal roll PDF with auto-height."""
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        page = browser.new_page()
        
        page.set_viewport_size({"width": 302, "height": 800})
        
        page.set_content(html_string, wait_until="load")
        content_height = page.evaluate("document.documentElement.scrollHeight")
        
        pdf_bytes = page.pdf(
            width="80mm",
            height=f"{content_height}px",
            print_background=True,
            margin={"top": "0mm", "bottom": "0mm", "left": "0mm", "right": "0mm"},
        )
        
        browser.close()
        return pdf_bytes
    

def generate_barcode_data_uri(data):
    """Generate Code128 barcode → base64 data URI (PNG)."""
    if not data:
        return None
    try:
        barcode_obj = Code128(str(data), writer=ImageWriter())
        buffer = BytesIO()
        barcode_obj.write(
            buffer,
            options={
                "module_width": 0.3,
                "module_height": 10.0,
                "font_size": 8,
                "text_distance": 4.0,
                "quiet_zone": 3.0,
            },
        )
        b64 = base64.b64encode(buffer.getvalue()).decode()
        return f"data:image/png;base64,{b64}"
    except Exception:
        return None



def amount_to_words(amount, currency="TZS"):
    """Convert amount to words (English, simplified)."""
    try:
        value = int(float(amount))
    except (ValueError, TypeError):
        return ""
    if value < 0:
        return ""
    if value == 0:
        return f"Zero {currency} Only"

    ones = ["", "one", "two", "three", "four", "five", "six", "seven",
            "eight", "nine", "ten", "eleven", "twelve", "thirteen",
            "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"]
    tens = ["", "", "twenty", "thirty", "forty", "fifty",
            "sixty", "seventy", "eighty", "ninety"]

    def _words(n):
        if n < 20:
            return ones[n]
        if n < 100:
            return tens[n // 10] + (" " + ones[n % 10] if n % 10 else "")
        if n < 1000:
            return ones[n // 100] + " hundred" + (
                " and " + _words(n % 100) if n % 100 else ""
            )
        if n < 1_000_000:
            return _words(n // 1000) + " thousand" + (
                " " + _words(n % 1000) if n % 1000 else ""
            )
        if n < 1_000_000_000:
            return _words(n // 1_000_000) + " million" + (
                " " + _words(n % 1_000_000) if n % 1_000_000 else ""
            )
        return str(n)

    return f"{_words(value).strip().title()} {currency} Only"




class HandleReceiptDownloadView(APIView):
    authentication_classes = [CustomJWTCookieAuth]
    permission_classes = [IsAuthenticated]

    def get(self, request, id):
        payment = get_object_or_404(
            ProjectPaymentRecord.objects.select_related(
                "invoice__project__client__added_by__user_company"
            ).prefetch_related("payment_receipts"),
            id=id,
            invoice__project__client__added_by=request.user,
        )

        invoice = payment.invoice
        project = invoice.project if invoice else None
        client = project.client if project else None
        company = (
            client.added_by.user_company
            if client and client.added_by
            else None
        )

        if not company:
            return HttpResponse(
                "Company profile missing. Complete company details first.",
                status=400,
                content_type="text/plain",
            )

        receipt = payment.payment_receipts.first()
        if not receipt:
            return HttpResponse(
                "Receipt not found for this payment.",
                status=404,
                content_type="text/plain",
            )

        # Items paid
        items_paid = payment.items_paid
        if isinstance(items_paid, str):
            items_paid = [s.strip() for s in items_paid.split(",") if s.strip()]
        elif not isinstance(items_paid, list):
            items_paid = []

        # Logo
        logo_data_uri = None
        if company.company_logo:
            try:
                logo_path = Path(company.company_logo.path)
                if logo_path.exists():
                    mime = {
                        ".png": "image/png",
                        ".jpg": "image/jpeg",
                        ".jpeg": "image/jpeg",
                        ".webp": "image/webp",
                    }.get(logo_path.suffix.lower(), "image/png")
                    with open(logo_path, "rb") as f:
                        logo_data_uri = (
                            f"data:{mime};base64,"
                            f"{base64.b64encode(f.read()).decode()}"
                        )
            except Exception:
                logo_data_uri = None

        # Barcode
        barcode_data_uri = generate_barcode_data_uri(receipt.receipt_bar_code)

        paid_at_display = (
            payment.paid_at.strftime("%B %d, %Y · %I:%M %p")
            if payment.paid_at
            else "—"
        )

        context = {
            "receipt": receipt,
            "payment": payment,
            "company": company,
            "project": project,
            "client": client,
            "invoice": invoice,
            "items_paid": items_paid,
            "logo_data_uri": logo_data_uri,
            "barcode_data_uri": barcode_data_uri,
            "paid_at_display": paid_at_display,
            "amount_in_words": amount_to_words(
                payment.amount_paid, payment.currency
            ),
        }

        try:
            html_string = render_to_string(
                "receipts/receipt_pdf.html",
                context=context,
                request=request,
            )
            pdf_bytes = render_thermal_pdf_with_playwright(
                html_string
            )
            
        except Exception as e:
            return HttpResponse(
                f"PDF generation failed: {e}",
                status=500,
                content_type="text/plain",
            )

        filename = f"{receipt.receipt_code}.pdf"
        response = HttpResponse(pdf_bytes, content_type="application/pdf")
        response["Content-Disposition"] = f'attachment; filename="{filename}"'
        response["Cache-Control"] = "private, max-age=60"
        return response






