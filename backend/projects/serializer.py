from rest_framework import serializers
from projects.models import Project, ProjectScope
from clients.models import ClientInformation


class ShortClientInfoForProjectSerializer(serializers.ModelSerializer):
    class Meta:
        model = ClientInformation
        fields = (
            "id", "full_name","company_name",
        )
        read_only_fields = ("id","full_name","company_name")





class ProjectManagerSerializer(serializers.ModelSerializer):
    client = serializers.PrimaryKeyRelatedField(
            queryset =ClientInformation.objects.all()
          )
    class Meta: 
        model = Project
        fields = (
            "id", "status",
            "title","start_date","due_date",
            "client","description",
            "cost","currency"
        )
        read_only_fields = ("id",)

    def validate(self, attrs):
        start_date = attrs.get("start_date")
        due_date = attrs.get("due_date")
        cost = attrs.get("cost")
        client = attrs.get("client")
        user = self.context.get("request").user

        if not client:
            raise serializers.ValidationError({"detail":"Select client for this project"})


        if client and client.added_by != user:
            raise serializers.ValidationError({"detail":"You can not create a project to a clint You not own"})

        

        if not user.required_fields_ok:
            raise serializers.ValidationError({"detail":"Complete company details first"})
        if due_date is not None and start_date is not None:
            if due_date < start_date:
                raise serializers.ValidationError({"detail":"Due date must be on or after start date."})
        if cost is not None and  cost <= 0 :
            raise serializers.ValidationError({"detail":"Enter a valid cost for this project"})

    

        return super().validate(attrs)





class ProjectScopeManagerSerializer(serializers.ModelSerializer):
    project = serializers.PrimaryKeyRelatedField(
        queryset = Project.objects.all()
    )
    class Meta:
        model = ProjectScope
        fields = (
            "id", "scope_name",
            "project","is_completed",
            "created_at"
            
        )
        read_only_fields = ("id","created_at")


    def validate(self, attrs):
        project = attrs.get("project")
        if project and project.client and  project.client.added_by != self.context.get("request").user:
            raise serializers.ValidationError({"detail":"You can not add project scope to a client you do not own"})
        return super().validate(attrs)






class ProjectScopeMiniListSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProjectScope
        fields = (
            "id", "scope_name",
            "is_completed",
            "created_at"
            
        )
        read_only_fields = ("id","created_at","scope_name","is_completed")



class ListProjectDataSerializer(serializers.ModelSerializer):
    status = serializers.CharField(source="get_status_display")
    client_name = serializers.CharField(source="client.full_name")
    client_company = serializers.CharField(source="client.company_name", required=False, allow_null=True)
    client_email = serializers.CharField(source="client.email_address", required=False, allow_null=True)
    client_phone = serializers.CharField(source="client.phone_number", required=False, allow_null=True)
    project_scope = ProjectScopeMiniListSerializer(many=True)
    
    class Meta:
        model = Project
        fields = ( 
            "id", "status",
            "title","start_date","due_date",
            
            "client_name", "client_company",
            "client_email","client_phone",
            
            "description",
            "cost","currency",
            "created_at",

            "project_scope"
        )



