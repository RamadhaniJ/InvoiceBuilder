from django.urls import path
from projects.views import (
    ShortClientInformationForProjectView,

    CreateProjectView,
    UpdateDeleteProjectView,
    ToggleStatusProjectView,


    CreateProjectScopeView,
    UpdateDeleteProjectScopeView,

    ListAllProjectsDataView
)
 


urlpatterns = [
    path("short/clients/list/", ShortClientInformationForProjectView.as_view(), name="short_client_info_for_project"),

    path("create/project/", CreateProjectView.as_view(), name="create_project"),
    path("update/delete/project/<uuid:id>/", UpdateDeleteProjectView.as_view(), name="update_delete_project"),
    path("toggle/status/project/", ToggleStatusProjectView.as_view(), name="toggle_status_project"),

    path("create/scopes/", CreateProjectScopeView.as_view(), name="create_scopes"),
    path("update/delete/scopes/<uuid:id>/", UpdateDeleteProjectScopeView.as_view(), name="update_delete_scopes"),

    path("list/project-data/", ListAllProjectsDataView.as_view(), name="list_project_data"),
]