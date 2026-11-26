from django.contrib import admin
from invoices.models import InvoiceItem, InvoiceMain

# Register your models here.


@admin.register(InvoiceMain)
class InvoiceMainAdmin(admin.ModelAdmin):
    list_display = ["invoice_type","invoice_code","project","amount_to_pay","currency"]



 
@admin.register(InvoiceItem)
class InvoiceItemAdmin(admin.ModelAdmin):
    list_display = ["invoice","title","quantity","unit_price","currency"]



 