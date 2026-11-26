import base64
from pathlib import Path
from django.db import transaction
from django.shortcuts import render
from django.db.models import Q, Case, IntegerField, Value, When

from django.http import HttpResponse
from django.template.loader import render_to_string
from playwright.sync_api import sync_playwright
from weasyprint import HTML
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated

from invoices.models import InvoiceItem, InvoiceMain
from invoices.serializers import (
         MiniProjectDataForInvoiceSerializer,
         MainInvoiceSerializer,


         InvoiceItemsManagerSerializer,
         MainInvoicesFolderData,

         GenerateInvoiceManualSerializer,
         total_billed_for_project
      )


 
from users.authentication import CustomJWTCookieAuth
from projects.models import Project

# 1. MINI 
class MiniProjectDataForInvoiceView(generics.ListAPIView):
    authentication_classes = [CustomJWTCookieAuth]
    permission_classes = [IsAuthenticated]
    serializer_class = MiniProjectDataForInvoiceSerializer

    def get_queryset(self):
        queryset  =  Project.objects.filter(
            client__added_by = self.request.user,
            status__in = ["PENDING","IN_PROGRESS"]
        )
        query = self.request.query_params.get("search","").strip()

        if query :
              queryset = queryset.filter(
                    Q(title__icontains = query) |
                    Q(project_code__icontains = query) |
                    Q(client__full_name__icontains = query)
              ).annotate(
                    priority = Case(
                          When(title__iexact = query, then=Value(1)),
                          When(title__istartswith = query, then=Value(2)),
                          When(client__full_name__iexact=query, then=Value(1)),
                          When(client__full_name__istartswith=query, then=Value(2)),

                          default=Value(3),
                          output_field=IntegerField()
                    )
              ).order_by("priority", "title")

        return queryset[:7]
        
    


# 2. INVOICES 
class CreateInvoiceView(generics.CreateAPIView):
        authentication_classes = [CustomJWTCookieAuth]
        permission_classes = [IsAuthenticated]
        serializer_class = MainInvoiceSerializer
    

class UpdateDeleteInvoiceView(generics.RetrieveUpdateDestroyAPIView):
        authentication_classes = [CustomJWTCookieAuth]
        permission_classes = [IsAuthenticated]
        serializer_class = MainInvoiceSerializer
        lookup_field = "id"

        def get_queryset(self):
              return InvoiceMain.objects.filter(
                    project__client__added_by = self.request.user
              )




# 3. INVOICES ITEMS 
class CreateInvoiceItemsView(generics.CreateAPIView):
        authentication_classes = [CustomJWTCookieAuth]
        permission_classes = [IsAuthenticated]
        serializer_class = InvoiceItemsManagerSerializer
    


class UpdateDeleteInvoiceItemsView(generics.RetrieveUpdateDestroyAPIView):
        authentication_classes = [CustomJWTCookieAuth]
        permission_classes = [IsAuthenticated]
        serializer_class = InvoiceItemsManagerSerializer
        lookup_field = "id"

        def get_queryset(self):
              return InvoiceItem.objects.filter(
                   invoice__project__client__added_by = self.request.user
              )

 

 




class ListInvoicesDataView(generics.ListAPIView):
         authentication_classes = [CustomJWTCookieAuth]
         permission_classes = [IsAuthenticated]
         serializer_class = MainInvoicesFolderData

         def get_queryset(self):
            return Project.objects.filter(
                       client__added_by = self.request.user
                            ).prefetch_related(
                                  "client_project__invoice_items"
                            )



def render_a4_pdf_with_playwright(html_string):
    """Render HTML into a crisp A4 PDF using headless Chromium."""
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--no-sandbox", "--disable-dev-shm-usage"])
        page = browser.new_page()

        page.set_content(html_string, wait_until="load")

        pdf_bytes = page.pdf(
            format="A4",
            print_background=True,
            margin={
                "top": "10mm",
                "bottom": "10mm",
                "left": "10mm",
                "right": "10mm",
            },
        )

        browser.close()
        return pdf_bytes
    

# 3. DOWNLOADING 
class DownloadInvoicePDFView(APIView):
      authentication_classes = [CustomJWTCookieAuth]
      permission_classes = [IsAuthenticated]


      def get(self, request, id):

            invoice = get_object_or_404(
                  InvoiceMain.objects.select_related(
                        "project__client__added_by__user_company"
                  ).prefetch_related(
                        'invoice_items',
                        'project__project_scope',
                        'project__client__added_by__user_company__payment_ways'
                  ),
                  id = id,
                  project__client__added_by = request.user,
            )

            project = invoice.project
            client = project.client if project else None
            company = client.added_by.user_company if client and client.added_by else None

            if not company:
                  return HttpResponse(
                        "Company profile missing", status=400
                  )

            items = list(invoice.invoice_items.all())

            total_amount = sum((i.total or 0) for i in items)
            paid_amount = invoice.amount_to_pay or 0
            project_cost = project.cost or 0
            project_currency = project.currency or "USD"

            previous_paid = 0
            final_remaining = max(project_cost - previous_paid - paid_amount, 0)

            payment_ways  = list(company.payment_ways.all()[:2])
            logo_uri = None
            if company.company_logo:
                  try:
                        logo_path = Path(company.company_logo.path)
                        if logo_path.exists():
                              mime = {
                                       ".png": "image/png",
                                       ".jpg": "image/jpeg",
                                       ".jpeg": "image/jpeg",
                                       ".webp": "image/webp",
                              }.get(logo_path.suffix.lower(), 'image/png')
                              with open(logo_path, 'rb') as f:
                                    logo_uri = f"data:{mime};base64,{base64.b64encode(f.read()).decode()}"
                  


                  except Exception:
                        logo_uri = None

                  

            context = {
                        "invoice": invoice,
                        "project": project,
                        "company": company,
                        "customer": {
                        "client_name": client.full_name if client else "",
                        "client_email": client.email_address if client else "",
                        "client_phone": client.phone_number if client else "",
                        "client_company": client.company_name if client else "",
                        },
                        "items": items,
                        "payment_ways": payment_ways,
                        "logo_data_uri": logo_uri,
                        "total_amount": total_amount,
                        "paid_amount": paid_amount,
                        "previous_paid": previous_paid,
                        "final_remaining": final_remaining,
                        "project_cost": project_cost,
                  }


            try:
                  html_string = render_to_string(
                        "invoices/invoice_pdf.html",
                        context=context,
                        request=request
                  )

                  pdf_bytes = render_a4_pdf_with_playwright(
                        html_string
                  )
                  
            except Exception as e:
                  return HttpResponse(
                        f"PDF generation failed {e}",
                        status = 500,
                        content_type="text/plain",
                  )
            
            filename = f"{invoice.invoice_code}.pdf"
            response = HttpResponse(pdf_bytes, content_type="application/pdf")
            response["Content-Disposition"] = f"attachment; filename='{filename}'"
            response["Cache-Control"] = "private, max-age=60"
            return response

    











# ═══════════════════════════════════════════════════════════════
# A. AUTO — one click
# ═══════════════════════════════════════════════════════════════
class GenerateInvoiceAutomaticallyView(APIView):
    authentication_classes = [CustomJWTCookieAuth]
    permission_classes = [IsAuthenticated]

    @transaction.atomic()
    def post(self, request, invoice_id):
        # Ownership check
        invoice = get_object_or_404(
            InvoiceMain,
            id=invoice_id,
            project__client__added_by=request.user,
        )

        if invoice.invoice_type != "PROFORMA_INVOICE":
            return Response(
                {"detail": "Only proforma invoices can be converted."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        project = invoice.project
        if not project:
            return Response(
                {"detail": "Invoice has no project."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # ═══ FIX: billing-based calculation ═══
        already_billed = total_billed_for_project(project)
        remaining = project.cost - already_billed

        if remaining <= 0:
            return Response(
                {"detail": "Project is already fully billed."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Create new invoice
        new_invoice = InvoiceMain.objects.create(
            invoice_type="FULL_INVOICE",
            project=project,
            amount_to_pay=remaining,
            currency=project.currency,
        )

        # Copy items using bulk_create
        items = list(invoice.invoice_items.all())
        if items:
            InvoiceItem.objects.bulk_create([
                InvoiceItem(
                    invoice=new_invoice,
                    title=item.title,
                    quantity=item.quantity,
                    unit_price=item.unit_price,
                    currency=item.currency,
                    total=item.total,
                    position=item.position,
                )
                for item in items
            ])

        return Response(
            {
                "message": f"'{new_invoice.invoice_code}' created for remaining {remaining} {project.currency}.",
                "invoice_id": str(new_invoice.id),
                "invoice_code": new_invoice.invoice_code,
                "amount": str(remaining),
            },
            status=status.HTTP_200_OK,
        )




# ═══════════════════════════════════════════════════════════════
# B. MANUAL — manager adjusts
# ═══════════════════════════════════════════════════════════════
class GenerateInvoiceManualView(APIView):
    authentication_classes = [CustomJWTCookieAuth]
    permission_classes = [IsAuthenticated]

    @transaction.atomic()
    def post(self, request, invoice_id):
        invoice = get_object_or_404(
            InvoiceMain,
            id=invoice_id,
            project__client__added_by=request.user,
        )

        if invoice.invoice_type != "PROFORMA_INVOICE":
            return Response(
                {"detail": "Only proforma invoices can be converted."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        project = invoice.project
        if not project:
            return Response(
                {"detail": "Invoice has no project."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # ═══ FIX: pass data=request.data ═══
        serializer = GenerateInvoiceManualSerializer(
            data=request.data,
            context={"project": project, "request": request},
        )
        serializer.is_valid(raise_exception=True)
        new_invoice = serializer.save()

        # ═══ FIX: use serializer.instance ═══
        return Response(
            {
                "message": f"'{new_invoice.invoice_code}' created successfully.",
                "invoice_id": str(new_invoice.id),
                "invoice_code": new_invoice.invoice_code,
                "amount": str(new_invoice.amount_to_pay),
                "invoice_type": new_invoice.invoice_type,
            },
            status=status.HTTP_200_OK,
        )


    