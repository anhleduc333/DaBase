from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User


@admin.register(User)
class AccountAdmin(UserAdmin):
    list_display = ("username", "account_kind", "is_active", "is_staff")
    fieldsets = UserAdmin.fieldsets + (("DaBase", {"fields": ("account_kind", "auth_version")}),)

    def has_add_permission(self, request):
        # Customer creation must also create a profile.
        return False
