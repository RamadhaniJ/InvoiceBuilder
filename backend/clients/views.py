from django.shortcuts import render
from clients.serializer import ClientInformationManagerSerializer
from clients.models import ClientInformation
from users.authentication import CustomJWTCookieAuth

from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated


# Create your views here.

class ListCreateClientInformationView(generics.ListCreateAPIView):
    authentication_classes = [CustomJWTCookieAuth]
    permission_classes = [IsAuthenticated]
    serializer_class = ClientInformationManagerSerializer

    def get_queryset(self):
        return ClientInformation.objects.filter(
            added_by = self.request.user
        )


class UpdateDeleteClientInformationView(generics.RetrieveUpdateDestroyAPIView):
    authentication_classes = [CustomJWTCookieAuth]
    permission_classes = [IsAuthenticated]
    serializer_class = ClientInformationManagerSerializer
    lookup_field = "id"

    def get_queryset(self):
        return ClientInformation.objects.filter(
            added_by = self.request.user
        )

