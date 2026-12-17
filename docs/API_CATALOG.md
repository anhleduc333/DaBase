# 04.13.04 · Danh mục và sản phẩm

Đặc tả đề xuất, chưa phải kết quả triển khai. Đọc cùng [quy ước](API_CONVENTIONS.md), [phạm vi và kiểu dữ liệu](API_OVERVIEW.md) và [ERD](ERD_CATALOG.md).

## Hợp đồng

Tiền tố /api/v1/. GET dùng query; các lệnh khác dùng JSON trừ khi ghi rõ. Ký hiệu * sau quyền yêu cầu Idempotency-Key. Kết quả liệt kê các trường chính, không cho phép ghi ngược các trường này.

| Mã | FR | Phương thức và đường dẫn | Quyền | Đầu vào | HTTP · Kết quả |
|---|---|---|---|---|---|
| 04.01 | B04 | `GET categories/` | Mọi người | — | 200 cây id, name, children |
| 04.02 | B04 | `GET products/` | Mọi người | q?, category_id?, brand_id?, color?, size?, segment?, min_price?, max_price?, ordering? | 200 trang sản phẩm |
| 04.03 | B05 | `GET products/{id}/` | Mọi người | — | 200 name, brand, images, variants, size_guide |
| 04.04 | B01 | `GET brand/products/` | Hãng | status? | 200 trang sản phẩm của hãng |
| 04.05 | B01 | `POST brand/products/` | Hãng | name, category_id, description | 201 id, status=DRAFT |
| 04.06 | B01 | `PATCH brand/products/{id}/` | Hãng | name?, description?, category_id? | 200 bản sửa |
| 04.07 | B02 | `POST brand/products/{id}/variants/` | Hãng | sku, color, size | 201 variant_id |
| 04.08 | B01 | `POST brand/products/{id}/images/` | Hãng | asset_id, alt, position | 201 image_id |
| 04.09 | B03 | `POST brand/products/{id}/visibility/` | Hãng | action | 200 visibility |
| 04.10 | B03 | `POST platform/products/{id}/moderation/` | Sàn | action, reason | 200 moderation_status |

## Quy tắc xử lý

Một SKU phải đồng thời khớp màu, cỡ, giá và điều kiện bán. Giá thẻ lấy từ SKU khớp rẻ nhất; không chọn giá của SKU ngoài bộ lọc. q tối đa 100; ordering mặc định theo id, hỗ trợ price và -price, thêm id để ổn định. min_price ≤ max_price. Ví dụ thẻ: `{"id":"12","name":"Áo linen","price":490000,"currency":"VND","segment":"ACCESSIBLE"}`.

Hãng PUBLISH hoặc HIDE. Sàn BLOCK hoặc UNBLOCK. Không cho đổi hãng; gỡ chặn không tự đăng lại hàng đã ẩn. Kiểm tra ảnh, phạm vi hợp đồng, giá và SKU trước khi công khai. Tài nguyên không công khai → 404 ở API khách.

## Kiểm thử tích hợp

Áo chỉ có đen S và trắng M không xuất hiện khi lọc đen M. Hãng khác sửa → 404. Sản phẩm bị chặn biến mất khỏi danh sách, chi tiết và gợi ý.

Áp dụng thêm các ca kiểm thử chung trong [mục lục](API_OVERVIEW.md). Kiểm tra cả dữ liệu sau giao dịch, không chỉ mã HTTP.
