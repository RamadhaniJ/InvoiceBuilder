import uuid
from uuid6 import uuid7
from django.db import models
from clients.models import ClientInformation
  
class Project(models.Model): 
    id = models.UUIDField(default=uuid7, primary_key=True, editable=False)
    status = models.CharField(
        max_length=20, 
        choices=[   
            ("PENDING", "Pending"),
            ("IN_PROGRESS", "In Progress"),
            ("COMPLETED", "Completed"),
            ("CANCELLED", "Cancelled"),
        ],  
        default="PENDING",
    )
    project_code = models.CharField(max_length=30, unique=True, blank=True, null=True)
    title = models.CharField(max_length=255)
    start_date = models.DateField(blank=True, null=True)
    due_date = models.DateField(blank=True, null=True)
    client = models.ForeignKey(
        ClientInformation,
        related_name="client_project",
        on_delete=models.SET_NULL,
        blank=True,
        null=True
    )

    description = models.TextField(blank=True, null=True)
    cost = models.DecimalField(max_digits=12, decimal_places=2)
    currency = models.CharField(max_length=5, choices=[
        ("TZS","TZS"), 
        ("USD","USD"),
        ("EUR","EUR"),
        ("KES","KES"),
        ("UGX","UGX"),
        ("GBP","GBP"),
    ], default="USD")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at",)

    def save(self, *args, **kwargs):
        if not self.project_code:
            while True:
                code_handle = f"PRJ-{uuid.uuid4().hex[:8].upper()}"
                if not (Project.objects.filter(project_code = code_handle).exists()):
                    self.project_code = code_handle
                    break

        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.title} - {self.cost}({self.currency})"


 

class ProjectScope(models.Model):
    id = models.UUIDField(primary_key=True, editable=False, default=uuid7)
    scope_name = models.CharField(max_length=255)
    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name="project_scope",
    )

    is_completed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self):
        return self.scope_name
 
  
   