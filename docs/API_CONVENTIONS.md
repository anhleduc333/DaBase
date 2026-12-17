# DaBase | 04.13.01 – Quy ước REST API v1

**Trạng thái:** Đề xuất hợp đồng giao tiếp React ↔ Django REST Framework, dựa trên mốc Git ae04cfd. Chỉ GET /api/v1/health/ đã được trình diễn. Các đường dẫn, mã lỗi và ví dụ nghiệp vụ còn lại là thiết kế, không phải API đã chạy. Không cần thêm dịch vụ hoặc chạy migration để đọc tài liệu này.

Đọc cùng [Kiến trúc hệ thống](SYSTEM_ARCHITECTURE.md), [Phân chia module](MODULE_ARCHITECTURE.md), [ERD tổng thể](ERD_OVERVIEW.md), [Ma trận quyền](PERMISSION_MATRIX.md), [Quy trình](BUSINESS_WORKFLOWS.md), [Yêu cầu chức năng](FUNCTIONAL_REQUIREMENTS.md) và [Yêu cầu phi chức năng](NON_FUNCTIONAL_REQUIREMENTS.md).

## 1. Quyết định chính

Mỗi API biểu diễn công việc người dùng được phép làm, không tự động tạo một nhóm CRUD cho mỗi bảng. Ví dụ khách có thể gửi yêu cầu hủy chiếc áo thuộc đơn mình; không có API để khách sửa trực tiếp trạng thái OrderUnit, số tiền Refund hoặc dòng LedgerEntry.

| Chủ đề | Quy ước đề xuất |
|---|---|
| Tiền tố | /api/v1/ với dấu gạch chéo cuối đường dẫn |
| Dữ liệu | JSON UTF-8, trường snake_case, enum nghiệp vụ giữ đúng chữ hoa trong ERD |
| Danh tính | Phiên Django, kiểm tra quyền hiện tại ở backend; không thêm JWT cho MVP web cùng nguồn |
| Ghi dữ liệu | CSRF cho thao tác thay đổi, bao gồm đăng nhập và đăng xuất |
| Thành công | Đối tượng JSON trực tiếp; danh sách phân trang có cấu trúc riêng; 204 không có nội dung |
| Lỗi | Mã ổn định cho chương trình, thông báo tiếng Việt cho người dùng, mã yêu cầu để tra cứu |
| Thu, hoàn và chuyển tiền | Chỉ mô phỏng. Xác minh kết quả từ nguồn; không tin số tiền hay trạng thái do trình duyệt gửi |
| Thời gian | ISO 8601 có múi giờ, ưu tiên UTC khi trả API; giao diện hiển thị giờ Việt Nam |
| Tiền | VND nguyên, không dùng số thực; phân biệt tiền hàng, voucher và phí giao |
| Truy vết | X-Request-ID cho mỗi lần gọi; Idempotency-Key cho một ý định nghiệp vụ cần chống lặp |

Không đổi ý nghĩa của trường hiện có trong v1. Trường mới không bắt buộc có thể bổ sung khi client cũ bỏ qua an toàn. Đổi kiểu dữ liệu, bỏ trường bắt buộc hoặc đổi nghĩa trạng thái cần kế hoạch chuyển phiên bản. Không mặc định frontend hiểu một trạng thái mới là thành công.

## 2. Đường dẫn và phương thức

React gọi đường dẫn tương đối /api/v1/... qua Vite tại localhost:5173. Vite chuyển tiếp /api/ tới Django ở 127.0.0.1:8000. Không ghi cứng địa chỉ máy phát triển trong từng component. Khi kiểm tra phiên bằng trình duyệt, dùng nhất quán một địa chỉ phía trình duyệt; không lấy cookie từ tab 127.0.0.1 để giả định tab localhost đã đăng nhập.

| Nhóm | Ví dụ đề xuất | Phạm vi |
|---|---|---|
| Hệ thống | GET /api/v1/health/ | Giữ nguyên route core:health-check |
| Phiên | GET /api/v1/auth/session/ | Trạng thái đăng nhập của chính phiên |
| Công khai | GET /api/v1/products/ | Chỉ sản phẩm đủ điều kiện công khai |
| Khách hàng | GET /api/v1/me/orders/ | Chỉ đơn của khách hiện tại |
| Quản trị hãng | GET /api/v1/brand/orders/ | Đơn con của hãng đang có phân công hợp lệ |
| Nội bộ sàn | GET /api/v1/platform/settlements/ | Kiểm tra quyền tài chính cụ thể |
| Thao tác nghiệp vụ | POST /api/v1/me/orders/{checkout_ref}/cancellations/ | Tạo yêu cầu hủy, không sửa kết quả duyệt |

Tên tài nguyên tiếng Anh, chữ thường, nhiều từ nối bằng dấu gạch ngang. Tên trường JSON và query dùng dấu gạch dưới. Không dùng tên app làm ràng buộc đường dẫn nếu luồng đi qua nhiều app. /admin/ của giao diện và Django Admin kỹ thuật không thay thế API quản trị.

- GET và HEAD không tạo đơn, không gửi lệnh tiền và không thay trạng thái kinh doanh. Ghi nhận tương tác Discovery dùng POST riêng khi được phép.
- POST tạo tài nguyên hoặc yêu cầu xử lý. Không dùng GET cho đăng xuất, xác nhận hoặc duyệt.
- PATCH chỉ cho phép trường được công bố, ví dụ sửa số lượng một dòng giỏ. Từ chối trường không được phép thay vì âm thầm chấp nhận.
- DELETE chỉ dùng với tài nguyên được phép bỏ, ví dụ dòng giỏ. Không xóa lịch sử thanh toán, đơn, báo cáo hoặc nhật ký đã ghi.
- Không mở API ghi tổng quát cho AuditEvent, PendingTask, MockOperation, MockTransfer hoặc LedgerEntry. Công cụ mô phỏng do backend kiểm soát.

## 3. Mã định danh và dữ liệu

| Dữ liệu | Cách biểu diễn |
|---|---|
| Đơn tổng | checkout_ref dạng UUID do backend cấp, không tạo thêm order_ref đồng nghĩa |
| Đơn con | brand_order_ref, không dùng mã đơn tổng làm bằng chứng quyền của hãng |
| Dòng hàng | line_ref; khi trả hàng gửi dòng, kiện liên quan và số lượng, để backend xác định đơn vị hợp lệ |
| Giao dịch | payment_ref hoặc refund_ref để tra cứu theo đúng chủ |
| ID kiểu bigint cần công bố | Chuỗi chữ số để tránh mất độ chính xác ở JavaScript; không tự đổi mọi PK thành UUID |
| Tiền | Số nguyên không âm trong miền số nguyên an toàn của JavaScript; chỉ tiêu ròng cho phép âm nếu hợp đồng nêu rõ. Nếu vượt miền phải đổi hợp đồng trước khi nhận, không làm tròn |
| Tỷ lệ | Số nguyên theo điểm cơ bản khi áp dụng, 800 tương ứng 8% |
| Thời điểm | Ví dụ 2026-12-17T17:54:48Z tương ứng 00:54:48 ngày 18/12 tại Việt Nam |
| Trường thiếu | Không gửi trong PATCH nghĩa là giữ nguyên; null chỉ dùng khi được phép xóa giá trị; danh sách rỗng là [] |

Mã UUID hoặc ID khó đoán không phải cơ chế phân quyền. Không đưa mật khẩu, mã mời, địa chỉ hoặc token vào URL hay log. Không trả nguyên model qua serializer tự động; xác định trường đọc, ghi và trường chỉ backend tính theo từng nhóm quyền.

## 4. Phiên đăng nhập, CSRF và phân quyền

### 4.1. Vòng đời dự kiến

1. React lấy CSRF qua GET /api/v1/auth/csrf/ trước thao tác ghi, kể cả đăng nhập. Đề xuất trả csrf_token trong JSON, đặt cookie CSRF tương ứng, không cache. Không trả cookie phiên trong JSON.
2. Gửi POST /api/v1/auth/login/ kèm X-CSRFToken và thông tin đăng nhập. Backend phải kiểm tra CSRF cả khi người dùng chưa xác thực. Không chỉ trông chờ lớp xác thực phiên của API bảo vệ đăng nhập.
3. Khi đăng nhập thành công, trình duyệt quản lý cookie phiên HttpOnly. Lấy lại CSRF mới sau thay đổi phiên, đồng bộ thông tin người dùng qua GET /api/v1/auth/session/. Không lưu mật khẩu hay mã phiên trong localStorage.
4. Mỗi yêu cầu bảo vệ kiểm tra tài khoản còn hoạt động, auth_version, phân công, quyền thao tác và phạm vi đối tượng. Khi bàn giao, phiên cũ không được thực hiện yêu cầu bảo vệ kế tiếp.
5. Đăng xuất bằng POST có CSRF. Xóa dữ liệu người dùng đang hiển thị, đổi mã phiên đo lường và lấy lại CSRF khi cần thao tác mới.

Dùng cookie Secure khi triển khai HTTPS. Cấu hình origin theo địa chỉ thực tế được phép. Kiểm thử với proxy Vite, không tắt CSRF hoặc cho phép mọi origin để xử lý lỗi môi trường. Phản hồi chứa phiên, hồ sơ, đơn, số liệu hãng hoặc CSRF dùng Cache-Control: no-store.

### 4.2. Quy tắc trả lỗi xác thực

Để dùng nhất quán với phiên Django, đề xuất trả 403 kèm mã AUTH_REQUIRED khi truy cập tài nguyên bảo vệ mà chưa có phiên hợp lệ; 403 PERMISSION_DENIED khi đã xác thực nhưng không có quyền thao tác; 403 CSRF_FAILED khi yêu cầu thiếu hoặc sai bằng chứng CSRF. Không dựa riêng vào mã 403 để tự đăng xuất. Nếu chính sách xác thực thay đổi, cập nhật đồng thời hợp đồng và kiểm thử frontend.

GET /auth/session/ trả 200 với authenticated = false khi chưa đăng nhập, không coi mở trang công khai là lỗi. Với tài nguyên thuộc khách hoặc hãng khác mà không được biết sự tồn tại, lọc theo phạm vi trước rồi trả 404 NOT_FOUND giống đối tượng không tồn tại. Không trả tên chủ thật trong lỗi.

| Người gọi | Được xem | Không được nhận |
|---|---|---|
| Khách vãng lai | Danh mục công khai và giỏ tạm của phiên | Đơn của người khác, tồn nội bộ |
| CUSTOMER | Hồ sơ, giỏ, đơn và khoản hoàn của chính mình | Công nợ, phí nội bộ và thông tin khách khác |
| BRAND | Đơn con và báo cáo được phép của hãng mình | Dòng hàng hãng khác, biên nhận chung, quyền xác nhận chuyển tiền |
| PLATFORM | Dữ liệu theo từng quyền được giao | Quyền tài chính mặc định chỉ vì có tài khoản nội bộ |

Áp dụng cùng bộ lọc cho danh sách, tổng số, tìm kiếm, chi tiết, file tải xuống và báo cáo. Không tải toàn sàn rồi ẩn bằng React. Khi hãng bị đình chỉ, tách quyền bán mới khỏi quyền xử lý nghĩa vụ cũ theo ma trận. Không cho phép tự gán user_id, brand_id, is_staff, is_superuser hoặc trạng thái phê duyệt từ request thông thường.

## 5. Phản hồi thành công và lỗi

### 5.1. Không phá vỡ health check

Giữ cấu trúc cấp cao hiện có. Ví dụ đã rút gọn phần thời gian:

```json
{
  "project": "DaBase",
  "status": "healthy",
  "services": {"backend": "online", "database": "online"},
  "timestamp": "2026-12-17T17:54:48Z"
}
```

Không bọc thêm data hoặc success. Nếu health trả 503 với JSON trạng thái hợp lệ, giữ nhánh xử lý riêng của getHealth(). Nếu proxy trả HTML, mất mạng hoặc quá thời gian, hiển thị lỗi kết nối, không tự suy luận riêng PostgreSQL đã ngừng hoạt động.

### 5.2. Chi tiết nghiệp vụ

Ví dụ đơn đã thu của hai hãng trước khi hoàn; các mã chỉ dùng minh họa.

```json
{
  "checkout_ref": "ce9de17c-2bc5-43e4-96b2-1d248a60c60d",
  "checkout_status": "CONFIRMED",
  "payment_status": "SUCCEEDED",
  "goods_amount": 2000000,
  "voucher_amount": 100000,
  "shipping_amount": 0,
  "total_due": 1900000,
  "refunded_amount": 0,
  "currency": "VND"
}
```

Sau khi hoàn B thành công, refunded_amount là 760000, total_due vẫn là 1900000. Khách còn trả 1140000. Không đổi payment_status thành FAILED hay hiểu CONFIRMED là toàn bộ kiện đã giao.

### 5.3. Lỗi chuẩn

```json
{
  "error": {
    "code": "CART_CHANGED",
    "message": "Giỏ hàng đã thay đổi. Vui lòng kiểm tra lại trước khi đặt.",
    "fields": {},
    "request_id": "c377a2f5-6c09-43cd-89dd-5b2abfd974f4"
  }
}
```

Frontend rẽ nhánh theo code, không so chuỗi message. fields là ánh xạ tên trường tới mảng lỗi, ví dụ {"quantity": ["Số lượng phải lớn hơn 0."]}. Không phản chiếu dữ liệu nhạy cảm. request_id trùng X-Request-ID do máy chủ cấp hoặc xác minh. Hợp đồng này cần lớp xử lý lỗi thống nhất; không giả định mọi phản hồi mặc định của Django, DRF hoặc Vite đã có dạng này.

| HTTP | Ví dụ mã | Hành động frontend |
|---|---|---|
| 200 | Đọc hoặc cập nhật thành công | Đọc JSON theo hợp đồng |
| 201 | Tạo mới thành công | Lưu mã tài nguyên; dùng Location nếu endpoint công bố |
| 202 | Đã nhận, chưa có kết luận | Hiển thị đang xử lý và tra cứu qua status_url hợp lệ |
| 204 | Hoàn thành, không nội dung | Không gọi response.json() |
| 400 | VALIDATION_ERROR, INVALID_FILTER | Hiển thị lỗi nhập liệu |
| 403 | AUTH_REQUIRED, PERMISSION_DENIED, CSRF_FAILED | Phân biệt thiếu phiên, thiếu quyền và CSRF |
| 404 | NOT_FOUND | Không tiết lộ tài nguyên ngoài phạm vi |
| 405 | METHOD_NOT_ALLOWED | Kiểm tra phương thức, không thử ngẫu nhiên |
| 409 | CART_CHANGED, OUT_OF_STOCK, IDEMPOTENCY_CONFLICT | Đọc lại nguồn; không tự chấp nhận thay đổi giá |
| 415 | UNSUPPORTED_MEDIA_TYPE | Gửi đúng định dạng |
| 429 | RATE_LIMITED | Tôn trọng Retry-After nếu có và giới hạn số lần thử |
| 500, 503 | INTERNAL_ERROR, SERVICE_UNAVAILABLE | Giữ mã tra cứu; không tự gửi lại giao dịch tài chính |

Các phản hồi 202, 204 và lỗi health là các trường hợp khác nhau, không ép tất cả vào một kiểu trả về. Lỗi kết nối, timeout, JSON hỏng và HTML từ proxy là lỗi tầng truyền tải hoặc định dạng, không phải bằng chứng giao dịch chưa diễn ra.

## 6. Chống xử lý trùng và xử lý kết quả chưa rõ

### 6.1. Ba mã cần phân biệt

| Mã | Ai tạo | Vòng đời |
|---|---|---|
| X-Request-ID | Backend | Mới cho từng lần HTTP, dùng tra log |
| Idempotency-Key | Client tạo UUID cho một ý định thao tác | Giữ nguyên khi gửi lại nội dung cũ trong cùng ngữ cảnh |
| checkout_ref, payment_ref, refund_ref | Backend | Ổn định để truy vấn tài nguyên và đối chiếu |

Bắt buộc Idempotency-Key cho các thao tác chốt đơn, bắt đầu thu, quyết định hoàn và phát lệnh chuyển thuộc API được phép. Từng hợp đồng nêu rõ trường bắt buộc. Không dùng khóa này thay CSRF hoặc phân quyền. Khi chốt giỏ, ánh xạ header tới Order.request_key; không gửi thêm một bản khác trong body.

Phạm vi khóa gồm người thực hiện, loại thao tác và đối tượng khi thích hợp. Backend tự chuẩn hóa nội dung, gồm phiên bản giỏ và lựa chọn đã xác nhận. Không dùng X-Request-ID, thời gian gửi lại hoặc CSRF để tính dấu nội dung. Các thao tác chưa có chỗ lưu khóa và kết quả trong ERD phải chốt cách lưu trước khi lập trình. Không mặc định mọi POST đã có khả năng chống lặp.

### 6.2. Chốt giỏ an toàn

1. Kiểm tra phiên, quyền, CSRF và cấu trúc yêu cầu.
2. Tra cứu theo khách và khóa trước khi từ chối giỏ đã đóng. Nếu cùng nội dung, trả đúng đơn cũ; nếu khác thì 409 IDEMPOTENCY_CONFLICT.
3. Với yêu cầu mới, khóa giỏ và kiểm tra revision, địa chỉ, SKU, quyền bán, giá, phần giữ và ưu đãi. Tổng tiền từ client chỉ có thể là giá trị khách đã xác nhận để so sánh, không phải nguồn tính tiền.
4. Nếu dữ liệu thay đổi, trả 409 yêu cầu xác nhận lại. Không đặt một phần giỏ hoặc tự thay món khác. Nếu khách xác nhận nội dung mới, tạo ý định mới với khóa mới.
5. Nếu hợp lệ, ghi đơn và các khoản giữ nguyên tử. Hai yêu cầu đồng thời cùng khóa chỉ tạo một đơn. Đề xuất trả 201 lần tạo, 200 khi đọc lại đơn đã có.
6. Nếu mất phản hồi trước khi nhận checkout_ref, không tạo khóa khác. Gửi lại đúng yêu cầu chốt với khóa cũ khi vẫn đủ điều kiện xác thực. Nếu đã có mã đơn, ưu tiên đọc trạng thái đơn.

### 6.3. Mất phản hồi thanh toán

```mermaid
flowchart TD
    A["Khách xác nhận thanh toán"] --> B{"Có kết luận đã xác minh?"}
    B -->|Có| C["Hiển thị trạng thái từ backend"]
    B -->|Không| D["Tra cứu lần thu hiện có"]
    D --> E{"Kết quả lần thu"}
    E -->|SUCCEEDED| F["Xem đơn đã xác nhận"]
    E -->|FAILED| G["Thông báo không thu và hướng dẫn chốt lại"]
    E -->|UNKNOWN hoặc REVIEW| H["Chờ xác minh, không thu lại"]
    E -->|PROCESSING| I["Tra cứu có giới hạn"]
```

Đề xuất GET /api/v1/me/orders/{checkout_ref}/payment/ để khách có mã đơn nhưng chưa nhận được payment_ref vẫn tra cứu được. Nếu PENDING trước khi bắt đầu thu, chỉ cho khách xác nhận theo đúng luồng khi còn hiệu lực. Nếu trạng thái là REVERSAL_REQUIRED hoặc REVERSED thì theo dõi hoàn ngoại lệ, không hiển thị đơn đang chuẩn bị giao.

Chỉ kiểm tra trạng thái tự động có giới hạn, ví dụ sau 2, 5 và 10 giây rồi chuyển sang nút kiểm tra lại. Tạm dừng khi rời trang. Không phát lệnh thu mới do timeout. Khi thu đúng hạn nhưng nhận kết quả trễ, theo WF03 phải kiểm chứng thời điểm thực thu, trạng thái đơn và nguồn lực còn giữ. Không hồi sinh đơn đã đóng.

## 7. Danh sách, lọc và phân trang

Ví dụ đường dẫn tương đối:

```text
/api/v1/products/?q=ao&color=BLACK&size=M&min_price=300000&max_price=600000&ordering=price&page=1&page_size=20
```

Đề xuất page bắt đầu từ 1, page_size mặc định 20, tối đa 50. Dùng danh sách cho phép đối với trường lọc và sắp xếp. Tham số không hợp lệ trả 400; trang hợp lệ nhưng vượt số trang trả 404. Trang 1 của tập rỗng trả 200 với count bằng 0 và results rỗng. Phá hòa bằng định danh ổn định để giảm lặp giữa trang.

```json
{
  "count": 0,
  "next": null,
  "previous": null,
  "results": []
}
```

Khi có trang liền kề, next và previous là đường dẫn tương đối cùng API. Không tự động gửi cookie hoặc CSRF tới host được đưa vào qua dữ liệu phản hồi. Lọc theo quyền trước khi đếm; danh mục trả một thẻ mỗi Product. Tất cả điều kiện màu, cỡ, giá và tồn phải khớp cùng SKU trước khi nhóm, sắp xếp và phân trang. Giá thẻ là giá đúng SKU đại diện, không lấy mức thấp nhất của biến thể ngoài bộ lọc.

## 8. Tác động đến React và Django

| Thành phần | Giữ nguyên | Việc phải làm khi triển khai |
|---|---|---|
| frontend/src/api/client.ts | Tách xử lý mạng khỏi giao diện | Thêm phương thức ghi, CSRF, mã yêu cầu, lỗi chuẩn, 202 và 204; không tự thử lại lệnh tiền |
| frontend/src/api/health.ts | Kiểm tra hình dạng JSON và xử lý 503 hợp lệ | Kiểm thử hồi quy sau khi mở rộng client |
| frontend/vite.config.ts | Proxy /api/ | Kiểm tra cookie và CSRF qua đúng origin |
| backend/core | Giữ core:health-check | Không khai báo trùng endpoint khi thêm bộ định tuyến API |
| backend/api/v1 | Điểm vào dự kiến | Tách kiểm tra đầu vào, quyền, lỗi, serializer và gọi quy trình nghiệp vụ |
| workflows và module sở hữu dữ liệu | Quy tắc thuộc backend | Thực hiện giao dịch, khóa chống lặp và kiểm tra lại phạm vi |

Chưa sửa các file mã nguồn trong bước này. Đặc biệt, helper chỉ đọc JSON không tự tương thích với 204. Trước khi thêm thao tác ghi phải xem lại mã thực tế và chạy lại build, lint, kiểm tra Django và các ca API.

## 9. Mẫu bắt buộc cho từng endpoint tiếp theo

| Thành phần | Cần đặc tả |
|---|---|
| Định danh | Mã API, mã FR hoặc WF, phương thức, đường dẫn và mục đích |
| Quyền | Chủ thể, điều kiện phiên, phạm vi đối tượng, trường được đọc hoặc ghi, cách ẩn đối tượng ngoài quyền |
| Đầu vào | Path, query, header, body, kiểu, giới hạn, trường bắt buộc, null và giá trị mặc định |
| Thành công | HTTP, ví dụ dữ liệu, nguồn tính toán, tác động và trạng thái sau commit |
| Thất bại | Mã ổn định, HTTP, thông báo, hành động tiếp theo và trạng thái chưa rõ |
| Chống lặp | Khóa, phạm vi, nơi lưu, dấu nội dung, xử lý đồng thời và cách tra cứu |
| Kiểm thử | Ca đúng, sai quyền, sai dữ liệu, gửi lại, lỗi gián đoạn và kiểm tra dữ liệu sau giao dịch |

## 10. Ca nghiệm thu quy ước

| Mã | Thao tác | Kỳ vọng |
|---|---|---|
| API01 | Health qua Django và Vite | Giữ JSON hiện tại và tên route |
| API02 | Health 503 JSON hợp lệ, sau đó proxy trả HTML | Giao diện phân biệt hai lỗi |
| API03 | Đăng nhập thiếu CSRF | Bị từ chối, không tạo phiên đăng nhập |
| API04 | Đăng nhập hợp lệ rồi gửi POST bằng CSRF mới | Không lỗi do dùng lại mã cũ |
| API05 | Dùng phiên quản trị cũ sau bàn giao | Không đọc hoặc ghi được nội dung được bảo vệ |
| API06 | A truy vấn đơn B và sửa query lọc theo B | Không lộ nội dung hoặc tổng số |
| API07 | Khách sửa số tiền, hãng hoặc trạng thái trong body | Không thay đổi quyết định của backend |
| API08 | Gửi cùng thao tác ba lần, gồm hai lần đồng thời | Một hiệu lực nghiệp vụ, không thu hoặc ghi trùng |
| API09 | Cùng khóa khác nội dung | 409, không ghi đè kết quả cũ |
| API10 | Hai khách dùng cùng chuỗi khóa | Tách biệt hai chủ thể |
| API11 | Mất phản hồi sau thu thành công | Tra đúng lần thu cũ, không tạo lệnh mới |
| API12 | 204 không có body | Frontend không cố giải mã JSON |
| API13 | Danh mục chỉ khớp màu và cỡ trên hai SKU khác nhau | Không trả mẫu sai điều kiện |
| API14 | Giỏ thay đổi giá trước khi chốt | 409 và yêu cầu xác nhận lại |
| API15 | Khoản thu chưa xác minh | Không giao hàng hoặc tự hướng dẫn khách trả thêm |
| API16 | Đọc lỗi và nhật ký có dữ liệu đánh dấu giả lập | Không lộ cookie, mật khẩu, mã mời hoặc địa chỉ đầy đủ |

Đây là tiêu chí kiểm thử dự kiến, chưa phải kết quả thực thi. Bước 04.13.02 tập trung vào Accounts và phiên: CSRF, đăng ký khách, đăng nhập, xem phiên, đăng xuất, hồ sơ và sổ địa chỉ. Sau đó mới mở rộng sang quyền hãng, danh mục, giỏ, thanh toán và các luồng còn lại.
