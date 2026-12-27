from django.core.management import call_command
from django.test import TestCase
from .models import Brand, Product, Variant
from .selectors import list_sellable_variants, segment


class CatalogTest(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_runway")

    def test_repeat_preserves_edits(self):
        Variant.objects.update(available=0)
        call_command("seed_runway")
        self.assertEqual(Product.objects.count(), 24)
        self.assertEqual(Brand.objects.count(), 6)
        self.assertEqual(list_sellable_variants(), [])

    def test_segments(self):
        for k, price in enumerate((999999, 1000000, 4999999, 5000000)):
            self.assertEqual(segment(price), ["affordable","contemporary","contemporary","premium"][k])
        for key, count in (("affordable",11),("contemporary",8),("premium",5)):
            self.assertEqual(self.client.get("/api/v1/products/", {"segment":key}).json()["count"], count)
        self.assertEqual(self.client.get("/api/v1/products/?segment=other").status_code, 400)

    def test_public_and_ai(self):
        result = self.client.get("/api/v1/products/").json()
        self.assertNotIn("available", str(result))
        rows = list_sellable_variants()
        self.assertEqual(len(rows), Variant.objects.count())
        self.assertEqual(rows[0]["price"], 429000)
        self.assertIsInstance(rows[0]["variant_id"], str)
        self.assertEqual(rows[0]["product_id"], result["results"][0]["id"])
        self.assertEqual(self.client.get("/api/v1/products/?size=M&color=GOLD").json()["count"], 1)

    def test_inactive(self):
        p = Product.objects.first()
        p.brand.active = False
        p.brand.save()
        self.assertEqual(self.client.get(f"/api/v1/products/{p.pk}/").status_code, 404)
        self.assertNotIn(str(p.pk), {v["product_id"] for v in list_sellable_variants()})

    def test_no_stock(self):
        Variant.objects.update(available=0)
        self.assertEqual(self.client.get("/api/v1/products/").json()["count"], 0)
        self.assertEqual(list_sellable_variants(), [])

    def test_discount_changes_budget_not_segment(self):
        p = Product.objects.first()
        for original, sale, group in [(1000000, 790000, "contemporary"), (5000000, 990000, "premium")]:
            p.list_price, p.sale_price = original, sale
            p.save()
            data = self.client.get(f"/api/v1/products/{p.pk}/").json()
            self.assertEqual(data["segment"], group)
            self.assertEqual(data["price"], sale)
            self.assertEqual(list_sellable_variants()[0]["price"], sale)
            for name in ["affordable", "contemporary", "premium"]:
                rows = self.client.get("/api/v1/products/", {"segment":name}).json()["results"]
                self.assertEqual(any(r["id"] == str(p.pk) for r in rows), name == group)
