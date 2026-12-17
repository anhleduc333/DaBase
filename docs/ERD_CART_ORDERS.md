# DaBase | 04.12.06 – ERD giỏ hàng và đơn hàng nhiều thương hiệu

**Trạng thái:** Đề xuất 8 bảng trong app orders cho MVP. Chưa tạo bảng, chạy migration hay kiểm thử giao dịch trên PostgreSQL. Tiền tính bằng VND nguyên; thanh toán và giao vận bên ngoài chỉ mô phỏng.

Đọc cùng [Tài khoản](ERD_ACCOUNTS.md), [Thương hiệu](ERD_BRANDS.md), [Danh mục](ERD_CATALOG.md), [Tồn kho](ERD_INVENTORY.md), [Giá và phí](ERD_PRICING.md) và [Yêu cầu chức năng](FUNCTIONAL_REQUIREMENTS.md). Trọng tâm: FR-B06–B14, FR-C01–C10.

## 1. Quyết định thiết kế

- Giỏ chỉ lưu lựa chọn mua. Thêm vào giỏ không giữ tồn, không chốt giá, không sử dụng suất ưu đãi.
- Khách đăng nhập trước khi đặt. MVP chốt toàn bộ giỏ đã xác nhận, một địa chỉ giao và một loại tiền cho mỗi đơn tổng. Nếu muốn bỏ món, khách sửa giỏ và xác nhận lại.
- Một lần chốt thành công tạo một Order, một BrandOrder cho từng hãng, một OrderLine cho mỗi SKU và một OrderUnit cho mỗi đơn vị bán. Một đơn vị có thể là một đôi giày hoặc một bộ quần áo, không nhất thiết là một vật rời.
- Một giao dịch thu thành công cho cả đơn tổng. Những lần thử thanh toán, hoàn và đối soát thuộc các bước riêng. Một đơn con có thể đi nhiều kiện.
- Không gộp tình trạng thanh toán, giao, hủy, trả và hoàn thành một trường duy nhất. Giữ nguyên giá trị gốc sau chốt; tính số còn lại từ các sự kiện đã xác nhận.
- Một dòng trên mỗi đơn vị là lựa chọn cho giỏ thời trang bán lẻ ít món. Cách này thêm bản ghi nhưng giải quyết được chia kiện, trả lẻ và đồng dư. Nếu phát triển bán sỉ, đánh giá lại trước khi mở số lượng lớn.

## 2. Sơ đồ quan hệ

~~~mermaid
erDiagram
    USER ||--o{ CART : "giỏ đã đăng nhập"
    CART ||--o{ CART_LINE : "lựa chọn"
    SKU ||--o{ CART_LINE : "được chọn"
    CART ||--o| CUSTOMER_ORDER : "chốt một lần"
    USER ||--o{ CUSTOMER_ORDER : "mua"
    CUSTOMER_ORDER ||--|| ORDER_ADDRESS : "địa chỉ lúc chốt"
    CUSTOMER_ORDER ||--|{ BRAND_ORDER : "tách theo hãng"
    BRAND ||--o{ BRAND_ORDER : "xử lý phần mình"
    BRAND_ORDER ||--|{ ORDER_LINE : "dòng hàng"
    SKU ||--o{ ORDER_LINE : "biến thể"
    ORDER_LINE ||--|{ ORDER_UNIT : "đơn vị bán"
    ORDER_UNIT ||--o{ CANCELLATION : "lịch sử yêu cầu hủy"
~~~

CUSTOMER_ORDER là nhãn sơ đồ của model Order, không phải bảng thứ chín. USER, BRAND và SKU đã có. Giỏ khách vãng lai được lưu theo phiên phía máy chủ, không cần tạo User giả. Sơ đồ không vẽ các FK đến giá, hợp đồng và người duyệt để dễ đọc.

## 3. Từ điển dữ liệu

Tên vật lý dự kiến theo Django. Mỗi bảng có created_at kiểu timestamptz và id bigint tự sinh làm PK, riêng OrderAddress dùng order_id làm PK. Các cột thời điểm là timestamptz; cột tiền là bigint không âm. NULL chỉ dùng khi ghi rõ. Cột gom cùng hàng trong bảng dưới đây là các trường riêng. Bảo vệ bản ghi nguồn đã được đơn tham chiếu; không xóa dây chuyền lịch sử khi khách xóa địa chỉ hoặc hãng ẩn SKU.

### 3.1. Cart – orders_cart

| Cột | Kiểu | Quy tắc |
|---|---|---|
| customer_id | bigint FK User | Tài khoản CUSTOMER sở hữu giỏ |
| status | varchar(16) | ACTIVE, CHECKED_OUT hoặc ABANDONED |
| revision | bigint | Bắt đầu từ 1, tăng sau mỗi lần sửa giỏ |
| updated_at | timestamptz | Cập nhật cả khi dòng hàng thay đổi |

Tối đa một giỏ ACTIVE mỗi khách. Khi chốt thành công, chuyển giỏ sang CHECKED_OUT trong cùng giao dịch tạo đơn, kể cả khi chưa thanh toán. Khách có thể tạo giỏ mới. Nếu lần thanh toán cũ chưa rõ kết quả, hiển thị đơn đang xác minh, không tự chép để thu lại. Sau khi xác nhận không thu và đã giải phóng phần giữ, cho khách chủ động mua lại bằng giỏ mới và giá hiện hành.

### 3.2. CartLine – orders_cartline

| Cột | Kiểu | Quy tắc |
|---|---|---|
| cart_id | bigint FK Cart | Chỉ sửa khi giỏ ACTIVE và đúng chủ |
| sku_id | bigint FK SKU | UNIQUE(cart_id, sku_id) |
| quantity | integer | Lớn hơn 0; muốn bỏ món thì xóa dòng |
| updated_at | timestamptz | Lần sửa gần nhất |

Đề xuất gộp giỏ tạm sau đăng nhập: giữ các SKU khác nhau; nếu trùng SKU, lấy số lượng lớn hơn giữa hai giỏ, thông báo và cho khách sửa thay vì tự cộng. Đánh dấu phiên tạm đã gộp chỉ sau khi lưu thành công. Giữ dòng hết hàng với cảnh báo; không âm thầm thay cỡ hoặc xóa món. Không lưu giá khách gửi làm căn cứ thanh toán.

### 3.3. Order – orders_order

| Cột | Kiểu | Quy tắc |
|---|---|---|
| checkout_ref | uuid | UNIQUE, do máy chủ cấp; cùng mã với StockReservation và BudgetHold |
| cart_id | bigint FK Cart | UNIQUE: một giỏ không sinh hai đơn, kể cả dùng hai khóa yêu cầu |
| customer_id | bigint FK User | Phải trùng chủ giỏ |
| request_key | uuid | UNIQUE(customer_id, request_key), chống lặp thao tác chốt |
| request_digest | varchar(64) | Dấu kiểm chứng nội dung chuẩn hóa; cùng khóa khác nội dung báo xung đột |
| cart_revision | bigint | Phiên bản giỏ đã xác nhận |
| market_code, currency | varchar(2), varchar(3) | VN, VND trong MVP |
| voucher_id | bigint FK Voucher NULL | Tối đa một mã, không áp dụng cho phí giao |
| goods_amount | bigint | Tổng tiền hàng sau giảm của hãng, trước voucher |
| voucher_amount | bigint | Tổng voucher sàn thực phân bổ |
| shipping_amount | bigint | Tổng phí giao đã báo cho khách |
| total_due | bigint | goods_amount − voucher_amount + shipping_amount |
| checkout_status | varchar(16) | AWAITING_PAYMENT, CONFIRMED hoặc CANCELLED |
| placed_at, hold_until | timestamptz | Thời điểm chốt và hạn giữ, hold_until > placed_at |
| confirmed_at, cancelled_at | timestamptz NULL | Chỉ ghi mốc tương ứng kết quả chốt |

AWAITING_PAYMENT bao gồm thời gian xác minh khi chưa có kết luận. Không dùng trường này làm bằng chứng đã thu tiền. CONFIRMED xác nhận đã thu hợp lệ, không đồng nghĩa đã giao. CANCELLED ở đây là lần chốt không thực hiện bán. Hủy sau thu đi theo từng OrderUnit, không xóa sự kiện thu đã xảy ra. Mã UUID không thay thế kiểm tra quyền.

### 3.4. OrderAddress – orders_orderaddress

| Cột | Kiểu | Quy tắc |
|---|---|---|
| order_id | bigint PK, FK Order | Một bản địa chỉ cho một đơn tổng |
| recipient_name | varchar(150) | Người nhận tại lúc chốt |
| recipient_phone | varchar(24) | Giữ số 0 đầu |
| country_code | varchar(2) | VN trong MVP |
| province_city, ward_commune | varchar(120) | Đơn vị hành chính khách đã xác nhận |
| address_line | varchar(255) | Chi tiết nơi giao |

Sao chép từ địa chỉ đúng chủ sau khi kiểm tra lại nội dung. Không cần FK bắt buộc đến sổ địa chỉ. Không tự cập nhật đơn khi khách sửa sổ. Chỉ trả thông tin cần giao cho hãng phụ trách kiện; không lộ danh sách địa chỉ, không đưa thông tin này vào log hay dữ liệu AI. Sửa địa chỉ sau chốt không thuộc MVP.

### 3.5. BrandOrder – orders_brandorder

| Cột | Kiểu | Quy tắc |
|---|---|---|
| order_id | bigint FK Order | Đơn tổng |
| brand_id | bigint FK Brand | UNIQUE(order_id, brand_id) |
| brand_order_ref | uuid | UNIQUE, mã tra cứu riêng của hãng |
| brand_name | varchar(160) | Tên hãng lúc chốt |
| contract_id | bigint FK BrandContract NULL | Bản ký chung khi tất cả dòng cùng hợp đồng |
| fee_policy_id | bigint FK FeePolicyVersion NULL | Phiên bản chung khi tất cả dòng cùng chính sách |
| goods_amount, voucher_amount | bigint | Tổng các dòng của riêng hãng |
| shipping_amount | bigint | Phí giao khách chịu của hãng này |
| shipping_quote | jsonb | Bản báo phí gồm mã kiện dự kiến, phần hàng và phí từng kiện, không chứa địa chỉ |
| fee_amount, seller_amount | bigint | Tổng phí thực và tiền hàng phải trả hãng trước điều chỉnh |

**Điểm cần thống nhất với 04.12.05:** một hãng có thể ký hai hợp đồng khác phạm vi cùng thời điểm. Nếu khách mua áo và giày cùng hãng theo hai bản ký, vẫn tạo một đơn con. Vì vậy, đề xuất lưu hợp đồng và chính sách bắt buộc ở từng OrderLine; ở BrandOrder chỉ lưu tham chiếu chung khi tất cả dòng giống nhau, nếu không thì NULL. Không chọn tùy tiện hợp đồng đầu tiên. Khi cùng hãng có nhiều chính sách, xét quyền lợi theo dòng đủ điều kiện nhưng chỉ dùng tối đa một suất ưu đãi cho đơn con, một trần chung của hãng. Nếu chính sách xung đột chưa có quy tắc thì chặn chốt và chuyển sàn rà soát.

Phí giao tính theo báo giá được duyệt lúc chốt. Nếu hãng tách kiện thực tế khác dự kiến, không tự tăng tiền khách trả; ghi chi phí thực riêng ở bước giao nhận. Tiền hàng phải trả hãng chưa bao gồm phân chia phí vận chuyển.

### 3.6. OrderLine – orders_orderline

| Cột | Kiểu | Quy tắc |
|---|---|---|
| brand_order_id | bigint FK BrandOrder | Hãng trên SKU, hợp đồng và đơn con phải khớp |
| line_ref | uuid | UNIQUE, ổn định khi phân bổ và gửi lại yêu cầu |
| sku_id | bigint FK SKU | UNIQUE(brand_order_id, sku_id) trong MVP |
| sku_code, product_name | varchar(96), varchar(200) | Mã và tên gốc lúc mua |
| color_label, size_label | varchar(100), varchar(80) | Cho phép chuỗi rỗng khi không có lựa chọn |
| size_chart_id | bigint FK SizeChart NULL | Phiên bản bảng cỡ lúc chốt nếu có |
| contract_id, fee_policy_id | bigint FK BrandContract, bigint FK FeePolicyVersion | Căn cứ của dòng; khớp phạm vi, hãng, thị trường và thời điểm |
| sku_price_id | bigint FK SKUPrice | Bản giá gốc |
| promotion_id | bigint FK BrandPromotion NULL | Đợt giảm của hãng nếu áp dụng |
| quantity | integer | Số đơn vị bán, lớn hơn 0 |
| list_unit_amount, sale_unit_amount | bigint | Giá niêm yết và giá công khai một đơn vị, 0 < giá bán ≤ giá niêm yết |
| goods_amount, voucher_amount | bigint | quantity × sale_unit_amount và phần voucher được chia |
| standard_bps, intro_bps | integer | Tỷ lệ gốc theo điểm cơ bản; 0 ≤ intro_bps ≤ standard_bps ≤ 10.000 |
| standard_fee, fee_discount, fee_amount | bigint | Phí chuẩn, tiền phí giảm thực tế, phí thực sau giảm |
| customer_goods_amount, seller_amount | bigint | goods_amount − voucher_amount và goods_amount − fee_amount |

Không lấy tên, giá hay tỷ lệ hiện tại để dựng lại hóa đơn cũ. Nếu hãng đổi nhãn cỡ, đơn cũ vẫn dùng size_label và phiên bản đã chốt. Cùng SKU chỉ có một dòng mỗi đơn con vì MVP chỉ có một giá công khai áp dụng cho toàn số lượng.

### 3.7. OrderUnit – orders_orderunit

| Cột | Kiểu | Quy tắc |
|---|---|---|
| line_id | bigint FK OrderLine | Dòng gốc |
| shipping_charge_id | bigint FK ShippingCharge | Bắt buộc, cùng BrandOrder. Tạo phần báo phí trước OrderUnit, kể cả phí 0. Không đổi liên kết khi tách kiện. |
| unit_no | integer | 1 đến quantity; UNIQUE(line_id, unit_no) |
| voucher_amount, fee_amount | bigint | Phần voucher và phí thực của đơn vị |
| customer_goods_amount, seller_amount | bigint | Tiền hàng khách trả và khoản phải trả hãng của đơn vị |
| fulfillment_status | varchar(20) | WAITING_PAYMENT, READY, PACKED, CANCEL_PENDING, CANCELLED, HANDED_OVER |
| updated_at | timestamptz | Mốc đổi trạng thái |

Số tiền đơn vị bất biến; trạng thái xử lý thay đổi. Sau bàn giao, theo dõi giao thực tế ở Shipment; không biến HANDED_OVER thành đã giao. Các bước sau liên kết kiện, trả, hoàn và điều chỉnh với cùng đơn vị. Không dùng SKU làm khóa hoàn vì nhiều người có thể mua cùng SKU.

**Cách chia tiền:** tính ở dòng theo 04.12.05 trước, sau đó chia voucher và phí thực riêng cho quantity bằng thương nguyên, phân từng đồng dư cho unit_no nhỏ nhất. Tiền khách và tiền hãng tính từ giá bán một đơn vị trừ đúng phần tương ứng; không chia lại độc lập cả bốn khoản. Khách chỉ chọn số lượng; backend chọn các đơn vị đủ điều kiện theo unit_no tăng dần trong phần hàng liên quan, không để khách chọn đồng dư.

### 3.8. Cancellation – orders_cancellation

| Cột | Kiểu | Quy tắc |
|---|---|---|
| unit_id | bigint FK OrderUnit | Một bản ghi cho một đơn vị yêu cầu hủy sau thu |
| request_ref | uuid | Mã nhóm thao tác, UNIQUE(request_ref, unit_id) |
| requested_by_id | bigint FK User | Người yêu cầu có quyền trên đơn |
| reason | text | Lý do không rỗng |
| previous_status | varchar(12) | READY hoặc PACKED trước khi chờ quyết định |
| status | varchar(12) | PENDING, APPROVED, REJECTED |
| decided_by_id | bigint FK User NULL | Người quyết định; NULL khi chưa duyệt hoặc tác vụ hệ thống có nhật ký |
| decided_at | timestamptz NULL | Bắt buộc khi có kết quả |
| decision_reason | text NULL | Căn cứ quyết định |

Tối đa một yêu cầu PENDING hoặc APPROVED trên mỗi đơn vị, cho phép lưu nhiều lần bị từ chối. Hủy trước lúc bắt đầu thu là hủy lần chốt chung, không cần tạo hàng loạt Cancellation. Khi chưa rõ đã thu hay chưa, phải xác minh trước. Sau thu, duyệt hủy không đồng nghĩa khách đã nhận tiền; ghi nghĩa vụ hoàn riêng. Nếu bác yêu cầu, chỉ phục hồi PACKED khi kiện thực tế vẫn hợp lệ.

## 4. Luồng chốt giỏ và kiểm soát cạnh tranh

1. Khách gửi mã yêu cầu, phiên bản giỏ, địa chỉ, lựa chọn voucher và báo giá đã xác nhận. Máy chủ xác định chủ tài khoản. Không coi giá hay brand_id do client gửi là giá trị chuẩn.
2. Tìm yêu cầu đã ghi theo khách và request_key trước khi từ chối giỏ đã đóng. Nếu cùng dấu kiểm chứng, trả đơn cũ; nếu khác, báo xung đột. Khi hai yêu cầu đến đồng thời, xử lý xung đột duy nhất bằng cách đọc lại kết quả đã ghi, không tạo đơn khác.
3. Khóa giỏ và kiểm tra lại phiên bản, quyền bán, điều khoản, địa chỉ, phí giao và giá. Nếu tổng hoặc thành phần quan trọng thay đổi, báo khách xác nhận lại. Không tự bỏ hãng B và chỉ thu A.
4. Trong một giao dịch, khóa nguồn lực theo thứ tự nhất quán, giữ toàn bộ tồn và hạn mức, ghi đơn tổng, địa chỉ, đơn con, dòng và đơn vị, chuyển giỏ sang CHECKED_OUT. Nếu lỗi, hoàn tác toàn bộ lần chốt, giữ giỏ có thể sửa. Không gọi dịch vụ thanh toán khi đang giữ khóa.
5. Sau khi ghi thành công, bắt đầu WF03 bằng mã đơn cũ. Khi đã thu hợp lệ, chuyển đơn vị sang READY, tiêu thụ khoản giữ một lần. Nếu chưa rõ kết quả thì chặn giao, không tự đặt lại. Nếu chắc chắn không thu, giải phóng phần giữ một lần và hủy các đơn vị chưa bán.
6. Khi hủy và giao cùng lúc, cả hai đường xử lý khóa cùng các OrderUnit theo thứ tự id. Nếu CANCEL_PENDING ghi trước thì không bàn giao; nếu HANDED_OVER ghi trước thì không hủy như hàng chưa gửi. Duyệt hủy phải gỡ khỏi kiện và lập nghĩa vụ hoàn đúng một lần.

## 5. Ràng buộc và quyền truy cập

| Mã | Lớp kiểm soát | Yêu cầu |
|---|---|---|
| CO01 | DB | UNIQUE có điều kiện một giỏ ACTIVE mỗi khách; không trùng SKU trong giỏ |
| CO02 | DB | Một đơn trên một giỏ; checkout_ref duy nhất; một cặp khách và request_key chỉ tạo tối đa một đơn |
| CO03 | DB | Một đơn con cho mỗi hãng trong đơn tổng, một dòng mỗi SKU trong đơn con, một số thứ tự mỗi đơn vị trong dòng |
| CO04 | DB | CHECK số lượng dương, tiền không âm, voucher không vượt tiền hàng, fee_discount ≤ standard_fee, fee_amount = standard_fee − fee_discount và công thức cùng dòng |
| CO05 | DB | UNIQUE có điều kiện trên unit_id khi trạng thái hủy thuộc PENDING hoặc APPROVED |
| CO06 | Dịch vụ | Đúng chủ giỏ và địa chỉ, đúng hãng của SKU, hợp đồng và bảng giá; đúng số lượng OrderUnit, tổng tiền khớp giữa các bảng |
| CO07 | Dịch vụ | Tổng phí giao theo báo giá kiện bằng phí đơn con; cộng các đơn con khớp đơn tổng, kể cả khi một hãng có nhiều hợp đồng |
| CO08 | API | Khách xem đơn của mình; hãng chỉ thấy đơn con, phần phí và địa chỉ cần thiết; sàn theo nhiệm vụ. Không lộ cả giỏ qua tổng số, tìm kiếm hoặc báo cáo |

Chỉ mục đề xuất: Order(customer_id, placed_at), BrandOrder(brand_id, created_at), Order(hold_until) với AWAITING_PAYMENT. Đo trước khi thêm chỉ mục khác. Các kiểm tra nhiều bảng không được coi là đã có chỉ vì khai báo FK hoặc CHECK từng dòng.

## 6. Hai ca đối chiếu tài chính

### 6.1. K1 mua hai hãng, trả toàn bộ B

Hai hãng thu phí chuẩn 8%, voucher sàn 100.000 đồng, phí giao khách trả bằng 0. Mỗi hãng một SKU, mỗi SKU một đơn vị. Tạo 1 Order, 1 OrderAddress, 2 BrandOrder, 2 OrderLine, 2 OrderUnit. Không tạo Cancellation cho trả hàng sau giao.

| Dòng | Tiền hàng | Voucher | Khách trả | Phí sàn | Hãng nhận |
|---|---:|---:|---:|---:|---:|
| A | 1.200.000 | 60.000 | 1.140.000 | 96.000 | 1.104.000 |
| B | 800.000 | 40.000 | 760.000 | 64.000 | 736.000 |
| Tổng | 2.000.000 | 100.000 | 1.900.000 | 160.000 | 1.840.000 |

Khi trả B, hoàn khách 760.000, đảo 64.000 phí và 736.000 phải trả B. A giữ nguyên. Order.total_due vẫn là 1.900.000 lúc chốt; báo cáo sau hoàn cho biết khách còn trả 1.140.000 tiền hàng. Không sửa tổng gốc thành số sau hoàn.

### 6.2. Ba áo cùng SKU, trả lẻ

Giá 100.000 đồng mỗi áo, voucher dòng 10.000, phí 8% trên 300.000, không phí giao. Một dòng, ba đơn vị.

| Đơn vị | Voucher | Khách trả | Phí | Hãng nhận |
|---|---:|---:|---:|---:|
| 1 | 3.334 | 96.666 | 8.000 | 92.000 |
| 2 | 3.333 | 96.667 | 8.000 | 92.000 |
| 3 | 3.333 | 96.667 | 8.000 | 92.000 |
| Tổng | 10.000 | 290.000 | 24.000 | 276.000 |

Hoàn lần lượt từng áo phải khớp 290.000. Nếu chỉ áo số 2 đã giao, xử lý đúng 96.667 đồng của áo đó. Không chia lại voucher lên hai áo còn lại. Việc hoàn phí vận chuyển cần chính sách riêng, không tự cộng toàn bộ phí giao vào mỗi lần hoàn.

## 7. Ca nghiệm thu dự kiến

| Mã | Tình huống | Kết quả cần đạt |
|---|---|---|
| OR01 | Giỏ tạm có 2 áo, giỏ tài khoản có 3 cùng SKU | Đề xuất giữ 3, thông báo và cho sửa; không giữ tồn |
| OR02 | Hai tab sửa cùng phiên bản giỏ | Không ghi đè âm thầm, báo phiên bản cũ |
| OR03 | Cùng request_key gửi hai lần sau mất phản hồi | Một đơn, một bộ khoản giữ, trả lại mã cũ |
| OR04 | Hai khóa khác nhau cùng chốt một giỏ | Tối đa một đơn |
| OR05 | Thiếu tồn B sau khi đã thử giữ A | Không còn đơn hay khoản giữ dở dang |
| OR06 | Địa chỉ hoặc giá đổi trước lúc chốt | Yêu cầu xác nhận lại; không tự thu |
| OR07 | Xóa địa chỉ sau khi chốt | Địa chỉ đơn cũ không đổi |
| OR08 | Hãng A truy cập đơn tổng hoặc đoán mã phần B | Không trả dữ liệu ngoài quyền |
| OR09 | Cùng hãng, áo và giày theo hai hợp đồng hợp lệ | Một đơn con, hai dòng đúng bản ký, tối đa một suất giảm phí |
| OR10 | Chia một dòng ba áo vào hai kiện | Không giao lặp một đơn vị, không vượt số đã thu |
| OR11 | Hủy và bàn giao cùng lúc | Không vừa duyệt hủy vừa bàn giao cùng chiếc |
| OR12 | Đơn đã thu, yêu cầu hủy được duyệt nhưng hoàn đang lỗi | Hiển thị đã hủy và đang xử lý hoàn; không tự cộng tồn hai lần |
| OR13 | Trả toàn bộ B ở ca 6.1 | Hoàn 760.000, A không thay đổi |
| OR14 | Trả ba lần ở ca 6.2 | Tổng hoàn đúng 290.000, không trùng đơn vị |

Chưa chạy các ca trên trong hệ thống. Trước khi lập trình cần chốt giới hạn số lượng bán lẻ, thời hạn giữ, chính sách gộp giỏ, hủy và trách nhiệm phí vận chuyển. Bước 04.12.07 sẽ thiết kế PaymentAttempt, Refund và liên kết khoản hoàn tới đúng OrderUnit.
