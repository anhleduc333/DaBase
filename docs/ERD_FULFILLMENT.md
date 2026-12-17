# DaBase | 04.12.08 – ERD vận chuyển, giao hàng, trả hàng và tranh chấp

**Trạng thái:** Đề xuất cho MVP, gồm 9 bảng thuộc app fulfillment. Vận chuyển được mô phỏng nội bộ; chưa tạo bảng, chạy migration hoặc thử nghiệm trên PostgreSQL. Chính sách phí và hạn trả bên dưới là giả định thiết kế cho đồ án, không phải cam kết thương mại.

Đọc cùng [Đơn hàng](ERD_CART_ORDERS.md), [Thanh toán](ERD_PAYMENTS.md), [Tồn kho](ERD_INVENTORY.md), [Danh mục](ERD_CATALOG.md), [Mô hình kinh doanh](BUSINESS_MODEL.md), [Yêu cầu chức năng](FUNCTIONAL_REQUIREMENTS.md) và [Phân quyền](PERMISSION_MATRIX.md). Trọng tâm: FR-C01–C10, AT06–AT08.

## 1. Đơn vị quản lý

Một khách mua ba áo cùng mã SKU của hãng A và một túi của hãng B. Hãng A gửi hai kiện vào hai ngày khác nhau; hãng B chưa gửi. Khách được trả một áo đã nhận mà không phải đợi chiếc túi. Hệ thống phải biết chiếc áo thuộc kiện nào, ngày giao, phần voucher đã chia, kết quả kiểm hàng và khoản hoàn tương ứng.

| Câu hỏi | Nguồn trả lời | Không dùng thay thế |
|---|---|---|
| Khách đã trả phí giao bao nhiêu? | ShippingCharge theo báo giá gốc của BrandOrder | Số kiện thực tế |
| Hãng đã gửi những chiếc nào? | ShipmentUnit đang hiệu lực trong Shipment | Số lượng đặt ban đầu |
| Khách nhận hàng lúc nào? | Sự kiện DELIVERED hợp lệ của kiện đi | Lúc thanh toán hoặc bàn giao |
| Chiếc nào còn được yêu cầu trả? | OrderUnit, kiện đi, hạn trả và ReturnUnit | Tổng số chiếc cùng SKU trên cả đơn |
| Hàng về có bán lại được không? | ReturnInspection và StockMovement | Trạng thái hoàn tiền |
| Khách đã nhận tiền chưa? | Refund và kết quả của Payments | Hãng đồng ý nhận lại hàng |
| Có thể chuyển tiền cho hãng chưa? | Điều kiện từng chiếc, hồ sơ mở và điều chỉnh bên Finance | Toàn đơn đã được giao |

Giới hạn MVP: một kiện thuộc một BrandOrder, một chiều vận chuyển và một mã theo dõi. Không gộp hàng của hai hãng. Một kiện giao trọn hoặc chưa giao; nếu thiếu hàng sau khi báo giao, mở hồ sơ theo chiếc. Không xây hệ thống định tuyến, tích hợp hãng vận chuyển, đổi ngang size hay tự động bồi thường. Đổi size thông thường là trả rồi đặt mới nếu đủ điều kiện.

## 2. Sơ đồ quan hệ

### 2.1. Phí gốc và kiện thực tế

```mermaid
erDiagram
    BRAND_ORDER ||--o{ SHIPPING_CHARGE : "phí đã chốt"
    SHIPPING_CHARGE ||--|{ ORDER_UNIT : "phần hàng được báo giá"
    BRAND_ORDER ||--o{ SHIPMENT : "kiện thực tế"
    SHIPMENT ||--o{ SHIPMENT_UNIT : "đóng gói"
    ORDER_UNIT ||--o{ SHIPMENT_UNIT : "lịch sử di chuyển"
    SHIPMENT ||--o{ SHIPMENT_EVENT : "theo dõi"
```

Mỗi OrderUnit thuộc đúng một phần báo giá gốc, kể cả giao miễn phí. Đề xuất thêm FK shipping_charge_id trên OrderUnit, không tạo bản sao OrderUnit. Tạo ShippingCharge sau BrandOrder và trước OrderUnit trong giao dịch chốt. Một kiện thực tế có thể chứa hàng thuộc nhiều phần báo giá cùng hãng, không làm thay đổi khoản khách trả.

### 2.2. Trả hàng, kiểm tra và hoàn tiền

```mermaid
erDiagram
    BRAND_ORDER ||--o{ RETURN_REQUEST : "hồ sơ"
    RETURN_REQUEST ||--|{ RETURN_UNIT : "xét từng chiếc"
    ORDER_UNIT ||--o{ RETURN_UNIT : "lịch sử yêu cầu"
    RETURN_UNIT ||--o{ SHIPMENT_UNIT : "vận chuyển về"
    RETURN_UNIT ||--o| RETURN_INSPECTION : "kiểm nhận"
    RETURN_UNIT o|--o| REFUND_ALLOCATION : "căn cứ hoàn hàng"
    SHIPPING_CHARGE o|--o| REFUND_ALLOCATION : "căn cứ hoàn phí"
```

Hai quan hệ đến RefundAllocation là các phương án loại trừ, không phải một dòng vừa hoàn hàng vừa hoàn phí. Hủy trước bàn giao vẫn dùng Cancellation của app orders. Một chiếc có thể có nhiều yêu cầu từng bị từ chối nhưng chỉ một quyền hoàn có hiệu lực.

### 2.3. Khiếu nại và bằng chứng

```mermaid
erDiagram
    ORDER_UNIT ||--o{ DISPUTE : "phạm vi"
    RETURN_UNIT o|--o{ DISPUTE : "trả hàng liên quan"
    SHIPMENT o|--o{ DISPUTE : "kiện liên quan"
    DISPUTE ||--|{ DISPUTE_ENTRY : "diễn biến"
    USER o|--o{ DISPUTE_ENTRY : "người ghi"
```

Đề xuất MVP: một hồ sơ tranh chấp cho một chiếc. Một thao tác khiếu nại nhiều chiếc tạo nhóm cùng group_ref. Suy ra đơn, hãng và SKU qua OrderUnit → OrderLine → BrandOrder; không để khách tự nhập hãng. Khiếu nại chung không có đơn hàng nằm ngoài thiết kế này.

## 3. Từ điển dữ liệu

Mỗi bảng có id bigint PK, created_at timestamptz. Bảng thay đổi trạng thái có updated_at. Trường NULL được ghi rõ. Dùng UUID duy nhất cho mã công khai, bigint cho VND nguyên, timestamptz cho thời điểm. FK nghiệp vụ bảo vệ lịch sử, không xóa dây chuyền. Mã bên ngoài không thay thế kiểm tra quyền. Tên bảng là đề xuất, chưa phải schema đã triển khai.

### 3.1. ShippingCharge – fulfillment_shippingcharge

Một dòng cho mỗi phần phí giao trong báo giá mà khách chấp nhận. Không tạo thêm dòng khi hãng đóng lại kiện.

| Trường | Kiểu | Ràng buộc và ý nghĩa |
|---|---|---|
| shipping_ref | uuid | UNIQUE; mã gốc để Payments hoàn phí |
| brand_order_id | bigint FK BrandOrder | Cùng đơn con với mọi chiếc thuộc phần phí |
| quote_part_key | varchar(80) | UNIQUE cùng brand_order_id; mã kiện dự kiến trong shipping_quote |
| amount | bigint | Không âm; số khách chịu sau hỗ trợ, có thể bằng 0 |
| currency | varchar(3) | VND, khớp Order |
| policy_ref | varchar(80) | Phiên bản quy tắc phí đã chốt |
| refund_decision | varchar(16) | UNASSESSED, REVIEW, APPROVED, DECLINED, NO_CHARGE |
| reason_code | varchar(48) NULL | Căn cứ duyệt hoặc bác; bắt buộc khi có kết luận |
| decided_by_id, decided_at | bigint FK User NULL, timestamptz NULL | Người có quyền và thời điểm quyết định; tự động phải có mã quy tắc |

Tổng amount theo BrandOrder phải khớp shipping_amount và bản chụp shipping_quote. Bản chụp là căn cứ đối chiếu, không phải nguồn thu thứ hai. Duyệt hoàn không sửa amount. Với phí bằng 0, ghi NO_CHARGE, không gọi lệnh hoàn phí. Một khoản phí dương chỉ hoàn toàn bộ một lần trong MVP. Khi cần chia phí phức tạp, chuyển sàn xem xét, không tự chia theo số áo.

### 3.2. Shipment – fulfillment_shipment

Một kiện vận chuyển thực tế. OUTBOUND là chiều đến khách, CUSTOMER_RETURN là chiều khách gửi lại. Kiện đi giao thất bại quay về tiếp tục dùng chính Shipment đi để giữ mã theo dõi và lịch sử.

| Trường | Kiểu | Ràng buộc và ý nghĩa |
|---|---|---|
| shipment_ref | uuid | UNIQUE; mã nội bộ ổn định |
| brand_order_id | bigint FK BrandOrder | Không giao chéo hãng |
| direction | varchar(20) | OUTBOUND hoặc CUSTOMER_RETURN |
| return_request_id | bigint FK ReturnRequest NULL | Chỉ bắt buộc với CUSTOMER_RETURN, cùng hãng và loại khách trả |
| carrier_code, tracking_code | varchar(32), varchar(96) NULL | MOCK trong MVP; duy nhất theo cặp khi có mã, bắt buộc lúc bàn giao |
| status | varchar(24) | Theo mục 4; cập nhật cùng sự kiện |
| handed_over_at | timestamptz NULL | Mốc bàn giao đầu tiên, không đổi khi giao lại |
| delivered_at | timestamptz NULL | Chỉ dùng khi khách nhận thành công kiện đi |
| received_back_at | timestamptz NULL | Hãng hoặc sàn nhận kiện về; chưa kết luận đủ hàng |
| policy_ref, return_window_hours | varchar(80) NULL, integer NULL | Bản chính sách và thời lượng chốt cho kiện đi; phải có trước bàn giao |
| return_deadline_at | timestamptz NULL | Chỉ chốt khi thực sự giao cho khách |
| forward_cost, reverse_cost | bigint NULL mỗi trường | Chi phí mô phỏng thực tế của chiều đi và về; NULL là chưa biết, 0 là không tốn phí |
| cost_bearer | varchar(16) | BRAND, PLATFORM, CUSTOMER hoặc REVIEW cho chiều về; không phải quyền tự thu tiền |

Kiện CUSTOMER_RETURN chỉ ghi reverse_cost. Kiện đi quay về sau giao thất bại có thể có cả hai chi phí. Không ghi cùng một chi phí chiều về ở hai kiện. Trong MVP, chi phí giao lại được cộng vào số thực tế có căn cứ theo sự kiện, không tự cộng vào tiền khách. Địa chỉ chiều đi đọc từ OrderAddress đã chốt, không sao chép vào sự kiện.

### 3.3. ShipmentUnit – fulfillment_shipmentunit

Lịch sử gắn một chiếc vào kiện. Không dùng quantity vì OrderUnit đã đại diện cho một chiếc.

| Trường | Kiểu | Ràng buộc và ý nghĩa |
|---|---|---|
| shipment_id | bigint FK Shipment | Kiện chứa chiếc |
| unit_id | bigint FK OrderUnit | UNIQUE(shipment_id, unit_id) |
| direction | varchar(20) | Phải khớp Shipment; lưu tại đây để đặt khóa duy nhất có điều kiện |
| return_unit_id | bigint FK ReturnUnit NULL | Chỉ CUSTOMER_RETURN; phải đúng chiếc đã được phép gửi lại |
| removed_at | timestamptz NULL | Chỉ được gỡ trước khi bàn giao |
| removal_reason | varchar(32) NULL | REPACK, CANCELLED hoặc VOID; đi cùng removed_at |

UNIQUE(unit_id, direction) khi removed_at IS NULL. Hàng đã giao vẫn giữ liên kết chiều đi, có thể đồng thời có một liên kết chiều về. Một chiếc chuyển sang kiện khác phải gỡ liên kết cũ trước, cùng giao dịch. Nếu gỡ hết hàng thì đánh dấu kiện VOID. Không sửa thành phần sau bàn giao. Giao lại cùng kiện sử dụng sự kiện mới, không tạo lại các dòng hàng.

### 3.4. ShipmentEvent – fulfillment_shipmentevent

Nhật ký chỉ thêm, bao gồm lần giao thất bại, yêu cầu giao lại, nhận kiện về và sự kiện cần xem xét.

| Trường | Kiểu | Ràng buộc và ý nghĩa |
|---|---|---|
| shipment_id | bigint FK Shipment | UNIQUE cùng sequence_no |
| source, event_ref | varchar(20), uuid | UNIQUE(source, event_ref), giữ nguyên khi gửi lại |
| sequence_no | integer | Số thứ tự tiếp nhận dương do backend cấp dưới khóa |
| event_type | varchar(40) | PACKED, HANDED_OVER, IN_TRANSIT, DELIVERY_FAILED, RETRY, DELIVERED, RETURNING, RECEIVED_BACK, LOST, VOID hoặc REVIEW |
| result | varchar(16) | APPLIED, IGNORED hoặc REVIEW |
| from_status, to_status | varchar(24) NULL, varchar(24) | Trạng thái trước và sau; nếu không áp dụng thì giữ nguyên |
| occurred_at | timestamptz | Thời điểm sự kiện thực tế; created_at là lúc hệ thống nhận |
| actor_id | bigint FK User NULL | Người thực hiện; NULL với sự kiện hệ thống |
| reason_code, payload_digest | varchar(48) NULL, char(64) | Lý do lỗi và dấu kiểm chứng nội dung |

Cùng khóa và nội dung: trả kết quả đã ghi. Cùng khóa khác nội dung: không ghi đè; ghi ngoại lệ bằng mã mới tham chiếu mã gốc trong nhật ký Core. Sự kiện đến trễ không được lùi DELIVERED thành IN_TRANSIT. Không tự sửa mốc giao để kéo dài hoặc rút ngắn hạn trả. Ghi sai cần hồ sơ sửa có căn cứ và lịch sử.

### 3.5. ReturnRequest – fulfillment_returnrequest

Hồ sơ theo một hãng. Tách hai nguồn: khách trả sau khi nhận và kiện không giao được chuyển về.

| Trường | Kiểu | Ràng buộc và ý nghĩa |
|---|---|---|
| return_ref | uuid | UNIQUE, mã theo dõi hồ sơ |
| brand_order_id | bigint FK BrandOrder | Không trộn nhiều hãng |
| kind | varchar(24) | CUSTOMER_RETURN hoặc FAILED_DELIVERY |
| requested_by_id | bigint FK User NULL | Chủ đơn hoặc người xử lý được phép; hệ thống có thể tạo luồng hoàn về |
| source_shipment_id | bigint FK Shipment NULL | Bắt buộc và UNIQUE với FAILED_DELIVERY; là kiện đi gốc |
| request_key, request_digest | uuid, char(64) | UNIQUE(brand_order_id, request_key); kiểm tra nội dung khi gửi lại |
| submitted_at | timestamptz | Thời điểm máy chủ nhận yêu cầu hợp lệ |
| owner_scope | varchar(12) | BRAND hoặc PLATFORM; sàn tiếp nhận khi hãng mất quyền |
| closed_at | timestamptz NULL | Chỉ đóng khi không còn chiếc đang xét, hàng chưa xử lý hoặc khoản hoàn chưa kết thúc |

Trạng thái hiển thị của hồ sơ tính từ từng ReturnUnit và Refund. Không đặt một cờ duyệt chung khi hãng chỉ nhận được một trong hai áo. Mỗi yêu cầu của khách có thể gồm các chiếc từ nhiều kiện đã giao của cùng hãng; kiểm tra hạn riêng. Với đề nghị có cả chiếc không hợp lệ, trả lỗi theo chiếc và yêu cầu xác nhận lại tập hợp hợp lệ, không âm thầm thay đổi số lượng.

### 3.6. ReturnUnit – fulfillment_returnunit

Theo dõi quyết định trên mỗi chiếc. Cho phép gửi lại hàng không đồng nghĩa chấp thuận hoàn tiền.

| Trường | Kiểu | Ràng buộc và ý nghĩa |
|---|---|---|
| return_unit_ref | uuid | UNIQUE; mã tham chiếu ổn định cho khoản hoàn |
| request_id | bigint FK ReturnRequest | UNIQUE(request_id, unit_id) |
| unit_id | bigint FK OrderUnit | Cùng đơn con với yêu cầu |
| outbound_item_id | bigint FK ShipmentUnit | Đúng chiếc, chiều đi, chưa bị gỡ |
| reason_code | varchar(40) | SIZE, CHANGE_OF_MIND, DEFECT, WRONG_ITEM, MISSING, FAILED_DELIVERY hoặc OTHER |
| authorization | varchar(16) | REQUESTED, AUTHORIZED, DECLINED, WITHDRAWN hoặc NOT_REQUIRED |
| receipt_status | varchar(20) | AWAITING, IN_TRANSIT, RECEIVED, MISSING hoặc NOT_REQUIRED |
| decision | varchar(16) | PENDING, APPROVED, REJECTED, WITHDRAWN |
| decision_ref | uuid NULL | Mã nhóm duyệt do backend cấp; một đợt có thể gồm nhiều chiếc |
| decision_reason | varchar(48) NULL | Bắt buộc khi quyết định, đặc biệt nếu không cần thu hồi hàng |
| decided_by_id, decided_at | bigint FK User NULL, timestamptz NULL | Tác nhân và mốc quyết định |
| next_action_at | timestamptz NULL | Hạn theo dõi hàng thiếu, chờ gửi hoặc chờ phản hồi |

UNIQUE(unit_id) khi decision thuộc PENDING hoặc APPROVED. Từ chối nhận yêu cầu phải đồng thời kết thúc quyết định, không để khóa treo. Chỉ cho rút trước khi gửi hàng. Khi một hồ sơ cũ đang bị khiếu nại, khóa việc gửi yêu cầu mới cho cùng chiếc. Nếu sàn sửa kết luận bị bác, ghi quyết định trước và sau trong DisputeEntry, khóa chiếc và kiểm tra không có quyền hoàn khác trước khi duyệt.

FAILED_DELIVERY không yêu cầu khách đã nhận hàng hoặc tự tạo yêu cầu. Dùng authorization = NOT_REQUIRED, vẫn phải xử lý kết quả thực nhận. Trường hợp thất lạc được sàn chấp thuận hoàn mà không thu hồi thì receipt_status = NOT_REQUIRED, bắt buộc có căn cứ; không tạo biên bản kiểm hàng giả.

### 3.7. ReturnInspection – fulfillment_returninspection

Biên bản kiểm hàng thực nhận theo chiếc, không theo tổng số trên nhãn kiện.

| Trường | Kiểu | Ràng buộc và ý nghĩa |
|---|---|---|
| inspection_ref | uuid | UNIQUE, mã chứng từ cho kho |
| return_unit_id | bigint FK ReturnUnit | UNIQUE; tối đa một kết quả kiểm cuối cho từng chiếc |
| received_shipment_id | bigint FK Shipment | Kiện thực nhận, đúng chiều về hoặc kiện đi quay về |
| inspected_by_id, inspected_at | bigint FK User, timestamptz | Người kiểm có quyền và thời điểm kiểm |
| result | varchar(24) | SELLABLE, DAMAGED, WRONG_ITEM hoặc INCONCLUSIVE |
| disposition | varchar(24) | QUARANTINE, RESTOCKED, NON_SELLABLE hoặc SEND_BACK |
| evidence_ref | varchar(160) NULL | Mã bằng chứng riêng tư; bắt buộc với sai hàng, hỏng hoặc chưa kết luận |
| stock_movement_id | bigint FK StockMovement NULL | UNIQUE; chỉ có khi RESTOCKED |

Kiện báo về không có nghĩa đã nhận đủ từng chiếc. Không tìm thấy món thì ghi MISSING trên ReturnUnit, không tạo kiểm tra SELLABLE. Hàng chưa rõ để QUARANTINE. Hàng trả đúng nhưng không được duyệt hoàn phải được xử lý quyền sở hữu trước khi bán lại. Chỉ nhập kho khi hàng thực nhận, đúng SKU, kiểm tra đạt và đã có căn cứ nhận lại hàng. Nếu cần sửa kết quả, lưu lịch sử trước/sau và người duyệt; không ghi thêm lần nhập kho cho cùng chiếc.

### 3.8. Dispute – fulfillment_dispute

Hồ sơ khiếu nại và phạm vi tạm giữ đối soát.

| Trường | Kiểu | Ràng buộc và ý nghĩa |
|---|---|---|
| dispute_ref, group_ref | uuid, uuid | Mã hồ sơ UNIQUE; UNIQUE(group_ref, unit_id) cho nhóm yêu cầu |
| unit_id | bigint FK OrderUnit | Đơn vị bị ảnh hưởng |
| shipment_id, return_unit_id | bigint FK Shipment NULL, bigint FK ReturnUnit NULL | Nếu có phải cùng chiếc |
| opened_by_id, assigned_to_id | bigint FK User, bigint FK User NULL | Người mở và người xử lý của sàn |
| category | varchar(32) | NOT_RECEIVED, DAMAGED, WRONG_ITEM, AUTHENTICITY, RETURN_DENIED hoặc OTHER |
| status | varchar(24) | OPEN, WAITING_CUSTOMER, WAITING_BRAND, UNDER_REVIEW, RESOLVED, CLOSED |
| block_scope | varchar(12) | NONE, SKU, PRODUCT hoặc BRAND; đề xuất phạm vi xử lý bán hàng |
| resolution | varchar(32) NULL | REFUND, RETURN_REQUIRED, REJECTED hoặc NO_MONEY_ACTION |
| next_action_at, resolved_at, closed_at | timestamptz NULL | Theo dõi thời hạn, quyết định và hoàn tất thi hành |

Một tranh chấp chưa đóng trên mỗi chiếc trong MVP. Tình tiết bổ sung ghi vào hồ sơ đang mở. Khi RESOLVED nhưng nghĩa vụ chưa thi hành, vẫn giữ phần đối soát liên quan. Nếu khiếu nại sau kỳ đã trả tiền, lập điều chỉnh mới, không thay đổi kỳ cũ.

block_scope không tự tắt sản phẩm. Sàn có quyền phải ra quyết định riêng, ghi dấu vết và cập nhật khóa bán của Catalog hoặc trạng thái hạn chế bên Brands. Trước khi gỡ khóa phải kiểm tra mọi hồ sơ còn hiệu lực và căn cứ độc lập. Không ghi đè block_ref cũ bằng mã khiếu nại mới. Nếu nhiều căn cứ cùng lúc, dùng mã hồ sơ chặn chung và các sự kiện liên kết của Core.

### 3.9. DisputeEntry – fulfillment_disputeentry

Diễn biến, phản hồi và bằng chứng. Mỗi bản ghi chỉ thêm mới. Một thao tác có nhiều tệp thì mỗi tệp có mã bằng chứng riêng.

| Trường | Kiểu | Ràng buộc và ý nghĩa |
|---|---|---|
| dispute_id | bigint FK Dispute | Cùng hồ sơ |
| entry_ref | uuid | UNIQUE; mã thao tác chống lặp |
| actor_id | bigint FK User NULL | NULL chỉ với tác vụ hệ thống |
| entry_type | varchar(32) | OPENED, MESSAGE, EVIDENCE, ASSIGNED, BLOCK, UNBLOCK, DECISION, EXECUTED hoặc CLOSED |
| visibility | varchar(20) | PARTIES, CUSTOMER_PLATFORM, BRAND_PLATFORM hoặc PLATFORM_ONLY |
| body | text | Nội dung đã kiểm tra, không chứa khóa truy cập hoặc thông tin thanh toán |
| evidence_ref, evidence_digest | varchar(160) NULL, char(64) NULL | Mã tệp và dấu kiểm chứng, cùng có hoặc cùng NULL |
| action_ref | uuid NULL | Mã quyết định, tác vụ hay giao dịch liên quan |

Tạo hồ sơ và bản ghi OPENED trong cùng giao dịch. Không đặt ảnh khiếu nại trong thư mục sản phẩm công khai. MVP có thể dùng bằng chứng mô phỏng; nếu lưu tệp thật, kiểm tra quyền ở mỗi lần tải, loại tệp, dung lượng và phạm vi công khai. Không đưa ảnh, số điện thoại hay địa chỉ vào dữ liệu gợi ý AI.

## 4. Vòng đời kiện và thời hạn trả

```mermaid
stateDiagram-v2
    [*] --> PACKED
    PACKED --> VOID : Gỡ hết hàng
    PACKED --> HANDED_OVER : Bàn giao
    HANDED_OVER --> IN_TRANSIT : Đang giao
    IN_TRANSIT --> DELIVERED : Khách nhận
    IN_TRANSIT --> DELIVERY_FAILED : Giao không thành
    DELIVERY_FAILED --> IN_TRANSIT : Giao lại
    DELIVERY_FAILED --> RETURNING : Chuyển về
    RETURNING --> RECEIVED_BACK : Nhận kiện về
    IN_TRANSIT --> LOST : Xác minh mất
    RETURNING --> LOST : Xác minh mất
```

Sơ đồ trên dành cho OUTBOUND. Kiện CUSTOMER_RETURN đi từ PACKED qua HANDED_OVER, IN_TRANSIT đến RECEIVED_BACK; không dùng DELIVERED và không mở thêm hạn trả. Nếu chiều về gặp sự cố thì ghi DELIVERY_FAILED để giao lại hoặc chuyển sàn xử lý; LOST cần bằng chứng, không suy ra chỉ từ quá hạn.

1. **Đóng gói:** kiểm tra Order.CONFIRMED, khoản thu đã chấp nhận, hãng được xử lý đơn và từng chiếc READY. Gắn ShipmentUnit và chuyển chiếc sang PACKED cùng giao dịch. Không trừ tồn lần nữa vì đã ghi SALE khi thu hợp lệ.
2. **Bàn giao:** khóa tập chiếc, không nhận CANCEL_PENDING hoặc CANCELLED. Ghi mã theo dõi, thời điểm và sự kiện, chuyển OrderUnit sang HANDED_OVER. Nếu một món đang chờ hủy, xử lý hoặc tách món đó trước khi giao phần còn lại.
3. **Giao xong:** chỉ sự kiện DELIVERED hợp lệ mới đặt delivered_at và return_deadline_at. Không dùng created_at của Order. OrderUnit vẫn là HANDED_OVER theo quy ước 04.12.06.
4. **Giao thất bại:** cho phép ghi lý do và giao lại cùng mã kiện. Khi quyết định quay về, tạo một ReturnRequest FAILED_DELIVERY và các ReturnUnit tương ứng đúng một lần. Không dùng Cancellation sau bàn giao.
5. **Thất lạc:** sàn xác minh; nếu duyệt hoàn không cần nhận hàng, tạo căn cứ theo từng chiếc và ghi trách nhiệm chi phí riêng. Không nhập kho. Nếu kiện bất ngờ về sau, kiểm nhận trên hồ sơ cũ, không tạo nghĩa vụ hoàn lần hai.

**Hạn trả đề xuất để thử:** 168 giờ tính từ lúc giao từng kiện. Đây là giá trị cấu hình minh họa, không phải hạn cố định cho mọi danh mục. Lưu phiên bản và thời lượng trên kiện trước khi giao. Khi chốt chính sách, chỉ gộp các chiếc có cùng điều kiện trả vào một kiện trong MVP.

Điều kiện thông thường: delivered_at ≤ submitted_at < return_deadline_at. Đúng thời điểm hết hạn chuyển sàn xét ngoại lệ. Đơn đã gửi đúng hạn không bị bác chỉ vì hãng xem sau hạn. Không tính lại hạn của đơn cũ khi thay cấu hình. Mọi yêu cầu gửi lại cùng khóa phải đọc kết quả cũ trước khi xét hạn hiện tại.

## 5. Trả hàng và xử lý tranh chấp

### 5.1. Khách trả một phần

1. Khách chọn đơn con, dòng, kiện đã nhận, số lượng và lý do. Backend kiểm tra quyền sở hữu. Chỉ xét chiếc đã giao trong phần được chọn; loại chiếc có yêu cầu còn hiệu lực hoặc quyền hoàn đã sử dụng.
2. Nếu các chiếc tương đương trong cùng phần giao, chọn theo unit_no tăng dần. Không thay một chiếc thuộc kiện khác chỉ để đủ số lượng. Lưu danh sách định danh ngay khi tiếp nhận.
3. Hãng hoặc sàn xem xét cho gửi lại. Khi chấp thuận gửi, tạo kiện CUSTOMER_RETURN. Khi nhận, đối chiếu từng chiếc, ghi thiếu hoặc kiểm hàng; không suy diễn từ trạng thái kiện.
4. Xét riêng hai câu hỏi: khách có được hoàn không và hàng có bán lại được không. Ví dụ, áo bị lỗi đường may có thể đủ căn cứ hoàn nhưng không thể bán lại.
5. Khi duyệt, ghi decision_ref và nghĩa vụ Refund cùng phân bổ trong một giao dịch. Không gọi lệnh hoàn trong lúc giữ khóa. Payments thực hiện theo 04.12.07. Nếu đã có phân bổ, chỉ truy vấn hoặc xử lý phần còn thiếu.
6. Tách trạng thái trên giao diện: “Đã nhận hàng trả”, “Đã duyệt hoàn”, “Đang hoàn”, “Đã hoàn”. Không hiển thị khách đã nhận tiền khi chỉ có quyết định.

### 5.2. Khi hãng mất quyền hoặc hai bên không thống nhất

- Khách mở hồ sơ với chiếc cụ thể. Xác định hãng và SKU từ đơn gốc. Chặn đối soát chiếc liên quan từ lúc hồ sơ mở. Không tự khóa toàn bộ doanh thu hãng khác.
- Sàn thu nhận phản hồi, xem xét bằng chứng và ghi quyết định. Người của hãng không được tự kết luận tranh chấp của chính mình. Nếu hãng không còn quyền, chuyển owner_scope sang PLATFORM, phân công người xử lý và ghi lịch sử.
- Nếu đã có yêu cầu trả, dùng lại căn cứ hiện có. Nếu chưa có và sàn duyệt hoàn không cần thu hồi, tạo ReturnRequest và ReturnUnit theo quyết định ngoại lệ, không giả lập giao thành công hay kiểm hàng.
- Với khiếu nại chưa nhận mà kiện chưa giao thành công, dùng nguồn FAILED_DELIVERY khi đã xác minh không giao được. Nếu hệ thống báo đã giao nhưng khách phủ nhận, giữ sự kiện gốc và xử lý theo hồ sơ tranh chấp.
- Ghi RESOLVED khi có kết luận và CLOSED khi các việc phải thi hành đã xong. Trường hợp bác yêu cầu sau khi đã nhận hàng, phải ghi cách xử lý hàng còn giữ; không vừa giữ hàng để bán lại vừa bác hoàn mà không có căn cứ.

## 6. Phí giao: ai trả, ai chịu chi phí?

Ba số độc lập: phí giao khách đã trả, chi phí giao thực tế và chi phí nhận hàng về. Không coi chênh lệch là lợi nhuận của sàn khi chưa biết bên tài trợ, hợp đồng và các chi phí khác.

| Tình huống | Phí giao gốc khách đã trả | Chi phí phát sinh đề xuất |
|---|---|---|
| Hãng tách một kiện thành hai | Không thu thêm | Ghi chi phí thực từng kiện, phân trách nhiệm theo hợp đồng |
| Hủy toàn bộ phần báo giá trước bàn giao | Đề xuất hoàn đủ phí phần đó nếu chưa phát sinh dịch vụ | Kiểm tra không còn chiếc nào thuộc phần phí đã gửi |
| Trả một áo vì chọn sai size, các món khác đã giao | Không tự hoàn cả phí ban đầu | Chỉ để khách chịu chiều về nếu đã thông báo và được chấp nhận; MVP không tự trừ vào tiền hoàn |
| Hãng gửi sai hoặc hàng lỗi | Xét hoàn phí gốc theo phạm vi bị ảnh hưởng | Đề xuất hãng chịu phí về khi lỗi được xác minh; sàn xem xét nếu chưa rõ |
| Không giao được vì vận chuyển hoặc mất kiện | Chuyển sàn xét căn cứ, không tự giữ phí | Ghi chi phí và bên chịu riêng; không tự quy lỗi cho khách |
| Phí giao đã được hỗ trợ toàn bộ | Không có tiền phí khách đã trả để hoàn | Chi phí thực vẫn ghi dù khách trả 0 |

Quy tắc thử: một phần phí chỉ có một quyết định hoàn toàn bộ. Nếu một phần phí gốc bao phủ nhiều chiếc khác kết quả, chuyển REVIEW, không hoàn lặp theo từng yêu cầu. Không xử lý khoản khấu trừ mới, thu thêm hay chia phí ngoài chính sách đã chốt. Ghi rõ các tình huống chưa hỗ trợ khi trình diễn.

## 7. Kết nối với các ERD trước và sau

| Module | Điểm nối | Ràng buộc |
|---|---|---|
| Orders | OrderUnit.shipping_charge_id → ShippingCharge.id | Đề xuất thêm FK, kiểm tra cùng BrandOrder; không thay giá đã chốt |
| Orders | Cancellation và ShipmentUnit | Hủy trước bàn giao phải gỡ liên kết; sau bàn giao không dùng hủy trước giao |
| Payments | RefundAllocation.return_unit_ref → ReturnUnit.return_unit_ref | FK đến UUID UNIQUE; giữ tên cột, không thêm một bản sao số tiền |
| Payments | RefundAllocation.shipping_ref → ShippingCharge.shipping_ref | FK đến UUID UNIQUE cho SHIPPING; khác GOODS |
| Payments | Refund.source_ref | Dùng decision_ref của đợt duyệt hàng hoặc shipping_ref cho khoản phí, không dùng mã lần chuyển tiền |
| Inventory | StockMovement.source_ref | Dùng inspection_ref để ghi RETURN_RESTOCK; hủy chưa giao dùng CANCEL_RESTOCK theo chứng từ hủy |
| Catalog và Brands | blocked_at, block_ref hoặc trạng thái hạn chế | Không tự bỏ khóa bán khi đóng một tranh chấp |
| Finance | OrderUnit, hạn trả, hồ sơ mở, RefundAllocation, chi phí kiện | Đối soát từng phần; đảo đúng khoản gốc, không sửa kỳ cũ |
| Core | Nhật ký hành động và việc chờ | Theo dõi mốc xử lý, chuyển quyền, chống lặp và sửa sai có căn cứ |

**Tránh vòng phụ thuộc migration:** tạo bảng orders cơ sở trước, tạo ShippingCharge và các bảng fulfillment sau, bổ sung FK OrderUnit trong migration kế tiếp. Chiều tham chiếu vật lý của khoản hoàn đi từ Payments sang Fulfillment; không thêm FK ngược ReturnUnit → Refund. Khi viết Django, đối chiếu tên cột vật lý và trường UUID đích để tránh phát sinh hai cột cho cùng tham chiếu.

**Điều kiện chuyển sang Finance:** đơn vị đã giao, đã hết hạn trả, chưa bị hủy hay hoàn, không có yêu cầu mở, tranh chấp, sai lệch hoặc điều chỉnh chờ ảnh hưởng tới khoản đó. Chiếc đã trả được xử lý qua điều chỉnh, không ghi tiếp một khoản bán dương. Khi lập kỳ, kiểm tra lại dưới khóa và chống đưa cùng khoản vào hai kỳ. Nếu sự kiện hợp lệ đến sau chuyển tiền, mở điều chỉnh mới.

## 8. Ràng buộc, cạnh tranh và quyền truy cập

| Mã | Nơi kiểm soát | Quy tắc |
|---|---|---|
| FL01 | DB | Mã công khai duy nhất; tiền không âm, thời lượng trả dương khi có |
| FL02 | DB | Duy nhất cặp kiện–chiếc và một liên kết đang hiệu lực mỗi chiều trên một chiếc |
| FL03 | DB | Tối đa một ReturnUnit PENDING hoặc APPROVED trên một chiếc; một kiểm nhận cuối mỗi ReturnUnit |
| FL04 | DB | UNIQUE(source, event_ref), UNIQUE(shipment_id, sequence_no), UNIQUE theo khóa yêu cầu và nhóm khiếu nại |
| FL05 | DB | Kiểm tra hình dạng FK theo chiều kiện, thời gian gỡ và lý do, kết luận và mốc xử lý |
| FL06 | Dịch vụ | Cùng hãng, đúng chiếc, đúng SKU, đúng chiều, đúng trạng thái và quyền sở hữu |
| FL07 | Dịch vụ | Chặn giao và hủy đồng thời; không thay danh sách hàng sau bàn giao |
| FL08 | Dịch vụ | Chỉ nhập lại khi kiểm tra đạt và có căn cứ; không hoàn trùng qua hủy, trả và khiếu nại |
| FL09 | Dịch vụ | Tổng phí chốt khớp đơn con; không tăng số tiền khách trả khi đổi cách đóng gói |
| FL10 | Dịch vụ | Chặn đối soát đúng phạm vi; hãng mất quyền không ngăn sàn xử lý đơn cũ |

Đường ghi chung khóa Order trước, sau đó đến PaymentAttempt và biên nhận nếu cần, BrandOrder, OrderUnit theo id tăng dần, kiện và hồ sơ liên quan, rồi các bản ghi kho và hoàn theo thứ tự chung. Trường hợp cần biết danh sách chiếc trước khi khóa, đọc danh sách dự kiến, lấy khóa theo thứ tự rồi kiểm tra lại thành phần. Nếu thay đổi, hủy giao dịch và thử lại có giới hạn. Không giữ khóa trong lúc chờ người dùng hoặc gọi bộ mô phỏng. Thống nhất lần cuối ở 04.12.12.

- **Khách:** chỉ xem đơn của mình, nhập lý do, bằng chứng và số lượng. Không tự đặt trạng thái giao, giá hoàn hay kết quả kiểm tra.
- **Hãng:** chỉ thao tác trên đơn con được giao phụ trách. Không xem hãng khác, biên nhận thanh toán tổng hoặc ghi chú riêng của sàn.
- **Sàn:** cần quyền phù hợp để xử lý ngoại lệ, tiếp quản, chặn bán và phân công. Lưu căn cứ, người thực hiện và thời gian.
- **Bộ mô phỏng:** thao tác từ backend hoặc lệnh quản trị thử; không để khách gọi chức năng tự xác nhận giao thành công.

Chỉ mục gợi ý: Shipment(brand_order_id, status), ShipmentEvent(shipment_id, occurred_at), ReturnRequest(owner_scope, closed_at), ReturnUnit(decision, next_action_at), Dispute(status, next_action_at). Đánh giá với dữ liệu thử trước khi tạo thêm chỉ mục trùng khóa duy nhất.

## 9. Ví dụ đối chiếu

### 9.1. K1 – Trả toàn bộ B khi A đã giao

Khách trả chung 1.900.000 đồng, không phí giao. Hãng A giao xong, B đang đi: hiển thị “Đã giao một phần”. Sau khi B giao và khách trả B do hàng lỗi, kiểm nhận DAMAGED, sàn duyệt hoàn.

| Chỉ tiêu | A | B |
|---|---:|---:|
| Tiền hàng khách đã trả | 1.140.000 | 760.000 |
| Khoản hoàn khách | 0 | 760.000 |
| Phí sàn cần đảo | 0 | 64.000 |
| Khoản phải trả hãng cần đảo | 0 | 736.000 |
| Số chiếc nhập lại tồn bán được | 0 | 0 |

Phần B được hoàn nhưng không bán lại hàng lỗi. Phần A không bị đảo. Khoản trợ giá B 40.000 được xử lý ở Finance; không hoàn thêm 40.000 tiền mặt. Tiền khách còn trả là 1.140.000 sau khi khoản hoàn thành công.

### 9.2. K2 – Ba áo, hai kiện và chênh lệch một đồng

Ba chiếc giá 100.000 mỗi chiếc, voucher 10.000. Kiện X chứa chiếc 2, giao lúc 10:00 ngày 01/12. Kiện Y chứa chiếc 1 và 3, giao lúc 10:00 ngày 03/12. Cùng múi giờ và thời lượng thử 168 giờ.

| Chiếc | Kiện | Hạn trả loại trừ | Tiền hàng hoàn nếu đủ điều kiện |
|---|---|---|---:|
| 1 | Y | 10:00 ngày 10/12 | 96.666 |
| 2 | X | 10:00 ngày 08/12 | 96.667 |
| 3 | Y | 10:00 ngày 10/12 | 96.667 |

Lúc 09:00 ngày 02/12, chỉ chiếc 2 đã giao, hoàn đúng 96.667 nếu được duyệt. Lúc 11:00 ngày 08/12, chiếc 2 đã qua hạn thông thường, hai chiếc Y vẫn trong hạn nếu chưa có yêu cầu khác. Ba chiếc cộng lại đúng 290.000. Không lấy ngày giao kiện cuối áp dụng cho tất cả.

### 9.3. K3 – Hãng tách kiện

Khách chấp nhận một phần phí giao 30.000. Hãng tách thành hai kiện chi phí thực tế 22.000 và 18.000. Tổng chi phí 40.000, phần vượt báo giá là 10.000. Khách vẫn chỉ chịu 30.000 theo đơn. Không mặc định sàn lỗ 10.000 vì chưa biết ai tài trợ. Nếu cả hai kiện đủ căn cứ hoàn phí, chỉ hoàn tối đa 30.000 một lần theo shipping_ref gốc, không phải 60.000.

## 10. Ca nghiệm thu dự kiến

| Mã | Tình huống | Kết quả cần kiểm tra |
|---|---|---|
| FLT01 | Hai hãng giao khác thời điểm | Không báo toàn đơn đã giao khi B còn vận chuyển |
| FLT02 | Hai thao tác đóng cùng chiếc vào hai kiện | Chỉ một liên kết hiệu lực chiều đi |
| FLT03 | Hủy và bàn giao đồng thời | Không vừa duyệt hủy vừa bàn giao |
| FLT04 | Gỡ chiếc cuối trước bàn giao | Kiện VOID, không phát sinh giao giả |
| FLT05 | Giao thất bại rồi giao lại thành công | Giữ lịch sử hai lần, chỉ một mốc giao thành công |
| FLT06 | Sự kiện IN_TRANSIT đến sau DELIVERED | Không lùi trạng thái hay thay hạn trả |
| FLT07 | Cùng thông báo hoàn về gửi hai lần | Một hồ sơ FAILED_DELIVERY, không hoàn hoặc nhập kho hai lần |
| FLT08 | K2 yêu cầu trước khi Y được giao | Chỉ chiếc 2 được chọn, đúng 96.667 |
| FLT09 | Yêu cầu đúng lúc hết hạn | Chuyển sàn xét ngoại lệ, không tự duyệt |
| FLT10 | Gửi yêu cầu đúng hạn nhưng hãng xem muộn | Xét theo submitted_at gốc |
| FLT11 | Hai yêu cầu trả cùng một chiếc | Một quyền xử lý, không lập hai nghĩa vụ |
| FLT12 | Kiện trả ghi hai chiếc nhưng nhận một | Kiểm chiếc đã nhận, chiếc thiếu chờ xử lý |
| FLT13 | Hàng hỏng được duyệt hoàn | Hoàn đúng phần, tồn bán được không tăng |
| FLT14 | Hàng đạt, gửi lặp sự kiện nhập | Chỉ một RETURN_RESTOCK |
| FLT15 | Hãng A biết mã kiện của B | Không được đọc hay sửa |
| FLT16 | Hãng đang xử lý bị mất quyền | Sàn tiếp quản, giữ nguyên lịch sử |
| FLT17 | Tranh chấp chỉ liên quan B | Không chặn A nếu A đủ điều kiện độc lập |
| FLT18 | Hoàn ngoại lệ sau kỳ đối soát | Tạo điều chỉnh mới, không sửa kỳ đã chốt |
| FLT19 | K3 tách hai kiện từ một báo giá | Không tăng tiền khách, không hoàn hai lần phí gốc |
| FLT20 | Kiện mất đã hoàn, sau đó tìm thấy | Kiểm hàng theo hồ sơ cũ, không hoàn thêm |
| FLT21 | Hai hồ sơ cùng yêu cầu chặn SKU | Đóng một hồ sơ chưa đủ căn cứ gỡ khóa còn lại |
| FLT22 | Hoàn thành công nhưng điều chỉnh tài chính lỗi | Chỉ chạy lại bước điều chỉnh, không hoàn lại tiền |

Khi triển khai, dùng hai kết nối PostgreSQL riêng cho ca cạnh tranh. Đối chiếu cả sự kiện, dòng kho, khoản hoàn và khoản chi sau commit. Đây là danh sách nghiệm thu, chưa phải kết quả chạy thử.

## 11. Việc cần chốt trước khi lập trình

1. Chọn thời hạn thực tế theo danh mục, quy định điều kiện gửi lại và thời gian theo dõi hàng thiếu. Không coi 168 giờ là chính sách đã phê duyệt.
2. Chốt cách chịu phí giao thất bại, phí nhận lại, phí giao khi hủy một phần và trách nhiệm bồi hoàn hàng thất lạc. Trường hợp chưa có căn cứ giữ REVIEW.
3. Tại 04.12.09, xác định khoản nào là tiền thu hộ, phần phí sàn, trợ giá, chi phí theo kiện và khoản cần thu hồi sau thanh toán cho hãng.
4. Tại 04.12.11, chuẩn hóa bằng chứng riêng tư, nhật ký chặn bán, thời hạn xử lý và tác vụ cần chạy lại.
5. Tại 04.12.12, rà soát FK bổ sung, thứ tự migration, khóa đồng thời, quyền hậu mãi và tên trường giữa Orders, Payments, Catalog, Brands và Fulfillment.

Không thêm bảng thanh toán, kho hay sổ tài chính trùng chức năng. Chín bảng trên là phần tăng thêm của thiết kế, không phải các bảng đã có trong cơ sở dữ liệu.

## 12. Ánh xạ từ quy trình sang trạng thái lưu trữ

WF05–WF06 trong [Quy trình](BUSINESS_WORKFLOWS.md) mô tả các mốc nghiệp vụ. Khi lập API, dùng các giá trị chi tiết dưới đây, không thêm trạng thái đồng nghĩa vào DB.

| Mốc nghiệp vụ | Biểu diễn trong Fulfillment |
|---|---|
| CREATED của kiện đã đóng gói | Shipment.PACKED; không tạo thêm trạng thái CREATED |
| Bàn giao và đang giao | Cập nhật OrderUnit.HANDED_OVER và Shipment.HANDED_OVER cùng giao dịch; sau đó sự kiện vận chuyển đưa Shipment sang IN_TRANSIT |
| RETURNED_TO_SENDER | Shipment.RECEIVED_BACK, chưa kết luận từng chiếc đạt kiểm tra |
| Từ chối cho gửi trả | ReturnUnit.authorization = DECLINED và decision = REJECTED |
| INSPECTED | Có ReturnInspection tương ứng; không tự duyệt tiền |
| INVESTIGATING của khiếu nại | Dispute.UNDER_REVIEW; có thể chờ một bên phản hồi |

Khi nhiều hồ sơ chặn cùng đối tượng, dùng mã nhóm block_ref và kiểm tra mọi căn cứ đang mở. Nếu chưa liệt kê đủ, giữ chặn và chuyển sàn rà soát; MVP không tự gỡ theo hồ sơ cuối cùng.
