# 04.13.07 · Giỏ hàng và chốt đơn

Đặc tả đề xuất, chưa phải kết quả triển khai. Đọc cùng [quy ước](API_CONVENTIONS.md), [phạm vi và kiểu dữ liệu](API_OVERVIEW.md) và [ERD](ERD_CART_ORDERS.md).

## Hợp đồng

Tiền tố /api/v1/. GET dùng query; các lệnh khác dùng JSON trừ khi ghi rõ. Ký hiệu * sau quyền yêu cầu Idempotency-Key. Kết quả liệt kê các trường chính, không cho phép ghi ngược các trường này.

| Mã | FR | Phương thức và đường dẫn | Quyền | Đầu vào | HTTP · Kết quả |
|---|---|---|---|---|---|
| 07.01 | B06 | `GET cart/` | Người mua | — | 200 revision, items, warnings |
| 07.02 | B06 | `POST cart/items/` | Người mua | variant_id, quantity, revision | 201 dòng mới, revision mới |
| 07.03 | B06 | `PATCH cart/items/{id}/` | Người mua | quantity, revision | 200 số lượng tuyệt đối, revision mới |
| 07.04 | B06 | `DELETE cart/items/{id}/` | Người mua | query revision | 204 tải lại giỏ |
| 07.05 | B07 B08 B11 | `POST me/cart/quote/` | Khách hàng | address_id, revision, voucher_code? | 200 quote_token, shipments, total, warnings |
| 07.06 | B08 B09 B10 B12 | `POST me/checkouts/` | Khách hàng* | address_id, revision, quote_token, voucher_code? | 201 checkout_ref, total, currency, expires_at |

## Quy tắc xử lý

Giỏ khách vãng lai thuộc phiên máy chủ. Khi đăng nhập, SKU trùng lấy lượng lớn hơn, thông báo cho khách; gộp một lần. Không tự xóa dòng hết hàng. quantity nguyên >0; revision là chuỗi số. Sai revision → 409 CART_CHANGED, tải lại và xác nhận thủ công.

Ví dụ báo giá: `{"quote_token":"opaque","shipments":[{"brand_id":"8","fee":30000}],"total":520000,"warnings":[]}`. Token ngắn hạn do server ký, ràng buộc khách, phiên bản giỏ, địa chỉ, mã giảm, giá và phí. Không chứa địa chỉ rõ. Báo giá không giữ hàng. Khi xác nhận, tra khóa yêu cầu trước khi từ chối giỏ đã đóng. Khóa giỏ, kiểm tra lại từng khoản kể cả khi tổng không đổi; tạo đơn tổng, đơn hãng, dòng, từng đơn vị, phần giữ và phân bổ trong một giao dịch. Chỉ đóng giỏ khi thành công.

## Kiểm thử tích hợp

Một SKU hãng B hết hàng thì không tạo đơn hãng A. Gửi lại cùng khóa sau mất mạng trả checkout_ref ban đầu. Thay địa chỉ hoặc đổi giá cần báo giá lại, không tự đặt đơn.

Áp dụng thêm các ca kiểm thử chung trong [mục lục](API_OVERVIEW.md). Kiểm tra cả dữ liệu sau giao dịch, không chỉ mã HTTP.
