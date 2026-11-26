from django.urls import path
from payments.views import (
    MiniListInvoiceDataView,


    CreateProjectPaymentRecordsView,
    UpdateDeleteProjectPaymentRecordsView,
    ListProjectPaymentRecordsView,

    HandleReceiptDownloadView
)


urlpatterns = [
    path('list/mini-invoice/', MiniListInvoiceDataView.as_view(), name="list_mini_invoice_data"),


    path('create/payments/', CreateProjectPaymentRecordsView.as_view(), name="create_payments_records_data"),
    path('update/payments/<uuid:id>/', UpdateDeleteProjectPaymentRecordsView.as_view(), name="update_delete_payments_records_data"),
    path('list/payments/', ListProjectPaymentRecordsView.as_view(), name="list_payments_data"),


    path('download/receipt/<uuid:id>/', HandleReceiptDownloadView.as_view(), name="download_receipt_pdf"),
]