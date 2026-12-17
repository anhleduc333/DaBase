# 04.13.05 · Tồn kho và giữ hàng

Đặc tả đề xuất, chưa phải kết quả triển khai. Đọc cùng [quy ước](API_CONVENTIONS.md), [phạm vi và kiểu dữ liệu](API_OVERVIEW.md) và [ERD](ERD_INVENTORY.md).

## Hợp đồng

Tiền tố /api/v1/. GET dùng query; các lệnh khác dùng JSON trừ khi ghi rõ. Ký hiệu * sau quyền yêu cầu Idempotency-Key. Kết quả liệt kê các trường chính, không cho phép ghi ngược các trường này.

| Mã | FR | Phương thức và đường dẫn | Quyền | Đầu vào | HTTP · Kết quả |
|---|---|---|---|---|---|
| 05.01 | B02 | `GET brand/inventory/` | Hãng | variant_id? | 200 on_hand, reserved, available |
| 05.02 | B02 | `POST brand/inventory/{id}/adjustments/` | Hãng* | delta, reason | 201 movement_id, available |
| 05.03 | B02 | `GET brand/inventory/{id}/movements/` | Hãng | from?, to? | 200 trang biến động |

## Quy tắc xử lý

delta là số nguyên khác 0. Khóa bản ghi tồn, kiểm tra on_hand sau điều chỉnh không thấp hơn lượng giữ. Lưu khóa lệnh cùng biến động. Ví dụ `{"on_hand":5,"reserved":2,"available":3}`. Không trả tồn chi tiết ở API công khai.

B09/B14 dùng dịch vụ nội bộ, không mở endpoint tự giữ hàng. Khóa SKU theo thứ tự cố định. Giỏ không giữ tồn; chốt đơn kiểm tra lại. Chuyển giữ thành xuất hoặc giải phóng đúng một lần; không giảm khả dụng hai lần. Thiếu hàng → 409 OUT_OF_STOCK.

## Kiểm thử tích hợp

Hai checkout tranh đơn vị cuối: chỉ một được giữ. Thử giảm tồn xuống dưới reserved phải rollback. Gửi lặp thao tác nhả giữ không tăng tồn lần hai.

Áp dụng thêm các ca kiểm thử chung trong [mục lục](API_OVERVIEW.md). Kiểm tra cả dữ liệu sau giao dịch, không chỉ mã HTTP.
