from django.shortcuts import render
from users.authentication import CustomJWTCookieAuth
from clients.models import ClientInformation
from projects.models import Project, ProjectScope
from projects.serializer import ProjectManagerSerializer, ProjectScopeManagerSerializer, ListProjectDataSerializer, ShortClientInfoForProjectSerializer

from rest_framework import generics, status,serializers
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView

# Create your views here.



class ShortClientInformationForProjectView(generics.ListAPIView):
     authentication_classes = [CustomJWTCookieAuth]
     permission_classes = [IsAuthenticated]
     serializer_class = ShortClientInfoForProjectSerializer

     def get_queryset(self):
          return ClientInformation.objects.filter(
               added_by = self.request.user
          ).order_by("-created_at")


class CreateProjectView(generics.CreateAPIView):
    authentication_classes = [CustomJWTCookieAuth]
    permission_classes = [IsAuthenticated]
    serializer_class = ProjectManagerSerializer


class UpdateDeleteProjectView(generics.RetrieveUpdateDestroyAPIView):
    authentication_classes = [CustomJWTCookieAuth]
    permission_classes = [IsAuthenticated]
    serializer_class = ProjectManagerSerializer
    lookup_field = "id"

    def get_queryset(self):
        return Project.objects.filter(
            client__added_by = self.request.user
        )



class ToggleStatusProjectView(APIView):
    authentication_classes = [CustomJWTCookieAuth]
    permission_classes = [IsAuthenticated]


    def post(self, request):
        project_id = request.data.get("project_id")
        status_data = request.data.get("status")
        user = request.user

        if not user.required_fields_ok:
            raise serializers.ValidationError({"detail":"Complete company details first"})
       
        if not project_id:
             return Response({"detail":"Project id is required"}, 
                             status=status.HTTP_400_BAD_REQUEST
                             )
        
        if not status_data or status_data not in ["PENDING", "IN_PROGRESS","COMPLETED","CANCELLED"]:
            raise serializers.ValidationError({"detail":"Status must be one of 'PENDING', 'IN_PROGRESS','COMPLETED','CANCELLED'"})

        
             

        try:
            project = Project.objects.get(
                id = project_id
            )
        except Project.DoesNotExist:
            raise serializers.ValidationError({"detail":"Project not found"})

        if project.status == status_data:
               return Response(
                {"message": f"Project already '{status_data}'."},
                status=status.HTTP_200_OK,
            )


        project.status = status_data
        project.save(update_fields=["status", "updated_at"])
        return Response({"message":f"Successfully project Toggle to '{status_data}' "})

        

        

class CreateProjectScopeView(generics.CreateAPIView):
        authentication_classes = [CustomJWTCookieAuth]
        permission_classes = [IsAuthenticated]
        serializer_class = ProjectScopeManagerSerializer




class UpdateDeleteProjectScopeView(generics.RetrieveUpdateDestroyAPIView):
        authentication_classes = [CustomJWTCookieAuth]
        permission_classes = [IsAuthenticated]
        serializer_class = ProjectScopeManagerSerializer
        lookup_field = "id"

        def get_queryset(self):
            return ProjectScope.objects.filter(
                project__client__added_by = self.request.user
            )




class ListAllProjectsDataView(generics.ListAPIView):
          authentication_classes = [CustomJWTCookieAuth]
          permission_classes = [IsAuthenticated]
          serializer_class = ListProjectDataSerializer

          def get_queryset(self):
               return Project.objects.filter(
                    client__added_by = self.request.user
               )
      
      