# 04.13.09 · Thanh toán và hoàn tiền mô phỏng

Đặc tả đề xuất, chưa phải kết quả triển khai. Đọc cùng [quy ước](API_CONVENTIONS.md), [phạm vi và kiểu dữ liệu](API_OVERVIEW.md) và [ERD](ERD_PAYMENTS.md).

## Hợp đồng

Tiền tố /api/v1/. GET dùng query; các lệnh khác dùng JSON trừ khi ghi rõ. Ký hiệu * sau quyền yêu cầu Idempotency-Key. Kết quả liệt kê các trường chính, không cho phép ghi ngược các trường này.

| Mã | FR | Phương thức và đường dẫn | Quyền | Đầu vào | HTTP · Kết quả |
|---|---|---|---|---|---|
| 09.01 | B13 | `POST me/orders/{checkout_ref}/payments/` | Khách hàng* | — | 201 payment_ref, status |
| 09.02 | B13 B14 | `GET me/orders/{checkout_ref}/payment/` | Khách hàng | — | 200 trạng thái, hạn, payment_ref nếu có |
| 09.03 | B13 B14 | `GET platform/payments/{id}/` | Sàn | — | 200 trạng thái và sự kiện đã lọc |
| 09.04 | C08 | `GET me/orders/{checkout_ref}/refunds/` | Khách hàng | — | 200 các khoản hoàn và trạng thái |
| 09.05 | C08 | `POST platform/refunds/{id}/decisions/` | Sàn* | decision, reason | 200 refund_ref, status |

## Quy tắc xử lý

Chỉ dùng bộ mô phỏng nội bộ. Không nhận số thẻ, số tiền hoặc cờ thành công từ React. Ví dụ `{"status":"PENDING","payment_ref":null}`. Lệnh chưa rõ kết quả có thể trả 202 kèm status_url. Đọc lại trước khi tạo ý định mới. Tách kết quả thu tiền khỏi trạng thái vận chuyển.

Kiểm tra thời điểm nhận sự kiện đáng tin cậy, hạn và phần giữ dưới khóa; sự kiện trùng không ghi nhận hai lần. Nếu đã nhả giữ mà phát hiện có thu, chuyển đối chiếu và đảo giao dịch theo ERD, không tự giao. decision APPROVE hoặc REJECT chỉ cho ngoại lệ. Tổng hoàn đã xong và đang xử lý không vượt tiền đã thu cho cùng phạm vi; vượt → 409 REFUND_LIMIT_EXCEEDED.

## Kiểm thử tích hợp

Mô phỏng thành công, thất bại, timeout, sự kiện muộn và lặp. Sau timeout kiểm tra cả tồn và voucher. Hai yêu cầu hoàn cùng đơn vị không thể tạo hai khoản hoàn.

Áp dụng thêm các ca kiểm thử chung trong [mục lục](API_OVERVIEW.md). Kiểm tra cả dữ liệu sau giao dịch, không chỉ mã HTTP.
