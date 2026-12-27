from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from catalog.models import Brand, Category, Product, Variant

BRANDS = ["Nếp 01", "Vệt 02", "Nâu 03", "Dệt 04", "Khối 05", "Nếp Gấp 06"]
CATEGORIES = dict(TOP="Áo", BOTTOM="Quần & chân váy", DRESS="Đầm", SET="Bộ đồ", BAG="Túi", ACCESSORY="Phụ kiện")
# Each row: name, category, color, regular and public sale prices in thousands of VND.
ITEMS = [
    ("Áo khoác denim", "TOP", "BLUE", 590, 429),
    ("Sơ mi kẻ ô", "TOP", "YELLOW", 289, 0),
    ("Quần túi hộp", "BOTTOM", "OLIVE", 469, 0),
    ("Túi đeo chéo", "BAG", "BLUE", 199, 0),
    ("Áo thể thao đỏ", "TOP", "RED", 359, 0),
    ("Áo khoác bomber", "TOP", "OLIVE", 489, 0),
    ("Chân váy tennis", "BOTTOM", "WHITE", 259, 0),
    ("Túi vải đeo vai", "BAG", "BEIGE", 349, 0),
    ("Áo khoác bouclé", "TOP", "BURGUNDY", 2190, 1590),
    ("Blazer nâu", "TOP", "BROWN", 1750, 0),
    ("Túi xách quai ngắn", "BAG", "BURGUNDY", 1190, 0),
    ("Quần tây xếp ly", "BOTTOM", "BROWN", 990, 0),
    ("Áo polo dệt kim", "TOP", "BURGUNDY", 890, 0),
    ("Trench coat kaki", "TOP", "BEIGE", 1990, 0),
    ("Túi tote nâu", "BAG", "BROWN", 1490, 0),
    ("Khăn lụa hình học", "ACCESSORY", "RED", 500, 0),
    ("Đầm xếp nếp bất đối xứng", "DRESS", "RED", 5900, 0),
    ("Suit kem", "SET", "CREAM", 6800, 0),
    ("Vòng tay bản rộng", "ACCESSORY", "GOLD", 2000, 0),
    ("Túi du lịch da", "BAG", "BROWN", 7800, 6300),
    ("Đầm dạ hội ánh kim", "DRESS", "GOLD", 12500, 0),
    ("Măng tô đen", "TOP", "BLACK", 8900, 0),
    ("Ví cầm tay ánh kim", "BAG", "GOLD", 3900, 0),
    ("Kính râm đen", "ACCESSORY", "BLACK", 2900, 0),
]


class Command(BaseCommand):
    help = "Add fictional runway data once, without overwriting local edits."

    @transaction.atomic
    def handle(self, **options):
        created_count = 0
        for i, (name, cat, color, normal, sale) in enumerate(ITEMS):
            key = f"db52-{i+1:02d}"
            if Product.objects.filter(code=key).exists():
                continue
            j = (i // 8) * 2 + i % 2
            brand, _ = Brand.objects.get_or_create(code=f"db52-brand-{j}", defaults=dict(name=BRANDS[j], active=True))
            category, _ = Category.objects.get_or_create(code=cat, defaults=dict(name=CATEGORIES[cat], active=True))
            if brand.name != BRANDS[j] or category.name != CATEGORIES[cat]:
                raise CommandError("Conflicting brand or category. No changes saved.")
            p = Product.objects.create(code=key, name=name, category=category, brand=brand,
                                       look=i//4, right=bool(i%2), active=True,
                                       list_price=normal*1000, sale_price=sale*1000 or None)
            sizes = ["ONE"] if cat in ("BAG", "ACCESSORY") else ["S", "M", "L", "XL"]
            for n, size in enumerate(sizes):
                Variant.objects.create(product=p, size=size, color=color, sku=f"{key}-{size}",
                                       available=2+(i+n)%6, active=True)
            created_count += 1
        self.stdout.write(f"Created {created_count} products")
