from django.db import models
from users.models import CustomUser
from uuid6 import uuid7
import uuid
  
# Create your models here.  
  
  

class ClientInformation(models.Model):
    id = models.UUIDField(editable=False, default=uuid7, primary_key=True)

    added_by = models.ForeignKey(CustomUser, on_delete=models.PROTECT, related_name="client_information")

    full_name = models.CharField(max_length=200)
    company_name = models.CharField(max_length=200, blank=True, null=True)
    email_address = models.EmailField(blank=True, null=True)

    phone_number = models.CharField(max_length=20, blank=True, null=True)
    address = models.CharField(max_length=100, blank=True, null=True)
    tin_number = models.CharField(max_length=50, blank=True, null=True)

    updated_at = models.DateTimeField(auto_now=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta: 
        ordering = ("-created_at",)

    def __str__(self):
        return f"Client  '{self.full_name}'"

 
 
 