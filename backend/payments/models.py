import uuid
from uuid6 import uuid7
from django.db import models
from users.models import CustomUser

# Create your models here.
 
  
 
class ProjectPaymentRecord(models.Model):
    id = models.UUIDField(default=uuid7, primary_key=True, editable=False)
 
    items_paid = models.JSONField(default=list, help_text="Logo design, Run Ads...")
    method_used = models.CharField(max_length=100, help_text="cash, bank transfer")
    
    amount_paid = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=5, choices=[
        ("TZS","TZS"),
        ("USD","USD"),
        ("EUR","EUR"),
        ("KES","KES"),
        ("UGX","UGX"),
        ("GBP","GBP"),
    ], default="USD")

    invoice = models.ForeignKey(
        "invoices.InvoiceMain",
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name="payment_records"

    )
    reference_number = models.CharField(max_length=100, blank=True)
    description = models.CharField(max_length=255, blank=True)
    paid_at = models.DateTimeField(blank=True, null=True)
    confirmed_by = models.ForeignKey(CustomUser, on_delete=models.SET_NULL, blank=True, null=True, related_name="confirmed_payments")


    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at",)


    def __str__(self):
        return f"{self.paid_at} ({self.currency}) {self.amount_paid}"







class Receipt(models.Model):
    id = models.UUIDField(default=uuid7, primary_key=True, editable=False)
    
    receipt_code = models.CharField(max_length=250, unique=True, blank=True, null=True)
    receipt_bar_code = models.CharField(max_length=250, unique=True, blank=True, null=True) 
     
    payment_record = models.ForeignKey(                         
        ProjectPaymentRecord,                          
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name="payment_receipts",
    )
    


    total_paid = models.DecimalField(decimal_places=2, max_digits=12)
    currency = models.CharField(max_length=5)
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.receipt_code:
            while True:
                code_handle = f"RCPT-{uuid.uuid4().hex[:8].upper()}"
                if not Receipt.objects.filter(receipt_code = code_handle).exists():
                    self.receipt_code = code_handle
                    break

        if not self.receipt_bar_code:
            while True:
                bar_code_handle = f"BC-{uuid.uuid4().hex[:8].upper()}"

                if not Receipt.objects.filter(receipt_bar_code = bar_code_handle).exists():
                    self.receipt_bar_code = bar_code_handle
                    break

        super().save(*args, **kwargs )





