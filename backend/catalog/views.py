from django.http import JsonResponse
from django.views.decorators.http import require_GET
from .selectors import products, segment, SEGMENTS


def label(obj):
    return dict(id=str(obj.pk), name=obj.name, code=obj.code)


def serialize(p):
    return dict(id=str(p.pk), name=p.name, brand=label(p.brand), category=label(p.category),
                price=p.price, list_price=p.list_price, segment=segment(p.list_price),
                look=p.look, right=p.right, images=[f"/runway/{p.look}.webp"],
                variants=[dict(id=str(v.pk), color=v.color, size=v.size) for v in p.options])


@require_GET
def listing(request):
    q = request.GET
    group = q.get("segment")
    if group and group not in SEGMENTS:
        return JsonResponse({"error": "Invalid segment"}, status=400)
    rows = products()
    for key in ("brand_id", "category_id"):
        if key in q:
            val = q[key]
            if not val.isascii() or not val.isdigit() or len(val) > 18:
                return JsonResponse({"error": key}, status=400)
            rows = rows.filter(**{key: int(val)})
    needle = q.get("q", "").strip().casefold()
    result = []
    for p in rows:
        if group and segment(p.list_price) != group:
            continue
        if needle not in f"{p.name} {p.brand.name}".casefold():
            continue
        if not any(all(not q.get(k) or q[k].upper() == getattr(v, k)
                       for k in ("color", "size")) for v in p.options):
            continue
        result.append(serialize(p))
    return JsonResponse(dict(count=len(result), results=result))


@require_GET
def detail(request, pk):
    p = products().filter(pk=pk).first() if pk < 2**63 else None
    return JsonResponse(serialize(p)) if p else JsonResponse({"error": "Not found"}, status=404)


@require_GET
def directory(request, field):
    labels = {obj.pk: label(obj) for obj in (getattr(p, field) for p in products())}
    return JsonResponse(dict(count=len(labels), results=list(labels.values())))
