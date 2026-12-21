from django.urls import path
from . import views

app_name = "accounts"
urlpatterns = [
    path("csrf/", views.csrf, name="csrf"),
    path("session/", views.session, name="session"),
    path("register/", views.register, name="register"),
    path("login/", views.sign_in, name="login"),
    path("logout/", views.sign_out, name="logout"),
]
