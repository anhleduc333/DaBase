from django.urls import path
from . import views

urlpatterns = [
    path("products/", views.listing),
    path("products/<int:pk>/", views.detail),
    path("categories/", views.directory, {"field": "category"}),
    path("brands/", views.directory, {"field": "brand"}),
]
