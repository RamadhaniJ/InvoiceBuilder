from django.db import transaction
from django.db.models import Sum
from rest_framework import serializers
from invoices.models import InvoiceItem, InvoiceMain
from projects.models import Project


# helpers 
def total_billed_for_project(project):
    return (
        InvoiceMain.objects.filter(project=project)
        .aggregate(total=Sum("amount_to_pay"))["total"]
        or 0
    )


 

class MiniProjectDataForInvoiceSerializer(serializers.ModelSerializer):
    client_name = serializers.CharField(source="client.full_name")
    class Meta:
        model = Project
        fields = (
            "id","title","cost","currency",
            "start_date","due_date",
            "client_name"
        )




class InvoiceItemsLinkedSerializer(serializers.ModelSerializer):
    total = serializers.DecimalField(required=False, allow_null=True, max_digits=12, decimal_places=2)
    class Meta:
        model = InvoiceItem
        fields = (
                "id",
                "title","quantity",
                "unit_price","currency",
                "total","position"
            )
    def validate(self, attrs):
        quantity = attrs.get("quantity")
        unit_price = attrs.get("unit_price")

        if quantity is not None and unit_price is not None:
             attrs["total"] =  quantity * unit_price
        return super().validate(attrs)






# ═══════════════════════════════════════════════════════════════
# 1. CREATE FIRST INVOICE
# ═══════════════════════════════════════════════════════════════
class MainInvoiceSerializer(serializers.ModelSerializer):
    project = serializers.PrimaryKeyRelatedField(
        queryset = Project.objects.all()
    )
    invoice_items = InvoiceItemsLinkedSerializer(many =True)
    class Meta:
        model = InvoiceMain
        fields = (
                "id", "project",
                "amount_to_pay","currency",
                "invoice_items"
                )
        read_only_fields = ("id",)

    def validate(self, attrs):
        request = self.context["request"]
        if not getattr(request.user, "required_fields_ok", False):
            raise serializers.ValidationError(
                {"detail": "Complete your company profile first."}
            )


        project = attrs.get("project")
        amount = attrs.get("amount_to_pay")
        currency = attrs.get("currency")

        if not project:
            raise serializers.ValidationError({"detail":"select project to continue"})

        if project.currency != currency:
            raise serializers.ValidationError({"detail":f"Currencies miss match, select currency in '{project.currency}' to continue"})

        if amount is None:
                 raise serializers.ValidationError({"detail": "Amount is required."})
        if amount <= 0:
                   raise serializers.ValidationError({"detail": "Amount must be greater than zero."})
        if amount > project.cost:
               raise serializers.ValidationError(
                        {"detail": f"Invoice amount exceeds project cost ({project.cost} {project.currency})."}
                            )
        
        return super().validate(attrs)


    @transaction.atomic()
    def create(self, validated_data):
        items_data = validated_data.pop("invoice_items", [])

        project = validated_data.get("project")
        amount = validated_data.get("amount_to_pay")
        invoice_type = "FULL_INVOICE"
        if amount < project.cost:
            invoice_type = "PROFORMA_INVOICE"

        invoice = InvoiceMain.objects.create(
            invoice_type = invoice_type, 
            **validated_data
        )

        InvoiceItem.objects.bulk_create([
            InvoiceItem(
                invoice=invoice,
                title=item.get("title") or "",
                quantity=item["quantity"],
                unit_price=item["unit_price"],
                currency=item["currency"],
                total=item["quantity"] * item["unit_price"],  # bulk_create haitoi save()
                position=item.get("position", idx),
            )
            for idx, item in enumerate(items_data)
         ])
        return invoice

    



# ═══════════════════════════════════════════════════════════════
# 2. GENERATE MANUAL (from existing proforma)
# ═══════════════════════════════════════════════════════════════
class GenerateInvoiceManualSerializer(serializers.ModelSerializer):
    invoice_items = InvoiceItemsLinkedSerializer(many=True)

    class Meta:
        model = InvoiceMain
        fields = (
            "id", "amount_to_pay", "currency",
            "invoice_items", "project",
        )
        read_only_fields = ("id", "project")  

    def validate(self, attrs):
        amount = attrs.get("amount_to_pay")
        currency = attrs.get("currency")
        project = self.context.get("project")

        if not project:
            raise serializers.ValidationError({"project": "Project missing."})
        if project.currency != currency:
            raise serializers.ValidationError(
                {"currency": f"Project uses {project.currency}."}
            )
        if amount is None:
            raise serializers.ValidationError({"amount_to_pay": "Amount is required."})
        if amount <= 0:
            raise serializers.ValidationError(
                {"amount_to_pay": "Amount must be greater than zero."}
            )

        # ═══ FIX: billing-based, sio payment-based ═══
        already_billed = total_billed_for_project(project)
        remaining_to_bill = project.cost - already_billed

        if remaining_to_bill <= 0:
            raise serializers.ValidationError(
                {"detail": "Project is already fully billed."}
            )
        if amount > remaining_to_bill:
            raise serializers.ValidationError(
                {"amount_to_pay": f"Amount exceeds remaining balance ({remaining_to_bill} {project.currency})."}
            )

        return super().validate(attrs)

    @transaction.atomic()
    def create(self, validated_data):
        items_data = validated_data.pop("invoice_items", [])
        project = self.context["project"]
        amount = validated_data["amount_to_pay"]

        already_billed = total_billed_for_project(project)
        invoice_type = (
            "FULL_INVOICE"
            if (already_billed + amount) == project.cost
            else "PROFORMA_INVOICE"
        )

        invoice = InvoiceMain.objects.create(
            invoice_type=invoice_type,
            project = project,
            **validated_data
        )

        InvoiceItem.objects.bulk_create([
            InvoiceItem(
                invoice=invoice,
                title=item.get("title") or "",
                quantity=item["quantity"],
                unit_price=item["unit_price"],
                currency=item["currency"],
                total=item["quantity"] * item["unit_price"],
                position=item.get("position", idx),
            )
            for idx, item in enumerate(items_data)
        ])
        return invoice







    









#--------------------------------------------------------------
# WHEN USER WANT TO CREATE INDIVIDUAL, UPDATE OR DELETE 
class InvoiceItemsManagerSerializer(serializers.ModelSerializer):
    invoice = serializers.PrimaryKeyRelatedField(
        queryset = InvoiceMain.objects.all()
    )
    total = serializers.DecimalField(required=False, allow_null=True, max_digits=12, decimal_places=2)

    class Meta:
        model = InvoiceItem
        fields = (
                "id","invoice",
                "title","quantity",
                "unit_price","currency",
                "total","position"
            )
    def validate(self, attrs):
        quantity = attrs.get("quantity") or getattr(self.instance, "quantity", None)
        unit_price = attrs.get("unit_price") or getattr(self.instance, "unit_price", None)
        
        if unit_price is not None and quantity is not None:
             attrs["total"] = quantity * unit_price
        invoice = attrs.get("invoice")
        if not invoice:
            raise serializers.ValidationError({"detail":"Invoice id is required"})
    
        return super().validate(attrs)













#-------------------------------------------------------------
# LISTING INVOICES BY CATEGORIZE BY PROJECT 
class ListInvoiceItemsSerializer(serializers.ModelSerializer):
    class Meta:
        model = InvoiceItem
        fields = (
            "id","title","quantity",
            "unit_price","currency",
            "total","position"
        )





class ListInvoiceSerializer(serializers.ModelSerializer):
    invoice_items = ListInvoiceItemsSerializer(many = True)
    class Meta:
        model = InvoiceMain
        fields = (
            "id", "invoice_type","invoice_code",
            "amount_to_pay","currency","created_at",
            "invoice_items"
        )



 


class MainInvoicesFolderData(serializers.ModelSerializer):
     client_name = serializers.CharField(source="client.full_name")
     client_company = serializers.CharField(source="client.company_name", required=False, allow_null=True)

     total_billed = serializers.SerializerMethodField()
     remaining_to_bill = serializers.SerializerMethodField()

     client_project = ListInvoiceSerializer(many = True)
     class Meta:
          model = Project
          fields = (
               "id","project_code","title",
               "start_date","due_date","cost","currency",

               "client_name","client_company",

               "client_project",

               "remaining_to_bill","total_billed",
          )

     def get_total_billed(self, obj):
        return sum(
            inv.amount_to_pay or 0
            for inv in (obj.client_project.all() if hasattr(obj, "client_project") else obj.invoices.all())
        )

     def get_remaining_to_bill(self, obj):
        return float(obj.cost) - float(self.get_total_billed(obj))








