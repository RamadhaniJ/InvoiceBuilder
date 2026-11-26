from django.db.models.signals import post_save
from django.dispatch import receiver
from users.models import CustomUser, CompanyData


@receiver(post_save, sender=CustomUser)
def create_company_data(sender,  instance, created, **kwargs):
    if created:
        CompanyData.objects.create(owner = instance)





