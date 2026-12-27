from django.db.models import Prefetch
from .models import Product, Variant

SEGMENTS = ("affordable", "contemporary", "premium")


def segment(list_price):
    return SEGMENTS[0 if list_price < 1000000 else 1 if list_price < 5000000 else 2]


def products():
    options = Variant.objects.filter(active=True, available__gt=0).order_by("pk")
    return Product.objects.filter(
        active=True, category__active=True, brand__active=True,
        pk__in=options.values("product_id"),
    ).select_related("brand", "category").prefetch_related(
        Prefetch("variants", queryset=options, to_attr="options")
    ).order_by("pk")


def list_sellable_variants():
    """Internal AI input only. Never expose available quantities in public responses."""
    return [
        dict(product_id=str(p.pk), variant_id=str(v.pk), name=p.name,
             category=p.category.code, size=v.size, color=v.color,
             price=p.price, available=v.available, sellable=True)
        for p in products() for v in p.options
    ]
