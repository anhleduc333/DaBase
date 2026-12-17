# DaBase | 04.12.07 – ERD thanh toán và hoàn tiền

**Trạng thái:** Đề xuất 7 bảng cho app payments, gồm 6 bảng nghiệp vụ và 1 bảng mô phỏng. Chưa tạo migration hay chạy kiểm thử trên PostgreSQL. MVP dùng VND nguyên, không kết nối cổng thanh toán, không nhận tiền thật.

Đọc cùng [Đơn hàng](ERD_CART_ORDERS.md), [Tồn kho](ERD_INVENTORY.md), [Giá và phí](ERD_PRICING.md), [Quy trình](BUSINESS_WORKFLOWS.md), [Phân quyền](PERMISSION_MATRIX.md) và [Yêu cầu chức năng](FUNCTIONAL_REQUIREMENTS.md). Phạm vi chính: FR-B13–B14, FR-C04, FR-C08–C09 và dữ liệu đối chiếu cho FR-C11.

## 1. Các quyết định cho MVP

| Câu hỏi | Quyết định đề xuất | Lý do |
|---|---|---|
| Mua hai hãng thì thu mấy lần? | Thu một lần theo Order.total_due. Không thu riêng theo BrandOrder. | Tránh tình trạng khách chỉ thanh toán thành công một phần giỏ. |
| Có cần bảng Payment tổng nữa không? | Không. Order lưu số phải thu gốc, PaymentAttempt lưu lần thu và tham chiếu kết quả được chấp nhận. | MVP không trả góp, không chia phương thức, không thu bù. |
| Khách bấm lại khi mạng chậm? | Tra cứu lần thu hiện có. Không phát lệnh mới khi chưa có kết luận. | Không nhận phản hồi không đồng nghĩa chưa thu. |
| Đã xác định không thu? | Đóng lần chốt, giải phóng phần giữ. Muốn mua lại thì chốt giỏ mới với giá và tồn hiện hành. | Không phục hồi báo giá hay suất ưu đãi cũ. |
| Hãng duyệt hủy có nghĩa đã hoàn? | Không. Quyết định hợp lệ tạo nghĩa vụ Refund. Chỉ ghi đã hoàn khi có bằng chứng hoàn thành. | Khách và hãng có thể đối chiếu riêng hai thời điểm. |
| Mua ba áo và trả một? | Hoàn đúng tiền khách trả cho OrderUnit đó. Không tính lại giá hay voucher. | Giữ đúng từng đồng dư và không ảnh hưởng hai áo còn lại. |
| Có cần hệ thống xử lý nền riêng? | Dùng dữ liệu bền trong PostgreSQL và lệnh quản trị chạy thủ công để đối chiếu. | Đủ cho bản trình diễn một người, không cần dịch vụ trả phí. |

Phân biệt **số phải thu**, **số thực thu mô phỏng** và **số được chấp nhận cho đơn**. Ví dụ: đơn 500.000 đồng có hai biên nhận thu khác nhau, mỗi biên nhận 500.000. Sàn phải nhìn thấy tổng thu 1.000.000, chỉ xác nhận bán 500.000 và xử lý hoàn khoản thừa 500.000. Ngược lại, gửi hai lần cùng một biên nhận thì chỉ có một lần thu.

## 2. Sơ đồ quan hệ

### 2.1. Thu tiền và xác minh

```mermaid
erDiagram
    CUSTOMER_ORDER ||--o| PAYMENT_ATTEMPT : "khởi tạo"
    PAYMENT_ATTEMPT ||--o{ MOCK_OPERATION : "yêu cầu thu"
    MOCK_OPERATION ||--o{ PAYMENT_EVENT : "phát kết quả"
    PAYMENT_ATTEMPT ||--o{ PAYMENT_REVIEW : "cần xác minh"
    MOCK_OPERATION o|--o{ PAYMENT_REVIEW : "bằng chứng"
```

CUSTOMER_ORDER là Order của app orders. Mỗi Order tối đa một PaymentAttempt trong MVP. Một lệnh thu thông thường chỉ có một kết quả bên mô phỏng. Quan hệ nhiều cho phép lưu cả giao dịch thu thừa trong ca kiểm thử. Đường tham chiếu ngược đến biên nhận được chấp nhận được mô tả ở mục 3.1.

### 2.2. Hoàn theo biên nhận và đơn vị hàng

```mermaid
erDiagram
    MOCK_OPERATION ||--o{ REFUND : "khoản thu gốc"
    PAYMENT_REVIEW o|--o| REFUND : "hoàn ngoại lệ"
    REFUND ||--o{ REFUND_ALLOCATION : "phân bổ"
    ORDER_UNIT o|--o| REFUND_ALLOCATION : "tiền hàng"
    BRAND_ORDER ||--o{ REFUND_ALLOCATION : "phạm vi hãng"
    REFUND ||--o{ REFUND_ATTEMPT : "thực hiện"
    REFUND_ATTEMPT ||--o{ MOCK_OPERATION : "lệnh hoàn"
```

Hai sơ đồ dùng chung MockOperation. Một bản ghi loại CHARGE thuộc một PaymentAttempt; loại REFUND thuộc một RefundAttempt, không đồng thời thuộc cả hai. Khoản hoàn ngoại lệ không gắn giả vào dòng hàng. Chỉ vẽ quan hệ chính; các FK nguồn duyệt và người xử lý nằm trong từ điển.

## 3. Từ điển dữ liệu

Trừ khi ghi NULL, trường bắt buộc. Mỗi bảng có id bigint PK nội bộ và created_at timestamptz. Các bảng có trạng thái thay đổi thêm updated_at. Mã công khai dùng UUID do máy chủ tạo. Các FK lịch sử tiền dùng PROTECT; không xóa dây chuyền khi tài khoản khóa, sản phẩm ngừng bán hoặc hợp đồng hết hạn. Số tiền dùng bigint, không dùng số thực. Thời gian lưu theo mốc tuyệt đối, hiển thị theo múi giờ người xem.

### 3.1. PaymentAttempt – payments_paymentattempt

Một lần thu chung của đơn. Tạo PENDING trong giao dịch chốt đơn hoặc khi khách bắt đầu thanh toán; đề xuất tạo ngay lúc chốt để có trạng thái rõ khi khách thoát trang.

| Trường | Kiểu | Ý nghĩa và ràng buộc |
|---|---|---|
| order_id | bigint FK Order | UNIQUE; tra checkout_ref qua Order |
| payment_ref | uuid | UNIQUE; mã khách dùng để hỏi trạng thái |
| command_ref | uuid | UNIQUE; mã lệnh thu cố định qua mọi lần gửi lại |
| request_digest | char(64) | Dấu kiểm chứng từ đơn, số tiền, tiền tệ, loại lệnh; không chứa thông tin thẻ |
| amount, currency | bigint, varchar(3) | Bằng total_due tại chốt; VND, amount > 0 |
| status | varchar(24) | Theo mục 4 |
| accepted_charge_id | bigint FK MockOperation NULL | UNIQUE nếu có; chỉ CHARGE thành công của chính lần thu này |
| started_at, confirmed_at | timestamptz NULL | Lúc bắt đầu gửi và lúc hệ thống xác nhận bán |
| next_check_at | timestamptz NULL | Lịch tra soát cho lệnh chưa ngã ngũ |
| reason_code | varchar(48) NULL | Mã nguyên nhân đã lọc, không trả thông báo nội bộ cho khách |

Chỉ SUCCEEDED có accepted_charge_id và confirmed_at. Sau khi hoàn toàn phần vẫn giữ SUCCEEDED để bảo toàn lịch sử thu. Tình trạng hoàn là kết quả tính riêng. Với vòng FK, tạo PaymentAttempt trước, thêm FK nullable đến MockOperation sau khi có bảng đích. Không dùng accepted_charge_id để lưu một khoản thu sai cần trả lại.

**Biên số tiền bằng 0:** đề xuất chặn chốt đơn total_due = 0 ở MVP thay vì giả lập thu 0 đồng. Một đơn vị riêng lẻ vẫn có thể bằng 0 sau phân bổ; xem mục 5. Cần đối chiếu quy tắc này với Pricing trước khi viết migration.

### 3.2. MockOperation – payments_mockoperation

Sổ giao dịch của bộ mô phỏng, tách khỏi kết luận của DaBase. Mục đích là tái hiện việc đã thu hoặc đã hoàn nhưng người gọi chưa nhận kết quả. Cùng một PostgreSQL nhưng bộ mô phỏng ghi bằng giao dịch riêng đã commit trước khi phát thông báo.

| Trường | Kiểu | Ý nghĩa và ràng buộc |
|---|---|---|
| operation_ref | uuid | UNIQUE; mã giao dịch bên mô phỏng |
| kind | varchar(8) | CHARGE hoặc REFUND |
| payment_attempt_id | bigint FK PaymentAttempt NULL | Chỉ dùng cho CHARGE |
| refund_attempt_id | bigint FK RefundAttempt NULL | Chỉ dùng cho REFUND |
| command_ref | uuid | UNIQUE; khóa thực thi bên mô phỏng |
| original_charge_id | bigint FK self NULL | Chỉ REFUND, chỉ đến CHARGE đã thu thành công |
| amount, currency | bigint, varchar(3) | Số thực tế của lệnh, dương, VND |
| result | varchar(12) | PROCESSING, SUCCEEDED, FAILED |
| completed_at | timestamptz NULL | Có khi đã có kết quả cuối |
| failure_code | varchar(48) NULL | Chỉ FAILED; kết luận chắc chắn không chuyển tiền |
| test_case_ref | uuid NULL | Đánh dấu ca mô phỏng bất thường do công cụ kiểm thử tạo |

Cùng command_ref và cùng nội dung trả bản ghi cũ; cùng mã nhưng khác nội dung phải từ chối. Bình thường command_ref khớp lệnh gốc. Chỉ bộ kiểm thử nội bộ mới được mô phỏng khoản thu bổ sung bằng mã mới; không cấp chức năng này cho trình duyệt. Không sửa SUCCEEDED thành FAILED để biểu diễn hoàn. Hoàn là giao dịch khác tham chiếu khoản thu gốc.

Chưa thấy bản ghi không đủ kết luận thất bại nếu lệnh gốc còn có thể tới. Để đóng lệnh chưa thực hiện, bộ mô phỏng phải chốt FAILED theo chính command_ref, ngăn lệnh trễ tạo giao dịch mới. UNKNOWN là tình trạng hiểu biết của DaBase, không phải kết quả cuối bên mô phỏng.

### 3.3. PaymentEvent – payments_paymentevent

Nhật ký bằng chứng đầu vào cho cả thu và hoàn. Chỉ thêm mới, không ghi đè nội dung cũ.

| Trường | Kiểu | Ý nghĩa và ràng buộc |
|---|---|---|
| source, event_ref | varchar(16), uuid | UNIQUE(source, event_ref); nguồn MOCK hoặc LOOKUP |
| operation_id | bigint FK MockOperation | Giao dịch đã tra cứu được |
| event_type | varchar(32) | Ví dụ CHARGE_SUCCEEDED, REFUND_FAILED |
| observed_amount, currency | bigint, varchar(3) | Số tiền và loại tiền tại lần quan sát |
| payload_digest | char(64) | Dấu kiểm chứng nội dung đã chuẩn hóa |
| occurred_at | timestamptz | Lúc nguồn ghi nhận; created_at là lúc DaBase tiếp nhận |

Mã sự kiện trùng và nội dung giống: đọc kết quả cũ. Trùng mã nhưng khác nội dung: không sửa bản ghi; mở hồ sơ kiểm tra và lưu dấu kiểm chứng mới. Hai event_ref khác nhau vẫn có thể cùng chỉ một operation_ref. Vì vậy chống lặp ở cả sự kiện và thay đổi nghiệp vụ. Ghi sự kiện và áp dụng kết quả hoặc mở hồ sơ trong cùng một giao dịch. Nếu rollback phải cho phép nhận lại.

Thông báo không xác định được giao dịch không được làm đổi trạng thái đơn. Nếu định danh được lần thu thì mở hồ sơ, nếu không thì ghi nhật ký kỹ thuật tối thiểu để kiểm tra. Không lưu toàn bộ nội dung yêu cầu, mật khẩu, token hoặc dữ liệu thanh toán nhạy cảm.

### 3.4. PaymentReview – payments_paymentreview

Hồ sơ xử lý ngoại lệ; không phải quyền tự đánh dấu đã thanh toán.

| Trường | Kiểu | Ý nghĩa và ràng buộc |
|---|---|---|
| review_ref, case_key | uuid, varchar(160) | Mỗi trường UNIQUE; case_key ổn định theo đối tượng và loại lỗi |
| payment_attempt_id | bigint FK PaymentAttempt | Xác định đơn bị ảnh hưởng |
| operation_id | bigint FK MockOperation NULL | Có thể chưa có khi mất phản hồi |
| refund_attempt_id | bigint FK RefundAttempt NULL | Có khi kiểm tra một lần hoàn |
| reason_code | varchar(48) | TIMEOUT, LATE_CHARGE, EXTRA_CHARGE, AMOUNT_MISMATCH, EVENT_CONFLICT, REFUND_MISMATCH |
| status | varchar(24) | OPEN, INVESTIGATING, REVERSAL_REQUIRED, RESOLVED |
| evidence_digest | char(64) NULL | Dấu bằng chứng bổ sung, không chứa bí mật |
| assigned_to_id | bigint FK User NULL | Người được phân công theo quyền sàn |
| resolution_code, resolved_at | varchar(48) NULL, timestamptz NULL | Kết luận và thời điểm đóng hồ sơ |
| next_check_at | timestamptz NULL | Lập danh sách hồ sơ cần xử lý tiếp |

Ví dụ khóa hồ sơ thu thừa: EXTRA_CHARGE + operation_ref. Một lần thu có thể có nhiều lý do rà soát. Chỉ tạo một khoản hoàn ngoại lệ cho cùng biên nhận dù có nhiều hồ sơ. Nếu đơn đã bán hợp lệ, giữ nguyên lần thu thành công; không chuyển đơn đã giao sang thất bại do một khoản thu thừa.

### 3.5. Refund – payments_refund

Một nghĩa vụ trả lại tiền. Không tạo thêm nghĩa vụ chỉ vì một lần thực hiện gặp lỗi.

| Trường | Kiểu | Ý nghĩa và ràng buộc |
|---|---|---|
| refund_ref | uuid | UNIQUE, mã theo dõi |
| charge_id | bigint FK MockOperation | Khoản CHARGE thành công thực sự cần hoàn |
| kind | varchar(16) | CANCELLATION, RETURN, SHIPPING hoặc REVERSAL |
| source_ref | uuid | Mã quyết định hoặc nhóm duyệt ổn định do backend cấp |
| review_id | bigint FK PaymentReview NULL | UNIQUE; bắt buộc riêng REVERSAL |
| request_digest | char(64) | Dấu của nguồn, biên nhận, danh sách phân bổ và tổng tiền |
| amount, currency | bigint, varchar(3) | Tổng cần hoàn, không âm; cùng tiền tệ với khoản thu |
| status | varchar(16) | PENDING, PROCESSING, UNKNOWN, REVIEW, FAILED, SUCCEEDED, NO_TRANSFER |
| successful_operation_id | bigint FK MockOperation NULL | UNIQUE; chỉ có khi SUCCEEDED |
| completed_at | timestamptz NULL | Có khi SUCCEEDED hoặc NO_TRANSFER |

UNIQUE(kind, source_ref, charge_id). Một nhóm quyết định chỉ chứa các phần đã duyệt cùng lần, cùng khoản thu. Nếu duyệt từng phần ở các thời điểm khác nhau, phải cấp mã quyết định riêng cho từng đợt. Không dùng mã tùy ý do trình duyệt gửi để thay cho mã duyệt.

REVERSAL chỉ áp dụng cho biên nhận chưa được chấp nhận bán, hoàn toàn bộ đúng biên nhận đó, không có phân bổ hàng. UNIQUE có điều kiện trên charge_id khi kind = REVERSAL. Không dùng REVERSAL để né điều kiện trả hàng của đơn đã bán.

### 3.6. RefundAllocation – payments_refundallocation

Bằng chứng vì sao khách nhận số tiền này. Một khoản hoàn hàng có thể gồm nhiều chiếc; mỗi chiếc chỉ được hoàn toàn bộ phần khách đã trả cho chiếc đó một lần trong MVP.

| Trường | Kiểu | Ý nghĩa và ràng buộc |
|---|---|---|
| refund_id | bigint FK Refund | Nghĩa vụ cha |
| brand_order_id | bigint FK BrandOrder | Đơn con chịu tác động |
| component | varchar(12) | GOODS hoặc SHIPPING |
| unit_id | bigint FK OrderUnit NULL | Bắt buộc và UNIQUE với GOODS |
| cancellation_id | bigint FK Cancellation NULL | UNIQUE khi có; phải là quyết định APPROVED của đúng chiếc |
| return_unit_ref | uuid FK ReturnUnit NULL | UNIQUE khi có; đích ReturnUnit.return_unit_ref của đúng chiếc đã duyệt, không phải mã nhóm decision_ref |
| shipping_ref | uuid FK ShippingCharge NULL | UNIQUE khi có; đích ShippingCharge.shipping_ref của phí giao gốc, không phải mã yêu cầu mới |
| amount | bigint | GOODS bằng customer_goods_amount của đơn vị; SHIPPING theo phần phí đủ điều kiện |

GOODS có đúng một nguồn: duyệt hủy hoặc duyệt trả. SHIPPING không có unit_id và không gắn quyết định hủy/trả của một chiếc làm nguồn phí. Đề xuất tách hoàn phí giao thành Refund riêng, mỗi phần phí gốc chỉ hoàn một lần. Khi chưa chốt chính sách phí và khóa tham chiếu, không tự động hoàn phí, không mặc định từ chối; chuyển sàn xem xét.

Không sao chép fee_amount và seller_amount thành số do người xử lý nhập. Finance đọc các giá trị đã chốt của OrderUnit bằng khóa phân bổ. Trường hợp hãng đã nhận tiền thì ghi điều chỉnh mới, không xóa giao dịch cũ.

### 3.7. RefundAttempt – payments_refundattempt

Lịch sử thực hiện một nghĩa vụ. Khác với thu tiền, khi hoàn thất bại DaBase vẫn nợ khách nên cần hỗ trợ thử lại.

| Trường | Kiểu | Ý nghĩa và ràng buộc |
|---|---|---|
| refund_id | bigint FK Refund | Không thay nghĩa vụ khi thử lại |
| attempt_no | integer | Dương, UNIQUE(refund_id, attempt_no) |
| command_ref | uuid | UNIQUE; giữ nguyên khi gửi lại chính lần này |
| status | varchar(16) | PROCESSING, UNKNOWN, REVIEW, FAILED, SUCCEEDED |
| started_at, finished_at | timestamptz, timestamptz NULL | Chỉ ghi kết thúc khi có kết luận chắc chắn |
| next_check_at | timestamptz NULL | Lần tra cứu kế tiếp |
| failure_code | varchar(48) NULL | Lý do đã chuẩn hóa nếu thất bại |

Một Refund có tối đa một lần đang xử lý, chưa rõ, cần kiểm tra hoặc thành công cộng lại. Dùng một UNIQUE có điều kiện trên refund_id cho tập bốn trạng thái này. Chỉ khi lần trước FAILED chắc chắn không chi mới tạo attempt_no tiếp theo. Không cho đổi số tiền hay khoản thu giữa các lần thử.

## 4. WF03 – Xử lý thu tiền

```mermaid
stateDiagram-v2
    [*] --> PENDING
    PENDING --> PROCESSING : Bắt đầu thu
    PENDING --> EXPIRED : Hết hạn
    PENDING --> CANCELLED : Khách hủy
    PROCESSING --> SUCCEEDED : Thu hợp lệ
    PROCESSING --> FAILED : Chắc chắn không thu
    PROCESSING --> UNKNOWN : Mất phản hồi
    UNKNOWN --> SUCCEEDED : Xác minh hợp lệ
    UNKNOWN --> FAILED : Xác minh không thu
    PROCESSING --> REVIEW : Có mâu thuẫn
    UNKNOWN --> REVIEW : Quá hạn xác minh
    REVIEW --> FAILED : Không thu
    REVIEW --> SUCCEEDED : Vẫn đủ điều kiện
    REVIEW --> REVERSAL_REQUIRED : Đã thu nhưng không thể bán
    REVERSAL_REQUIRED --> REVERSED : Đã trả khoản ngoại lệ
```

### 4.1. Ba giao dịch nội bộ và một lệnh mô phỏng

1. **T1 – Chốt giỏ.** Theo 04.12.06, ghi đơn, đơn con, đơn vị hàng, giữ tồn và ngân sách theo checkout_ref. Tạo PaymentAttempt PENDING cùng giao dịch. Nếu bất kỳ phần nào lỗi, rollback toàn bộ.
2. **T2 – Nhận quyền gửi lệnh.** Khóa Order và PaymentAttempt, kiểm tra quyền khách, thời hạn, tổng tiền, điều kiện bán và khoản giữ. Chỉ PENDING hợp lệ mới chuyển PROCESSING. Ghi command_ref trước khi gọi bộ mô phỏng. Commit và thả khóa.
3. **Bộ mô phỏng.** Dùng command_ref đã ghi. Ghi MockOperation độc lập. Có thể cố ý bỏ phản hồi để thử phục hồi. Không giữ khóa đơn trong khi chờ kết quả.
4. **T3 – Áp dụng kết quả.** Tra bằng chứng từ bộ mô phỏng, kiểm tra mã lệnh, đơn, số tiền, loại tiền và trạng thái cuối. Khóa lại cùng đơn, lần thu, các khoản giữ và bản ghi liên quan theo thứ tự thống nhất. Ghi PaymentEvent và cập nhật nghiệp vụ nguyên tử.

Nếu T2 đã commit nhưng tiến trình dừng trước khi gửi, tra cứu bằng command_ref. Khi vẫn còn đủ điều kiện, chỉ gửi lại đúng mã cũ. Nếu hết hạn, không phát lệnh thu mới; yêu cầu bộ mô phỏng xác nhận đã thu hay đóng lệnh chưa thu. Nếu T3 thất bại sau khi mô phỏng đã thu, chạy lại T3, không thu lại.

### 4.2. Quyết định khi có kết quả

| Tình huống | Đơn và tiền | Tồn kho, ngân sách và giao hàng |
|---|---|---|
| PENDING bị hủy hoặc hết hạn trước khi bắt đầu | CANCELLED hoặc EXPIRED; Order.CANCELLED | RELEASE đúng một lần, không giao |
| FAILED xác định chưa thu | Đóng lần chốt, Order.CANCELLED | Nhả các khoản HELD, không giao |
| PROCESSING hoặc UNKNOWN đến hạn | REVIEW, Order.AWAITING_PAYMENT | Tạm giữ, chặn giao, đưa vào danh sách cần kiểm tra |
| Thu đúng và xác nhận khi còn hạn, khoản giữ hợp lệ | SUCCEEDED, Order.CONFIRMED, lưu biên nhận | HELD sang CONSUMED, ghi SALE, đơn vị sang READY, dùng ưu đãi đúng một lần |
| Thu thành công lần đầu được phát hiện sau hạn | REVIEW; không tự xác nhận bán | Chặn giao; nếu không đủ điều kiện thì đóng đơn, nhả phần còn giữ và lập REVERSAL |
| Đã đóng đơn, sau đó xuất hiện bằng chứng thu muộn | Giữ trạng thái đóng; hồ sơ riêng theo biên nhận | Không giữ lại hàng đã nhả, không tái tạo đơn |
| Đã có một khoản thu hợp lệ, xuất hiện khoản thu khác | Giữ đơn đã xác nhận, rà soát khoản thừa | Không ghi SALE, suất hoặc doanh số lần hai |

**WF03 – tách thời điểm thu và thời điểm nhận thông báo.** Xét khoản thu theo thời điểm hoàn tất do nguồn đã xác minh ghi nhận (MockOperation.completed_at), không dựa vào đồng hồ trình duyệt. Phải đúng lệnh, số tiền và loại tiền; started_at ≤ completed_at < Order.hold_until. Ngay tại hold_until đã là quá hạn. Khi thông báo đến sau hạn, chuyển REVIEW trước khi xét. Chỉ xác nhận sau rà soát nếu thu đúng hạn, đơn vẫn AWAITING_PAYMENT, mọi khoản giữ tương ứng vẫn HELD, chưa ghi bán và các điều kiện còn hợp lệ dưới khóa. Không đủ bằng chứng thì tiếp tục xác minh. Nếu chắc chắn đã thu nhưng không thể bán, xử lý hoàn ngoại lệ đúng biên nhận. Không khôi phục đơn đóng hoặc tái giữ tồn đã nhả. Nếu T3 đã commit thì trả lại kết quả cũ, không hạ SUCCEEDED về UNKNOWN.

Khoản giữ chưa rõ kết quả phải có người phụ trách và lịch kiểm tra. Hết thời gian chờ kỹ thuật không phải bằng chứng chưa thu. Không tự động gia hạn quyền mua. Khi kết luận không thể bán dù đã thu, trong cùng giao dịch ghi nghĩa vụ hoàn ngoại lệ, đóng đơn và nhả phần còn giữ. Không chờ hoàn xong mới nhả hàng đã xác định không bán.

## 5. WF07 – Hoàn tiền, thử lại và điều chỉnh

1. **Xác định căn cứ.** Sau thu, kiểm tra quyết định hủy APPROVED trước bàn giao hoặc quyết định hoàn sau trả hàng hợp lệ. Yêu cầu trả mới gửi, kiện đang quay về hoặc khiếu nại đang xét chưa tự tạo lệnh chi.
2. **Khóa và tính.** Khóa đơn, lần thu, biên nhận và các đơn vị theo id tăng dần. Kiểm tra đúng đơn, đúng hãng, đúng nguồn và chưa phân bổ. Lấy số tiền từ dữ liệu gốc. Duyệt và tạo Refund cùng các RefundAllocation trong cùng giao dịch để không bỏ sót nghĩa vụ.
3. **Giữ hạn mức hoàn.** Cộng mọi nghĩa vụ đã ghi trên cùng charge_id, kể cả FAILED đang chờ thử lại. Tổng cũ cộng đề nghị mới không vượt số đã thu. Khi gửi lại cùng nguồn, trả nghĩa vụ cũ trước khi cộng hạn mức.
4. **Gửi lệnh.** Ghi RefundAttempt PROCESSING và commit. Gọi bộ mô phỏng bên ngoài giao dịch ghi đơn. Bộ mô phỏng cũng khóa khoản thu gốc khi kiểm tra giới hạn hoàn, kể cả các lệnh hoàn đang xử lý.
5. **Ghi kết quả.** Kiểm tra lệnh, khoản thu gốc, số tiền, loại tiền và kết quả. Cập nhật RefundAttempt, Refund và sự kiện trong cùng giao dịch. Thành công tạo công việc điều chỉnh tài chính bền vững theo mã phân bổ. Không tạo thêm lệnh hoàn khi chỉ bước tài chính bị lỗi.
6. **Đối chiếu.** Khi mất phản hồi, tra cứu mã cũ. Nếu chắc chắn FAILED thì giữ nghĩa vụ, cho phép thử lại có kiểm soát bằng lệnh mới. Nếu có dấu hiệu hoàn thừa, ngừng thử, cách ly sai lệch và chuyển sàn xử lý.

| Trạng thái Refund | Ý nghĩa cho người dùng | Hành động hợp lệ |
|---|---|---|
| PENDING | Đã duyệt, chờ hoàn | Bắt đầu lần thực hiện |
| PROCESSING | Đang hoàn | Tra cứu, không tạo lần khác |
| UNKNOWN | Đang xác minh kết quả | Tra lại lệnh cũ |
| REVIEW | Sàn đang kiểm tra sai lệch | Kiểm tra bằng chứng, không tự chi |
| FAILED | Chưa hoàn được, vẫn còn nghĩa vụ | Thử lại khi xác nhận không chi |
| SUCCEEDED | Đã hoàn | Chỉ đối chiếu hoặc xử lý điều chỉnh thiếu |
| NO_TRANSFER | Không phát sinh tiền phải chuyển | Điều chỉnh phần hàng theo căn cứ, không tạo giao dịch 0 đồng |

Nếu một chiếc được voucher bù toàn bộ, phần khách trả bằng 0. Vẫn ghi phân bổ để không xử lý lại chiếc đó. Khi tổng Refund bằng 0, chỉ cho NO_TRANSFER đối với hàng đủ điều kiện, không có RefundAttempt. Nếu nhóm có cả chiếc 0 đồng và chiếc dương thì hoàn tổng dương, vẫn lưu đủ phân bổ.

**Không đồng nhất ba nghiệp vụ:** trả tiền cho khách, đảo khoản phải trả hãng và nhập lại tồn. Hoàn thành công không chứng minh hàng còn bán được. Hàng trả phải qua bước nhận và kiểm tra; hủy trước bàn giao đi theo luồng phục hồi riêng. Không trả lại suất ưu đãi hãng đã dùng chỉ vì có hoàn.

## 6. Ràng buộc và kiểm soát đồng thời

| Mã | Nơi thực thi | Điều kiện bắt buộc |
|---|---|---|
| PY01 | DB | UNIQUE trên order_id của lần thu, mã công khai từng bảng, mã lệnh và cặp nguồn/sự kiện |
| PY02 | DB | CHECK loại lệnh khớp đúng một FK lần thực hiện; REFUND phải tham chiếu khoản thu gốc; tiền dương trừ ngoại lệ đã nêu |
| PY03 | DB | CHECK các tập trạng thái và thời điểm kết thúc; SUCCEEDED phải có biên nhận tương ứng ở bảng cha |
| PY04 | DB | UNIQUE theo nguồn nghĩa vụ; tối đa một REVERSAL trên khoản thu; một phân bổ hàng trên unit_id |
| PY05 | DB | CHECK hình dạng GOODS/SHIPPING, nguồn hủy/trả loại trừ nhau; UNIQUE trên các khóa nguồn không rỗng |
| PY06 | DB | UNIQUE có điều kiện ngăn hai RefundAttempt cùng xử lý hoặc một lần mới sau thành công |
| PY07 | Dịch vụ | Biên nhận đúng loại, đúng chủ, đúng lệnh, đúng tiền, đúng trạng thái; không lấy số tiền từ client |
| PY08 | Dịch vụ | Tổng phân bổ bằng Refund.amount cho hoàn thông thường; REVERSAL không phân bổ và không phải khoản bán hợp lệ |
| PY09 | Dịch vụ | Khóa biên nhận trước khi tính tổng nghĩa vụ; kiểm tra mọi đường tạo hoàn kể cả quản trị và chạy lại |
| PY10 | Dịch vụ | Một lần áp dụng tác động bán, hoàn, điều chỉnh và thay đổi tồn cho mỗi nguồn nghiệp vụ |

Không dùng CHECK của một dòng để thay thế tổng qua nhiều bảng. Khi hai yêu cầu cùng chạy, luôn khóa bản ghi cha chung trước khi kiểm tra tổng; không chỉ khóa các dòng hoàn đang có vì lần đầu chưa có dòng nào. Nếu xung đột khóa duy nhất, đọc lại kết quả đã commit và đối chiếu dấu nội dung; không coi mọi xung đột là thành công.

Thứ tự dùng chung đề xuất: Order → PaymentAttempt → biên nhận gốc nếu có → BrandOrder và OrderUnit theo id → các khoản giữ và số dư liên quan theo thứ tự cố định → Refund và RefundAttempt. Chỉ lấy nhóm khóa cần thiết; không lấy ngược thứ tự ở đường hủy, hết hạn hoặc đối soát. Chốt lại thứ tự liên module ở ERD tổng thể.

Chỉ mục tra cứu đề xuất: PaymentAttempt(status, next_check_at), PaymentReview(status, next_check_at), Refund(charge_id, status), RefundAttempt(status, next_check_at), PaymentEvent(operation_id, created_at). Không tạo thêm chỉ mục trùng khóa duy nhất. Đo bằng dữ liệu thử trước khi tối ưu thêm.

## 7. Ranh giới với Finance và Core

| Nguồn | Xử lý | Khóa chống lặp đề xuất |
|---|---|---|
| Thu hợp lệ | Ghi số bán và khoản dự kiến của từng hãng theo dữ liệu chốt | Loại nghiệp vụ + OrderUnit.id |
| Hoàn hàng SUCCEEDED hoặc NO_TRANSFER | Đảo đúng phần phí, tiền hãng và phần trợ giá gắn với chiếc đó | Loại nghiệp vụ + RefundAllocation.id |
| Hoàn phí giao | Chỉ điều chỉnh thành phần giao theo chính sách | Loại nghiệp vụ + phân bổ SHIPPING |
| REVERSAL | Đối chiếu khoản thu bất thường và khoản chi trả lại | Loại nghiệp vụ + Refund.id |

Đề xuất dùng PendingTask của Core để ghi việc cần làm cùng giao dịch ghi kết quả; Finance lưu Adjustment PENDING/APPLIED với khóa duy nhất. Nếu tiến trình dừng sau khi hoàn nhưng trước khi điều chỉnh, chạy lại công việc thiếu, không gọi bộ mô phỏng hoàn. Chưa quyết toán phần đang chờ điều chỉnh. Nếu đã chuyển tiền cho hãng thì ghi khoản bù trừ riêng, không sửa lịch sử.

Đây là giao diện đề xuất cho 04.12.09 và 04.12.11, không cộng bảng Finance hoặc Core vào 7 bảng của tài liệu này.

## 8. Đối soát và ví dụ bằng VND

### 8.1. Công thức

- Phải thu gốc = Order.goods_amount − Order.voucher_amount + Order.shipping_amount.
- Tiền đã hoàn hợp lệ của đơn = tổng Refund.amount SUCCEEDED trên biên nhận được chấp nhận, không gồm REVERSAL.
- Khách còn trả cho đơn = số thu được chấp nhận − tiền đã hoàn hợp lệ. Đây không phải doanh thu của DaBase.
- Hạn mức còn có thể lập nghĩa vụ = số thu của biên nhận − tổng nghĩa vụ đã lập cho biên nhận đó, không cộng lại mỗi lần thử.
- Dòng tiền mô phỏng ròng = tổng CHARGE thành công − tổng giao dịch REFUND thành công, kể cả ngoại lệ. Đếm theo operation_ref, không đếm theo số sự kiện.

Lập hai danh sách: giao dịch mô phỏng thành công nhưng chưa ghi nhận nội bộ và kết quả nội bộ không có bằng chứng khớp. Đối chiếu từng biên nhận trước khi cộng tổng; hai sai lệch ngược dấu có thể che nhau. Không cộng trực tiếp tiền đơn khi nối một lần thu với nhiều hàng và nhiều sự kiện.

### 8.2. K1 – Hai hãng, khách trả toàn bộ phần B

Phí chuẩn 8%, không có ưu đãi phí hãng, voucher sàn 100.000 đồng, phí giao bằng 0. Cùng bộ số liệu 04.12.06.

| Hãng | Tiền hàng | Voucher sàn | Khách trả | Phí sàn | Phải trả hãng |
|---|---:|---:|---:|---:|---:|
| A | 1.200.000 | 60.000 | 1.140.000 | 96.000 | 1.104.000 |
| B | 800.000 | 40.000 | 760.000 | 64.000 | 736.000 |
| Tổng gốc | 2.000.000 | 100.000 | 1.900.000 | 160.000 | 1.840.000 |

Một khoản thu 1.900.000. Duyệt trả B tạo nghĩa vụ 760.000. Nếu lần hoàn đầu thất bại thì khách vẫn chưa nhận tiền, nhưng 760.000 đã nằm trong nghĩa vụ và không được lập thêm. Lần hai thành công: một Refund, hai RefundAttempt, một khoản chi thành công.

Finance đảo 64.000 phí và 736.000 phải trả B, đồng thời điều chỉnh 40.000 trợ giá tương ứng. Kiểm tra: 760.000 + 40.000 = 736.000 + 64.000. Không có nghĩa khách được nhận thêm voucher bằng tiền mặt. Phần A giữ nguyên. Sau hoàn, 1.140.000 − 1.104.000 = 36.000, bằng phí A 96.000 trừ voucher A 60.000. Đây là phần còn lại trước chi phí khác, không phải lợi nhuận ròng.

### 8.3. K2 – Ba áo cùng SKU, hoàn từng chiếc

| unit_no | Giá bán | Voucher | Hoàn khách | Đảo phí | Đảo tiền hãng |
|---|---:|---:|---:|---:|---:|
| 1 | 100.000 | 3.334 | 96.666 | 8.000 | 92.000 |
| 2 | 100.000 | 3.333 | 96.667 | 8.000 | 92.000 |
| 3 | 100.000 | 3.333 | 96.667 | 8.000 | 92.000 |

Trả chiếc 2 trước thì hoàn 96.667. Còn tối đa 193.333 cho hai chiếc kia. Hoàn đủ ba chiếc được 290.000, không phải 290.001 do làm tròn độc lập. Dùng định danh chiếc đã giao, không chọn lại chiếc đầu tiên chỉ vì cùng SKU.

### 8.4. K3 – Thu muộn sau khi đơn đóng

Đơn 500.000 đã nhả tồn. Phát hiện giao dịch thu muộn 500.000: giữ nguyên đơn đóng, ghi hồ sơ và hoàn ngoại lệ đúng biên nhận. Sau hoàn, dòng tiền ròng bằng 0, số bán bằng 0, phí và tiền hãng đều bằng 0. Không gọi thao tác nhập kho vì chưa ghi bán. Nếu nhận lại thông báo cũ, chỉ trả kết quả đã có.

## 9. Phân quyền và hiển thị

- **Khách:** xem đơn của mình, số tiền, trạng thái và từng khoản hoàn. Không gửi số tiền quyết định, trạng thái thành công hoặc mã hãng để vượt phạm vi.
- **Quản trị hãng:** xem tình trạng đủ điều kiện xử lý và số tiền liên quan đơn con của hãng mình. Không thấy biên nhận chung, chi tiết hãng khác hoặc công cụ thay đổi kết quả mô phỏng.
- **Nhân sự sàn:** tách quyền xem, xét ngoại lệ và thực hiện lại khoản hoàn theo ma trận phân quyền. Mọi quyết định phải có người thực hiện, thời gian, lý do và dấu vết. Không sửa trực tiếp số tiền gốc.
- **Hệ thống:** chỉ backend gọi bộ mô phỏng. Kịch bản gây lỗi chỉ dành cho kiểm thử nội bộ. Không yêu cầu người dùng nhập số thẻ, CVV, OTP, tài khoản ngân hàng hoặc khóa bí mật.

| Tình huống | Thông báo đề xuất |
|---|---|
| Chưa rõ đã thu | Đang xác minh thanh toán. Anh/chị không cần thanh toán lại. |
| Đã hủy một món, chưa hoàn | Đã hủy sản phẩm. Khoản hoàn đang được xử lý. |
| Hoàn đang lỗi | Khoản hoàn chưa hoàn tất. DaBase đang kiểm tra giao dịch. |
| Hoàn xong một phần | Đã hoàn 760.000 đ cho sản phẩm của hãng B. |

## 10. Ca nghiệm thu dự kiến

| Mã | Tình huống | Kết quả bắt buộc |
|---|---|---|
| PYT01 | Hai hãng, bấm thanh toán hai lần đồng thời | Một lệnh thu chuẩn, một lần ghi bán mỗi chiếc |
| PYT02 | Mất phản hồi trình duyệt sau khi T3 thành công | Truy vấn lại thấy SUCCEEDED, không thu lại |
| PYT03 | Mô phỏng đã thu, T3 rollback | Chạy lại từ bằng chứng; không nhân đôi tồn, phí hoặc suất |
| PYT04 | Hết hạn khi PENDING và chạy tác vụ hai lần | Nhả từng khoản giữ một lần |
| PYT05 | Hết hạn khi UNKNOWN | REVIEW, chưa giao, không tự nhả khi chưa rõ |
| PYT06 | Đơn đóng, thu muộn | Không phục hồi đơn, một nghĩa vụ REVERSAL |
| PYT07 | Hai mã sự kiện cho cùng biên nhận | Hai bằng chứng, một tác động nghiệp vụ |
| PYT08 | Cùng mã sự kiện nhưng đổi số tiền | Mở hồ sơ, không ghi đè hoặc bán lần nữa |
| PYT09 | Hai biên nhận thu thực sự khác nhau | Ghi nhận cả hai, chỉ một khoản bán, xử lý khoản thừa |
| PYT10 | Hai người duyệt hoàn cùng một chiếc | Tối đa một phân bổ và một khoản chi |
| PYT11 | Hoàn FAILED rồi thử lại thành công | Một nghĩa vụ, hai lần thực hiện, một lần chi |
| PYT12 | Hoàn UNKNOWN, yêu cầu thử lại | Chặn lệnh mới, tra lệnh cũ |
| PYT13 | Hoàn B trong K1 | Hoàn 760.000, đảo đúng phần B, A không đổi |
| PYT14 | K2 trả lần lượt 2, 1, 3 | Tổng hoàn 290.000, không vượt một đồng |
| PYT15 | Đã hoàn nhưng Finance lỗi | Chạy lại điều chỉnh, không gọi hoàn lần nữa |
| PYT16 | Hãng A truy vấn khoản hoàn của B | Từ chối, không lộ dữ liệu của B |
| PYT17 | Hoàn riêng đơn vị khách trả 0 đồng | NO_TRANSFER, không phát lệnh, vẫn điều chỉnh đúng |
| PYT18 | Hai yêu cầu hoàn khác nguồn vượt số thu khi cộng lại | Tuần tự hóa theo biên nhận, không vượt hạn mức |
| PYT19 | Hoàn toàn bộ hàng nhưng còn phí giao chưa xét | Không tự ghi đã hoàn toàn bộ số tiền đơn |
| PYT20 | Đã hoàn tiền nhưng hàng trả hỏng | Không tự tăng lượng bán được |
| PYT21 | Giữ đến 10:00, thu 09:59:59, thông báo 10:01, khoản giữ còn nguyên | REVIEW rồi xác nhận đúng một lần nếu mọi kiểm tra đạt |
| PYT22 | Thu đúng 10:00 hoặc sau đó | Không xác nhận bán; xử lý khoản đã thu theo ngoại lệ |
| PYT23 | Thu trước hạn nhưng đơn đã đóng và nguồn lực đã nhả | Không hồi sinh đơn, đối chiếu và hoàn ngoại lệ đúng một lần |

Khi triển khai, thử đồng thời bằng hai kết nối PostgreSQL riêng và kiểm tra dữ liệu sau commit. Không kết luận đạt chỉ dựa vào thông báo trên giao diện. Lưu mã giao dịch thử, kết quả mong đợi, kết quả thực tế và sai lệch.

## 11. Việc cần chốt khi ghép ERD

1. **04.12.08 – Fulfillment:** chốt khóa quyết định trả từng chiếc, phần phí giao ban đầu, trường hợp giao thất bại, trách nhiệm chịu phí và thời điểm đủ điều kiện hoàn.
2. **04.12.09 – Finance:** chốt bút toán đảo, bù trừ sau chuyển tiền và đối chiếu trợ giá. Không mặc định phí thanh toán mô phỏng được bên cung cấp trả lại.
3. **04.12.11 – Core:** chốt khóa công việc, nhật ký quyền xử lý, lịch tra soát và cảnh báo hồ sơ tồn đọng.
4. **04.12.12 – ERD tổng thể:** đối chiếu FK vòng, quy tắc đơn 0 đồng, mã trạng thái, thứ tự khóa, thời hạn giữ và cơ chế xử lý sau thời gian chờ.

Bảy bảng trên là thiết kế cho MVP. Bộ mô phỏng có thể thay thế về sau; kết quả của bản thử không chứng minh khả năng tích hợp cổng thật. Tài liệu này không tạo bảng, không chuyển tiền và không thay đổi mã nguồn.
