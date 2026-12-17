# 04.13.14 · Bản đồ API DaBase

Mốc thiết kế ae04cfd. 86 cặp phương thức–đường dẫn, gồm health đã chạy và 85 đề xuất. 40/40 mã FR có liên kết, không đồng nghĩa với 40 chức năng đã triển khai hay kiểm thử. Đây là hợp đồng sơ bộ để chia việc, không phải schema OpenAPI. Chốt các enum, độ dài, trường trả về và mã lỗi chi tiết với serializer và test của từng đợt. Nếu khác nhau, ưu tiên [phân quyền](PERMISSION_MATRIX.md) và [ERD](ERD_OVERVIEW.md) trước khi sửa hợp đồng.

Bắt đầu từ [lộ trình](IMPLEMENTATION_ROADMAP.md). Không triển khai hết bảng trước khi dựng giao diện.

| Bước | Tài liệu | Số tuyến |
|---|---|---:|
| 04.13.01 | [Quy ước chung](API_CONVENTIONS.md) | — |
| 04.13.02 | [Tài khoản và phiên đăng nhập](API_ACCOUNTS.md) | 11 |
| 04.13.03 | [Thương hiệu và tiếp nhận đối tác](API_BRANDS.md) | 11 |
| 04.13.04 | [Danh mục và sản phẩm](API_CATALOG.md) | 10 |
| 04.13.05 | [Tồn kho và giữ hàng](API_INVENTORY.md) | 3 |
| 04.13.06 | [Giá, ưu đãi và hoa hồng](API_PRICING.md) | 5 |
| 04.13.07 | [Giỏ hàng và chốt đơn](API_CART_CHECKOUT.md) | 6 |
| 04.13.08 | [Đơn hàng và hủy đơn](API_ORDERS.md) | 7 |
| 04.13.09 | [Thanh toán và hoàn tiền mô phỏng](API_PAYMENTS.md) | 5 |
| 04.13.10 | [Giao hàng, trả hàng và tranh chấp](API_FULFILLMENT.md) | 12 |
| 04.13.11 | [Đối soát và báo cáo](API_FINANCE.md) | 8 |
| 04.13.12 | [Khám phá và trợ lý phối đồ](API_DISCOVERY_AI.md) | 5 |
| 04.13.13 | [Hệ thống và quản trị](API_CORE.md) | 3 |

## Cách đọc

- Đường dẫn tính từ /api/v1/. {id} là định danh tài nguyên ngay trước nó. ID bigint truyền dưới dạng chuỗi số dương, checkout_ref và khóa chống lặp dùng UUID. *_ids là danh sách ID không trùng, không rỗng khi cung cấp. Tiền là số nguyên VND. Thời gian ISO 8601 có múi giờ, lưu UTC; from/to là hai đầu khoảng nửa mở.
- Trường không có ? là bắt buộc. Không nhận null trừ khi ghi rõ. Thiếu bộ lọc nghĩa là không giới hạn theo trường đó. PATCH phải có ít nhất một trường cho phép. Chuỗi reason sau trim từ 1–500 ký tự. Danh sách phân trang dùng count, next, previous, results; page=1, page_size=20, tối đa 50.
- Người mua = phiên vãng lai hoặc khách hàng. Khách hàng chỉ đọc/ghi của mình. Hãng = quản trị được phân công hiện hành. Sàn = nhân sự có đúng quyền chức năng, không chỉ dựa vào is_staff. Không lấy chủ sở hữu từ payload. API ghi kể cả khách vãng lai cần X-CSRFToken.
- Dấu * là đề xuất bắt buộc Idempotency-Key. Dùng bản ghi nghiệp vụ hoặc cơ chế chống lặp của Core: duy nhất theo chủ thể, thao tác, khóa; lưu dấu nội dung chuẩn hóa gồm cả path và kết quả. Kiểm tra lại quyền khi phát lại. Cùng khóa khác nội dung → 409 IDEMPOTENCY_CONFLICT. Cùng ý định đang xử lý → 202 với status_url chỉ khi có tài nguyên tra cứu hợp lệ. Hết thời gian chờ không có nghĩa là thất bại.
- Các lệnh khác không tự gửi lại khi mất mạng. Đọc lại trạng thái trước; dùng ràng buộc duy nhất và kiểm tra chuyển trạng thái. Không tạo thêm API công khai cho công việc nền, tác vụ hết hạn hoặc mô phỏng nội bộ.

## Bộ kiểm thử dùng cho từng tuyến

| Tình huống | Kỳ vọng |
|---|---|
| Đúng vai trò và dữ liệu | Đúng mã, chỉ trả trường đã công bố. GET không thay đổi dữ liệu nghiệp vụ |
| Thiếu phiên / CSRF / sai quyền | 403 AUTH_REQUIRED / CSRF_FAILED / PERMISSION_DENIED; không ghi |
| Đối tượng của người khác | 404 NOT_FOUND, không lộ chủ sở hữu |
| Thiếu trường hoặc sai kiểu | 400 VALIDATION_ERROR, lỗi theo trường; không tạo bản ghi dở dang |
| Hai tab hoặc gửi lại sau gián đoạn | Không nhân đôi tác động, không tự chấp thuận thông tin đã đổi |
| Lỗi giữa giao dịch | Rollback phần nội bộ; đối chiếu nếu kết quả bên ngoài chưa rõ |

Ví dụ lỗi: `{"error":{"code":"CART_CHANGED","message":"Giỏ hàng đã thay đổi. Vui lòng kiểm tra lại.","fields":{},"request_id":"demo-01"}}`.

## Đối chiếu yêu cầu

Một yêu cầu có thể cần nhiều bước nội bộ không có tuyến riêng. SYS là health, không tính vào 40 FR.

| Yêu cầu | Nghiệp vụ | Mã API |
|---|---|---|
| FR-A01 | Đăng ký mua sắm | [02.02](API_ACCOUNTS.md) |
| FR-A02 | Đăng nhập, đăng xuất | [02.01](API_ACCOUNTS.md), [02.03](API_ACCOUNTS.md), [02.04](API_ACCOUNTS.md), [02.05](API_ACCOUNTS.md) |
| FR-A03 | Hồ sơ và địa chỉ mua sắm | [02.06](API_ACCOUNTS.md), [02.07](API_ACCOUNTS.md), [02.08](API_ACCOUNTS.md), [02.09](API_ACCOUNTS.md), [02.10](API_ACCOUNTS.md), [02.11](API_ACCOUNTS.md) |
| FR-A04 | Hồ sơ xác minh hãng | [03.01](API_BRANDS.md), [03.02](API_BRANDS.md) |
| FR-A05 | Hợp đồng, phí và phạm vi | [03.03](API_BRANDS.md), [03.04](API_BRANDS.md) |
| FR-A06 | Mời quản trị hãng | [03.05](API_BRANDS.md), [03.06](API_BRANDS.md), [03.07](API_BRANDS.md) |
| FR-A07 | Bàn giao quyền | [03.08](API_BRANDS.md) |
| FR-A08 | Chuẩn bị và mở gian hàng | [03.09](API_BRANDS.md), [03.10](API_BRANDS.md), [03.11](API_BRANDS.md) |
| FR-A09 | Dừng, mở lại, đóng gian hàng | [03.11](API_BRANDS.md) |
| FR-A10 | Nhật ký quyết định | [13.02](API_CORE.md), [13.03](API_CORE.md) |
| FR-B01 | Soạn và sửa sản phẩm | [04.04](API_CATALOG.md), [04.05](API_CATALOG.md), [04.06](API_CATALOG.md), [04.08](API_CATALOG.md) |
| FR-B02 | Sửa giá, SKU và tồn | [04.07](API_CATALOG.md), [05.01](API_INVENTORY.md), [05.02](API_INVENTORY.md), [05.03](API_INVENTORY.md), [06.01](API_PRICING.md), [06.02](API_PRICING.md) |
| FR-B03 | Công khai hoặc ẩn sản phẩm | [04.09](API_CATALOG.md), [04.10](API_CATALOG.md) |
| FR-B04 | Duyệt, tìm, lọc | [04.01](API_CATALOG.md), [04.02](API_CATALOG.md) |
| FR-B05 | Xem chi tiết và chọn SKU | [04.03](API_CATALOG.md) |
| FR-B06 | Thêm, sửa, xóa dòng giỏ | [07.01](API_CART_CHECKOUT.md), [07.02](API_CART_CHECKOUT.md), [07.03](API_CART_CHECKOUT.md), [07.04](API_CART_CHECKOUT.md) |
| FR-B07 | Chọn địa chỉ và xem tổng phí | [07.05](API_CART_CHECKOUT.md) |
| FR-B08 | Xác nhận lại giỏ | [07.05](API_CART_CHECKOUT.md), [07.06](API_CART_CHECKOUT.md) |
| FR-B09 | Chốt đơn, giữ tồn, tách đơn | [07.06](API_CART_CHECKOUT.md) |
| FR-B10 | Tính hoa hồng và ưu đãi hãng | [06.03](API_PRICING.md), [07.06](API_CART_CHECKOUT.md) |
| FR-B11 | Voucher sàn | [06.04](API_PRICING.md), [06.05](API_PRICING.md), [07.05](API_CART_CHECKOUT.md) |
| FR-B12 | Dữ liệu đã chốt | [07.06](API_CART_CHECKOUT.md), [08.02](API_ORDERS.md), [08.04](API_ORDERS.md) |
| FR-B13 | Thanh toán mô phỏng | [09.01](API_PAYMENTS.md), [09.02](API_PAYMENTS.md), [09.03](API_PAYMENTS.md) |
| FR-B14 | Lỗi hoặc hết hạn thanh toán | [09.02](API_PAYMENTS.md), [09.03](API_PAYMENTS.md) |
| FR-C01 | Tra cứu đơn và kiện | [08.01](API_ORDERS.md), [08.02](API_ORDERS.md), [08.03](API_ORDERS.md), [08.04](API_ORDERS.md) |
| FR-C02 | Xác nhận, đóng gói, bàn giao | [10.01](API_FULFILLMENT.md), [10.02](API_FULFILLMENT.md), [10.03](API_FULFILLMENT.md) |
| FR-C03 | Kết quả giao hàng | [10.04](API_FULFILLMENT.md) |
| FR-C04 | Hủy đơn | [08.05](API_ORDERS.md), [08.06](API_ORDERS.md), [08.07](API_ORDERS.md) |
| FR-C05 | Yêu cầu trả hàng | [10.05](API_FULFILLMENT.md), [10.06](API_FULFILLMENT.md), [10.07](API_FULFILLMENT.md) |
| FR-C06 | Kiểm tra hàng trả | [10.06](API_FULFILLMENT.md), [10.08](API_FULFILLMENT.md) |
| FR-C07 | Khiếu nại và nguồn gốc | [10.09](API_FULFILLMENT.md), [10.10](API_FULFILLMENT.md), [10.11](API_FULFILLMENT.md), [10.12](API_FULFILLMENT.md) |
| FR-C08 | Hoàn tiền mô phỏng | [09.04](API_PAYMENTS.md), [09.05](API_PAYMENTS.md) |
| FR-C09 | Điều chỉnh phí và số phải trả | [11.01](API_FINANCE.md) |
| FR-C10 | Lập kỳ đối soát | [11.02](API_FINANCE.md), [11.03](API_FINANCE.md), [11.04](API_FINANCE.md), [11.05](API_FINANCE.md), [11.06](API_FINANCE.md) |
| FR-C11 | Báo cáo hãng | [11.07](API_FINANCE.md) |
| FR-C12 | Hiệu quả toàn sàn | [11.08](API_FINANCE.md) |
| FR-D01 | Sản phẩm tương tự | [12.01](API_DISCOVERY_AI.md), [12.05](API_DISCOVERY_AI.md) |
| FR-D02 | Gợi ý dự phòng | [12.01](API_DISCOVERY_AI.md), [12.05](API_DISCOVERY_AI.md) |
| FR-D03 | Hiển thị và chọn gợi ý | [12.02](API_DISCOVERY_AI.md) |
| FR-D04 | Báo cáo nhu cầu | [12.03](API_DISCOVERY_AI.md), [12.04](API_DISCOVERY_AI.md) |
