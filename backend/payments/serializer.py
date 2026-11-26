from django.db import transaction
from rest_framework import serializers
from payments.models import ProjectPaymentRecord, Receipt
from invoices.models import InvoiceMain

class MiniListInvoiceDataSerializer(serializers.ModelSerializer):
    project_title = serializers.CharField(source="project.title")
    client_name = serializers.CharField(source="project.client.full_name")
    class Meta:
        model = InvoiceMain
        fields = (
            "id","invoice_code","invoice_type",
            "amount_to_pay","currency",
            "project_title","client_name",
        ) 



class ProjectPaymentRecordSerializer(serializers.ModelSerializer):
    invoice = serializers.PrimaryKeyRelatedField(
        queryset= InvoiceMain.objects.all()
    )
    class Meta:
        model = ProjectPaymentRecord
        fields = (
            "id", "items_paid","method_used",
            "amount_paid","currency",
            "invoice","reference_number",
            "description","paid_at",
            "confirmed_by"
        )
        read_only_fields = ("id","confirmed_by",)

    def validate(self, attrs):
        invoice = attrs.get("invoice")
        currency = attrs.get("currency")
        amount_paid = attrs.get("amount_paid")
        if not invoice:
            raise serializers.ValidationError({"detail":"Please select invoice paid"})

        if not currency or not amount_paid:
            raise serializers.ValidationError({"detail":"currency or amount paid is required"})

        if invoice.project.currency != currency:
            raise serializers.ValidationError({"detail":f"Currency mismatch. Project uses '{invoice.project.currency}'."})
        if amount_paid > invoice.project.cost:
            raise serializers.ValidationError({"detail": f"Amount paid cannot exceed the project cost of {invoice.project.cost}."})
        return super().validate(attrs)

    @transaction.atomic
    def create(self, validated_data):
        user = self.context.get("request").user
        payments = ProjectPaymentRecord.objects.create(
            confirmed_by = user,
            **validated_data
        )

        Receipt.objects.create(
            payment_record = payments,
            total_paid= payments.amount_paid,
            currency= payments.currency  
        )
        return payments











class ListProjectPaymentRecordSerializer(serializers.ModelSerializer):
    invoice_code = serializers.CharField(
        source="invoice.invoice_code"
    )
    invoice_type = serializers.CharField(
            source="invoice.invoice_type"
        )
    project_title = serializers.CharField(
                source="invoice.project.title"
            )
    client_name = serializers.CharField(
                source="invoice.project.client.full_name"
            )
    receipt_code = serializers.SerializerMethodField(source="payment_receipts.receipt_code")
    class Meta: 
        model = ProjectPaymentRecord
        fields = (
            "id", "items_paid","method_used",
            "amount_paid","currency",
            "reference_number",
            "description","paid_at",

            "invoice_code","invoice_type","project_title",
            "client_name",

            "receipt_code"
        )
        read_only_fields = ("id",)


    def get_receipt_code(self, obj):
        receipt = obj.payment_receipts.order_by("-created_at").first()
        return receipt.receipt_code if receipt else None

