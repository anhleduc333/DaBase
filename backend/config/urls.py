from django.contrib import admin
from django.urls import include, path


urlpatterns = [
    # ==========================================
    # DJANGO ADMIN
    # ==========================================
    path("admin/", admin.site.urls),

    # ==========================================
    # DABASE REST API - VERSION 1
    # ==========================================

    # Core
    path("api/v1/", include("core.urls")),
]