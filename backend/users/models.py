from django.db import models
from django.contrib.auth.models import PermissionsMixin, AbstractBaseUser, BaseUserManager
from uuid6 import uuid7

# Create your models here.
 
 
class CustomBaseUserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("Email  is required")

        email = self.normalize_email(email=email)
        user = self.model(email = email, **extra_fields)
        if password:
           user.set_password(password)
        else:
            user.set_unusable_password()
        user.save(using = self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_staff", True)

        return self.create_user(email=email,  password=password, **extra_fields)



class CustomUser(AbstractBaseUser, PermissionsMixin):
    id = models.UUIDField(default=uuid7, primary_key=True, editable=False)
    email = models.EmailField(unique=True)

    google_id = models.CharField(max_length=255, unique=True, blank=True, null=True)
    auth_provider = models.CharField(
        max_length=10,
        choices=[
            ("Google","Google"),
            ("Email","Email"),
        ],
        default="Email"
    )
    

    joined_at = models.DateTimeField(auto_now_add=True)

    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)

    objects = CustomBaseUserManager()
    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []

    @property
    def required_fields_ok(self):
        try:
            return self.user_company.required_fields_ok
        except CompanyData.DoesNotExist:
            return False

    def __str__(self):
        return self.email






 
class CompanyData(models.Model):
    id = models.UUIDField(default=uuid7, primary_key=True, editable=False)
    owner = models.OneToOneField(CustomUser, on_delete=models.CASCADE, related_name="user_company")

    company_name = models.CharField(
        max_length=200, 
        blank=True, null=True
     )
    company_address = models.CharField(
          max_length=255,
          help_text="Sekei, Arusha, Tanzania",
          blank=True, null=True
        )
    company_phone = models.CharField(
        max_length=20, 
        blank=True, null=True 
      )
    company_email = models.EmailField(blank=True, null=True)
    company_website = models.CharField(max_length=200, blank=True, null=True)

    company_tin_number = models.CharField(max_length=30, blank=True, null=True)
    company_logo = models.ImageField(upload_to="companyLogo/", blank=True, null=True)

    required_fields_ok = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.owner} -By- {self.company_name}"
    



class PaymentWay(models.Model):
    id = models.UUIDField(default=uuid7, primary_key=True, editable=False)
    company = models.ForeignKey(
        CompanyData,
        on_delete=models.SET_NULL,
        related_name="payment_ways", 
        blank=True, null=True
    )
    payment_network = models.CharField(help_text="CRDB BANK, MPESA...", max_length=100)
    account_name = models.CharField(max_length=100)
    account_number = models.CharField(max_length=100)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.payment_network} - {self.account_name}"

 


