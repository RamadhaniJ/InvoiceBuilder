from allauth.socialaccount.adapter import DefaultSocialAccountAdapter
from rest_framework.exceptions import ValidationError
from Users.models import CustomUserModel


class CustomSocialAccountAdapter(DefaultSocialAccountAdapter):

    def pre_social_login(self, request, sociallogin):
        path = request.path.lower()

        if "authenticate/user/google" in path:
            if not sociallogin.is_existing:
                raise ValidationError("Tafadhali jisajili kwanza kama Mwajiri au Mfanyakazi.")
            
    

    def save_user(self, request, sociallogin, form=None):

        user = super().save_user(request, sociallogin, form)
        path = request.path.lower()


        if not user.role:
            if "jobseeker/google/login" in path:
                user.role = "WORKER"
            elif "employer/google/login" in path:
                user.role =  "EMPLOYER"
            
            user.save()

        return user