# 04.13.12 · Khám phá và trợ lý phối đồ

Đặc tả đề xuất, chưa phải kết quả triển khai. Đọc cùng [quy ước](API_CONVENTIONS.md), [phạm vi và kiểu dữ liệu](API_OVERVIEW.md) và [ERD](ERD_DISCOVERY_AI.md).

## Hợp đồng

Tiền tố /api/v1/. GET dùng query; các lệnh khác dùng JSON trừ khi ghi rõ. Ký hiệu * sau quyền yêu cầu Idempotency-Key. Kết quả liệt kê các trường chính, không cho phép ghi ngược các trường này.

| Mã | FR | Phương thức và đường dẫn | Quyền | Đầu vào | HTTP · Kết quả |
|---|---|---|---|---|---|
| 12.01 | D01 D02 | `GET products/{id}/similar/` | Mọi người | limit? | 200 strategy, results |
| 12.02 | D03 | `POST discovery/events/` | Người mua | event_id, impression_ref, product_id, kind | 201 recorded |
| 12.03 | D04 | `GET brand/reports/demand/` | Hãng | from, to | 200 tổng hợp theo SKU |
| 12.04 | D04 | `GET platform/reports/demand/` | Sàn | from, to | 200 tổng hợp theo phạm vi |
| 12.05 | D01 D02 | `POST assistant/suggestions/` | Người mua | query, budget?, size?, color? | 200 mode, items, total, question |

## Quy tắc xử lý

limit 1–12, mặc định 6. Loại bản thân, trùng và hàng không còn bán trước khi xếp hạng. Theo ERD: danh mục tối đa 50 điểm, màu 20, giá 30. Thiếu kết quả thì bù hàng phổ biến đủ điều kiện, sau đó thứ tự danh mục ổn định. Không bù bằng hàng sai cỡ hoặc vượt ngân sách.

event_id là UUID chống ghi trùng, impression_ref do server cấp, ràng buộc phiên và danh sách. kind IMPRESSION hoặc CLICK; không tính request tải trang là một lượt xem thực. Sai liên kết → 400 INVALID_IMPRESSION. query tối đa 300 ký tự, không ghi log nội dung. Trợ lý là phần mở rộng đề xuất, xem [thiết kế](AI_AGENT_ARCHITECTURE.md). Ví dụ `{"mode":"clarify","items":[],"total":0,"question":"Anh muốn chọn áo hay cả bộ?"}`.

## Kiểm thử tích hợp

Thử sản phẩm mới chưa có lượt xem, giá biên, SKU vừa hết, click gửi hai lần. Thống kê không có định danh khách. Tắt trợ lý vẫn mua được.

Áp dụng thêm các ca kiểm thử chung trong [mục lục](API_OVERVIEW.md). Kiểm tra cả dữ liệu sau giao dịch, không chỉ mã HTTP.
