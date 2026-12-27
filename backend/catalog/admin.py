from django.contrib import admin
from .models import Brand, Category, Product, Variant

admin.site.register([Brand, Category])


class Options(admin.TabularInline):
    model = Variant
    extra = 0


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "brand", "category", "list_price", "sale_price", "active")
    list_filter = ("active", "brand", "category")
    search_fields = ("name", "code")
    inlines = [Options]
