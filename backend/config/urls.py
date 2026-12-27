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

    path("api/v1/auth/", include("accounts.urls")),
    path("api/v1/", include("catalog.urls")),
    # Core
    path("api/v1/", include("core.urls")),
]
