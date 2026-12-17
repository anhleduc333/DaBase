# 04.13.08 · Đơn hàng và hủy đơn

Đặc tả đề xuất, chưa phải kết quả triển khai. Đọc cùng [quy ước](API_CONVENTIONS.md), [phạm vi và kiểu dữ liệu](API_OVERVIEW.md) và [ERD](ERD_CART_ORDERS.md).

## Hợp đồng

Tiền tố /api/v1/. GET dùng query; các lệnh khác dùng JSON trừ khi ghi rõ. Ký hiệu * sau quyền yêu cầu Idempotency-Key. Kết quả liệt kê các trường chính, không cho phép ghi ngược các trường này.

| Mã | FR | Phương thức và đường dẫn | Quyền | Đầu vào | HTTP · Kết quả |
|---|---|---|---|---|---|
| 08.01 | C01 | `GET me/orders/` | Khách hàng | status? | 200 trang đơn tổng |
| 08.02 | C01 B12 | `GET me/orders/{checkout_ref}/` | Khách hàng | — | 200 đơn con, dòng, tổng, kiện, khả năng hủy |
| 08.03 | C01 | `GET brand/orders/` | Hãng | status? | 200 trang đơn con |
| 08.04 | C01 B12 | `GET brand/orders/{id}/` | Hãng | — | 200 dòng và thông tin cần để giao |
| 08.05 | C04 | `POST me/orders/{checkout_ref}/cancellations/` | Khách hàng* | unit_ids, reason | 201 cancellation_id, status |
| 08.06 | C04 | `POST brand/cancellations/{id}/responses/` | Hãng | handover_status, reason | 201 response_id |
| 08.07 | C04 | `POST platform/cancellations/{id}/decisions/` | Sàn* | decision, reason | 200 status |

## Quy tắc xử lý

Đọc tên, SKU, giá, phí từ bản chụp. Không lộ phần của hãng khác. Ví dụ dòng `{"variant_id":"8","quantity":2,"unit_price":490000}`. unit_ids phải cùng đơn, không trùng. decision là APPROVE hoặc REJECT theo chính sách; không cho khách gửi trạng thái đích.

Khóa các đơn vị và kiện trước khi hủy. Đã bàn giao → 409 ALREADY_HANDED_OVER, hướng dẫn luồng trả hàng khi đủ điều kiện. Nếu chưa thu thì xử lý giữ; nếu đã thu thì tạo nghĩa vụ hoàn theo số phân bổ. Không đánh dấu hoàn thành hoàn tiền chỉ vì đã duyệt hủy.

## Kiểm thử tích hợp

Hai hãng cùng đơn: hủy một phần không xóa phần còn lại. Chạy song song hủy và bàn giao cùng đơn vị chỉ cho một kết quả hợp lệ. Khách khác tra checkout_ref nhận 404.

Áp dụng thêm các ca kiểm thử chung trong [mục lục](API_OVERVIEW.md). Kiểm tra cả dữ liệu sau giao dịch, không chỉ mã HTTP.
