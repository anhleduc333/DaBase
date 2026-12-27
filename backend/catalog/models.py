from django.db import models
from django.db.models import F, Q


class Named(models.Model):
    code = models.SlugField(unique=True)
    name = models.CharField(max_length=160)
    active = models.BooleanField(default=False)

    class Meta:
        abstract = True

    def __str__(self):
        return self.name


class Brand(Named):
    pass


class Category(Named):
    pass


class Product(Named):
    brand = models.ForeignKey(Brand, on_delete=models.PROTECT)
    category = models.ForeignKey(Category, on_delete=models.PROTECT)
    look = models.PositiveSmallIntegerField(choices=[(n, str(n)) for n in range(6)])
    right = models.BooleanField(default=False)
    list_price = models.PositiveBigIntegerField()
    sale_price = models.PositiveBigIntegerField(null=True, blank=True)

    class Meta:
        constraints = [
            models.CheckConstraint(condition=Q(list_price__gt=0), name="catalog_positive_price"),
            models.CheckConstraint(
                condition=Q(sale_price__isnull=True) | Q(sale_price__gt=0, sale_price__lt=F("list_price")),
                name="catalog_valid_discount",
            ),
        ]

    @property
    def price(self):
        return self.sale_price or self.list_price


class Variant(models.Model):
    product = models.ForeignKey(Product, related_name="variants", on_delete=models.PROTECT)
    sku = models.CharField(max_length=80, unique=True)
    color = models.CharField(max_length=40)
    size = models.CharField(max_length=24)
    available = models.PositiveIntegerField(default=0)
    active = models.BooleanField(default=False)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["product", "color", "size"], name="catalog_unique_option")
        ]

    def __str__(self):
        return self.sku
