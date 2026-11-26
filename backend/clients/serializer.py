from rest_framework import serializers
from clients.models import ClientInformation


class ClientInformationManagerSerializer(serializers.ModelSerializer):
    class Meta:
        model = ClientInformation
        fields = (
            "id", "added_by","full_name","company_name",
            "email_address","phone_number",
            "address","tin_number",
            "created_at"
        )
        read_only_fields = ("id","added_by")

   
    def _val(self, attrs, field):
        if field in attrs:
            return attrs[field]
        return getattr(self.instance, field, "") if self.instance else ""

   
    def validate(self, attrs):
        user = self.context.get("request").user

        if not user.required_fields_ok:
            raise serializers.ValidationError(
                {"detail": "Complete your company data first."}
            )

        email = self._val(attrs, "email_address")
        phone = self._val(attrs, "phone_number")

        if not email and not phone:
            raise serializers.ValidationError(
                {"detail": "At least one of email or phone is required."}
            )

        return super().validate(attrs)

        
    def create(self, validated_data):
        user = self.context.get("request").user
        validated_data["added_by"] = user
        return super().create(validated_data)


