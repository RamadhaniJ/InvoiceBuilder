from django.shortcuts import render
from django.utils import timezone
import datetime
from django.conf import settings
from django.db import transaction, IntegrityError
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests

from users.models import CustomUser, CompanyData, PaymentWay
from users.authentication import CustomJWTCookieAuth

from users.serializers import AuthUserShortInfoSerializer, CompanyDataSerializer, PaymentWaysManagerSerializer

from rest_framework import status, generics
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.generics import get_object_or_404


from rest_framework_simplejwt.views import TokenRefreshView
from rest_framework_simplejwt.exceptions import TokenError, InvalidToken
from rest_framework_simplejwt.tokens import RefreshToken

# Create your views here.



class CustomTokenRefreshView(TokenRefreshView):
    
    def post(self, request, *args, **kwargs):
        refresh_token = request.COOKIES.get("refresh_tkn")

        if refresh_token is None:
            return Response({"detail":"Authentication required"}, status=status.HTTP_403_FORBIDDEN)
        
        request.data["refresh"] = refresh_token
        try:
            response =  super().post(request, *args, **kwargs)
        except (TokenError, InvalidToken, CustomUser.DoesNotExist ):
            return Response({"detail":"Authentication required"}, status=status.HTTP_403_FORBIDDEN)
        
        if response.status_code == 200:
            access = response.data.get("access")
            if access:
                response.set_cookie(
                    key="access_tkn",
                    value=access,
                    httponly=True,
                    secure=True,
                    samesite='None',
                    path='/',
                    expires=timezone.now() + datetime.timedelta(minutes=30)
                )
        
        return response





 
class GoogleAuthView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        id_tokn = request.data.get("id_token")
        if not id_tokn:
            return Response({"detail":"id token is required"}, status=status.HTTP_400_BAD_REQUEST)
        try:
            id_info = id_token.verify_oauth2_token(
                id_tokn,
                google_requests.Request(),
                settings.GOOGLE_CLIENT_ID,
            )
        except ValueError:
            return Response({"detail":"Invalid token"}, status=status.HTTP_400_BAD_REQUEST)

        email = id_info["email"]
        google_id = id_info["sub"]

        if not email or not google_id:
            return Response({"detail":"Google token has no  email"}, status=status.HTTP_400_BAD_REQUEST)
        
        if not id_info.get("email_verified", False):
            return Response({"detail": "Google email not verified"}, status=400)

        with transaction.atomic():
            user = CustomUser.objects.select_for_update().filter(google_id=google_id).first()
            if not user:
                user = CustomUser.objects.select_for_update().filter(email__iexact=email).first()
                if user:
                    if user.google_id and user.google_id != google_id:
                        return Response({"detail": "Email linked to another Google account"}, status=409)
                    user.google_id = google_id
                    user.auth_provider = "Google"
                    user.save(update_fields=["google_id", "auth_provider"])
            if not user:
                try:
                    user = CustomUser(email=email, google_id=google_id, auth_provider="Google")
                    user.set_unusable_password()
                    user.save()
                except IntegrityError:
                    user = (  CustomUser.objects.get(email__iexact=email) or 
                            CustomUser.objects.filter(google_id = google_id).first()
                              )
                    if not user:
                        return Response({"detail":"Could not create user, please retry"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
                    

        refresh_tkn = RefreshToken.for_user(user)
        access_tkn = refresh_tkn.access_token

        response = Response({"message":"Welcome back"}, status=status.HTTP_200_OK)
        response.set_cookie(
            key="access_tkn",
            value=str(access_tkn),
            httponly=True,
            secure=True,
            samesite='None',
            path='/',
            expires=timezone.now() + datetime.timedelta(minutes=30)
        )

        response.set_cookie(
            key="refresh_tkn",
            value=str(refresh_tkn),
            httponly=True,
            secure=True,
            samesite='None',
            path='/',
            expires=timezone.now() + datetime.timedelta(days=14)
        )

        return response




class CheckAuthUserView(APIView):
    authentication_classes = [CustomJWTCookieAuth]
    permission_classes = [ IsAuthenticated ]


    def get(self, request, *args, **kwargs):
        serializer = AuthUserShortInfoSerializer(request.user)
        return Response({"user":serializer.data},status=status.HTTP_200_OK)


 


class CompanyDataManagerView(generics.RetrieveUpdateAPIView):
    authentication_classes = [CustomJWTCookieAuth]
    permission_classes = [IsAuthenticated]
    serializer_class = CompanyDataSerializer
    parser_classes =  [MultiPartParser, FormParser]

    def get_object(self):
        return get_object_or_404(CompanyData, owner = self.request.user)



class PaymentWaysCreateView(generics.ListCreateAPIView):
    authentication_classes = [CustomJWTCookieAuth]
    permission_classes = [IsAuthenticated]
    serializer_class = PaymentWaysManagerSerializer

    def get_queryset(self):
        return PaymentWay.objects.filter(
            company__owner = self.request.user
        )
    def perform_create(self, serializer):
        company = get_object_or_404(CompanyData, owner=self.request.user)
        serializer.save(company=company)




class PaymentWaysUpdateDeleteView(generics.RetrieveUpdateDestroyAPIView):
    authentication_classes = [CustomJWTCookieAuth]
    permission_classes = [IsAuthenticated]
    serializer_class = PaymentWaysManagerSerializer
    lookup_field = "id"

    def get_queryset(self):
        return PaymentWay.objects.filter(
             company__owner = self.request.user
        )






