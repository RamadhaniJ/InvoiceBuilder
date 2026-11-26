from django.urls import path
from invoices.views import (
    MiniProjectDataForInvoiceView,

    CreateInvoiceView,
    UpdateDeleteInvoiceView,

    CreateInvoiceItemsView,
    UpdateDeleteInvoiceItemsView, 

    ListInvoicesDataView,

    DownloadInvoicePDFView,


    GenerateInvoiceAutomaticallyView,
    GenerateInvoiceManualView
)

urlpatterns = [
    # Shorts info 
    path("min/project-data/", MiniProjectDataForInvoiceView.as_view(), name="minimum_project_data"),
 



    path("create/invoices/", CreateInvoiceView.as_view(), name="create_invoice"),
    path("update/invoices/<uuid:id>/", UpdateDeleteInvoiceView.as_view(), name="update_delete_invoice"),


    path("create/items/", CreateInvoiceItemsView.as_view(), name="create_invoice_items"),
    path("update/items/<uuid:id>/", UpdateDeleteInvoiceItemsView.as_view(), name="update_delete_invoices_items"),


    path("list/invoices-data/", ListInvoicesDataView.as_view(), name="list_invoices_data"),

    path("download/invoices/<uuid:id>/", DownloadInvoicePDFView.as_view(), name="download_invoices_data"),


    path("generate/invoices/auto/<uuid:invoice_id>/", GenerateInvoiceAutomaticallyView.as_view(), name="generate_invoices_automatically"),
    path("generate/invoices/manual/<uuid:invoice_id>/", GenerateInvoiceManualView.as_view(), name="generate_invoices_manual"),


]