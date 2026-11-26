from django.urls import path
from users.views import ( 
      GoogleAuthView, CheckAuthUserView,
      CustomTokenRefreshView,
      CompanyDataManagerView,
      PaymentWaysCreateView, PaymentWaysUpdateDeleteView
     )

urlpatterns = [
    path("auth/refresh/cookies/", CustomTokenRefreshView.as_view(), name="refresh_cookies"),
  

    path("auth/google/", GoogleAuthView.as_view(), name="logged_in_by_google"),
    path("check/auth/user/", CheckAuthUserView.as_view(), name="check_auth_users"),


    #----------------------------------------------
    #-----------------COMPANIES SECTION------------
    path("update/company-data/", CompanyDataManagerView.as_view(), name="update_company_add_payments_ways"),
    path("create/payment-ways/", PaymentWaysCreateView.as_view(), name="add_and_list_payments_ways"),
    path("update/payment-ways/<uuid:id>/", PaymentWaysUpdateDeleteView.as_view(), name="update_delete_payments_ways"),
]