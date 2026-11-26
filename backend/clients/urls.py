from django.urls import path
from clients.views import (
    ListCreateClientInformationView,
    UpdateDeleteClientInformationView,
) 


urlpatterns = [
    path('create/list/client/', ListCreateClientInformationView.as_view(), name="create_list_client_information"),
    path('update/delete/client/<uuid:id>/', UpdateDeleteClientInformationView.as_view(), name="update_delete_client_information"),
] 