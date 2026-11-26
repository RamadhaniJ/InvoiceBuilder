from django.db import transaction
from rest_framework import serializers
from users.models import CustomUser, CompanyData, PaymentWay


 
ALLOWED_MIME_TYPE = ("image/png", "image/jpeg", "image/webp")
MAX_IMAGE_SIZE = 1024 * 1024 * 5

 


class AuthUserShortInfoSerializer(serializers.ModelSerializer):
    required_fields_ok = serializers.BooleanField(read_only = True)
    class Meta:
        model = CustomUser
        fields = (
            "email","required_fields_ok"
        )





class CompanyDataSerializer(serializers.ModelSerializer):
   
    class Meta:
        model = CompanyData
        fields = (
            "id","owner",
            "company_name","company_address",
            "company_phone","company_email",
            "company_website","company_tin_number",
            "company_logo","required_fields_ok",
            "updated_at"
        )
        read_only_fields = ("id","owner","required_fields_ok","updated_at")

    def _val(self, attrs, field):
        if field in attrs:
            return attrs[field]
        return getattr(self.instance, field, None)


    def validate(self, attrs):
        company_name = attrs.get("company_name")
        company_address = attrs.get("company_address")

        company_phone = attrs.get("company_phone")
        company_email = attrs.get("company_email")

        company_website = attrs.get("company_website")
        company_tin = attrs.get("company_tin_number")

        company_logo = attrs.get("company_logo")

        if not (getattr(self.instance, "company_name", None)):
            if not company_name:
                raise serializers.ValidationError({"company_name":"Company Name is required field"})

        if not (getattr(self.instance, "company_address", None)):
            if not company_address:
                raise serializers.ValidationError({"company_address":"Company address is required field"})
        
        if not (getattr(self.instance, "company_phone", None)):
            if not company_phone:
                raise serializers.ValidationError({"company_phone":"Company phone is required field"})


        if not (getattr(self.instance, "company_email", None)):
            if not company_email:
                raise serializers.ValidationError({"company_email":"Company email is required field"})

        if not (getattr(self.instance, "company_website", None)):
            if not company_website:
                raise serializers.ValidationError({"company_website":"Company website is required field"})
        
        if not (getattr(self.instance, "company_tin_number", None)):
            if not company_tin:
                raise serializers.ValidationError({"company_tin_number":"Company tin number phone is required field"})
                                

        existing_logo = getattr(self.instance, "company_logo", None)

        if company_logo:  
            if company_logo.size > MAX_IMAGE_SIZE:
                raise serializers.ValidationError(
                    {"company_logo": f"Your file size {company_logo.size}, but max allowed is 5Mb"}
                )
            if company_logo.content_type not in ALLOWED_MIME_TYPE:
                raise serializers.ValidationError(
                    {"company_logo": f"Invalid type {company_logo.content_type}. Allowed: JPG, PNG, JPEG, WEBP"}
                )
        elif not existing_logo:
            raise serializers.ValidationError({"company_logo": "Company logo is required field"}) 

        all_ok = all([
                self._val(attrs, "company_name"),
                self._val(attrs, "company_address"),
                self._val(attrs, "company_phone"),
                self._val(attrs, "company_email"),
                self._val(attrs, "company_website"),
                self._val(attrs, "company_tin_number"),
                self._val(attrs, "company_logo"),
            ])
        attrs["required_fields_ok"] = all_ok  
        return super().validate(attrs)

    @transaction.atomic()
    def update(self, instance, validated_data):
        user = self.context.get("request").user
      
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.owner = user
        instance.save()
        
        return instance





class PaymentWaysManagerSerializer(serializers.ModelSerializer):
    company = serializers.PrimaryKeyRelatedField(
        read_only=True
    )
    class Meta:
        model = PaymentWay
        fields = (
                "id","company",
                "payment_network", "account_name",
                "account_number","created_at"
            )
        read_only_fields = ("id","company","created_at",)


