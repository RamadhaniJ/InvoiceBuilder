import re
import uuid
from uuid6 import uuid7
from projects.models import Project
from django.db import models, transaction

# Create your models here.
 
      
   
class InvoiceMain(models.Model):
    id = models.UUIDField(default=uuid7, primary_key=True, editable=False)
    invoice_type = models.CharField(
        max_length = 100, 
        choices=[
            ("PROFORMA_INVOICE","Proforma_Invoice"),
            ("FULL_INVOICE","Full_Invoice"),
        ],
    )
 
    project = models.ForeignKey(
        Project,
        on_delete=models.SET_NULL,
        related_name = "client_project",
        blank=True, null=True
    )

  
    invoice_code = models.CharField(max_length=100, unique=True, blank=True, null=True)

    amount_to_pay = models.DecimalField(decimal_places=2, max_digits=12, blank=True, null=True)
    currency = models.CharField(max_length=5, 
                                choices=[
                                    ("TZS","TZS"),
                                    ("USD","USD"),
                                    ("EUR","EUR"),
                                    ("KES","KES"),
                                    ("UGX","UGX"),
                                    ("GBP","GBP"),
                                    ], default="TZS")


    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs): 
        if not self.invoice_code:
            START_FROM = 279

            with transaction.atomic():
                existing_codes = ( 
                    InvoiceMain.objects.select_for_update()
                    .filter(invoice_code__startswith = "INV-")
                    .values_list("invoice_code", flat=True)
                )

                max_num = START_FROM
                for code in existing_codes:
                    match = re.fullmatch(r"INV-(\d+)", code or "")
                    if match:
                        num = int(match.group(1))
                        if num > max_num:
                            max_num = num

                self.invoice_code = f"INV-{max_num + 1:05d}"

        super().save(*args, **kwargs)
 
    def __str__(self):
        return f"#{self.invoice_code} - {self.invoice_type}"





class InvoiceItem(models.Model): 
    id = models.UUIDField(primary_key=True, editable=False, default=uuid7)

    invoice = models.ForeignKey(InvoiceMain, on_delete=models.CASCADE, related_name="invoice_items")
    title =models.CharField(max_length=255, blank=True, null=True)
    quantity = models.DecimalField(max_digits=10, decimal_places=2, default=1)
    unit_price = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=5, 
                                choices=[
                                    ("TZS","TZS"),
                                    ("USD","USD"),
                                    ("EUR","EUR"),
                                    ("KES","KES"),
                                    ("UGX","UGX"),
                                    ("GBP","GBP"),
                                    ], default="TZS")

    total = models.DecimalField(max_digits=12, decimal_places=2)
    position = models.PositiveIntegerField(default=0, help_text="Help to arrange in order 1,2...")
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        self.total = self.quantity * self.unit_price
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.invoice.invoice_code} ({self.total})"



  
 
 