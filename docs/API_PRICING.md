# 04.13.06 · Giá, ưu đãi và hoa hồng

Đặc tả đề xuất, chưa phải kết quả triển khai. Đọc cùng [quy ước](API_CONVENTIONS.md), [phạm vi và kiểu dữ liệu](API_OVERVIEW.md) và [ERD](ERD_PRICING.md).

## Hợp đồng

Tiền tố /api/v1/. GET dùng query; các lệnh khác dùng JSON trừ khi ghi rõ. Ký hiệu * sau quyền yêu cầu Idempotency-Key. Kết quả liệt kê các trường chính, không cho phép ghi ngược các trường này.

| Mã | FR | Phương thức và đường dẫn | Quyền | Đầu vào | HTTP · Kết quả |
|---|---|---|---|---|---|
| 06.01 | B02 | `POST brand/variants/{id}/prices/` | Hãng | price, starts_at, ends_at? | 201 price_id |
| 06.02 | B02 | `POST brand/variants/{id}/promotions/` | Hãng | promo_price, starts_at, ends_at | 201 promotion_id |
| 06.03 | B10 | `GET brand/fees/` | Hãng | — | 200 plan, remaining_limit, effective_until |
| 06.04 | B11 | `POST platform/vouchers/` | Sàn* | code, amount, budget, starts_at, ends_at | 201 voucher_id |
| 06.05 | B11 | `GET me/vouchers/` | Khách hàng | — | 200 mã khả dụng sơ bộ |

## Quy tắc xử lý

Giá hiển thị là giá sau giảm của hãng, trước voucher sàn. Giá nguyên dương; promo_price không vượt giá thường. Phân khúc theo cận dưới: ACCESSIBLE 1, MID_RANGE 500000, PREMIUM 2000000, LUXURY 10000000. Ví dụ giảm từ 550000 xuống 490000 → ACCESSIBLE. Voucher không đổi phân khúc.

Một mã sàn mỗi lần chốt; kiểm tra lại thời hạn và ngân sách trong giao dịch. MVP đề xuất endpoint tạo mã cố định trước. Không sửa hồi tố điều khoản: tính mức phí từ hợp đồng và hạn mức tại thời điểm chốt, không cho client gửi tỷ lệ. Xung đột khoảng giá → 409 PRICE_OVERLAP.

## Kiểm thử tích hợp

Thử ngay trước và đúng mỗi cận. Hai người dùng phần ngân sách cuối không thể cùng vượt trần. Thay giá hôm nay không đổi dòng đơn hôm qua.

Áp dụng thêm các ca kiểm thử chung trong [mục lục](API_OVERVIEW.md). Kiểm tra cả dữ liệu sau giao dịch, không chỉ mã HTTP.
