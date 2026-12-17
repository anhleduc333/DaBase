# DaBase | 04.12.11 – ERD Core: nhật ký, tác vụ chờ và phục hồi

**Trạng thái:** Đề xuất 3 bảng trong app Django core hiện có. Chưa tạo model, migration, lệnh quản trị hoặc chạy kiểm thử PostgreSQL. Bản thử sử dụng cùng cơ sở dữ liệu với các module nghiệp vụ. Không cần cài thêm dịch vụ hàng đợi.

**Mục tiêu:** khi một thao tác bị gián đoạn, người vận hành xác định được việc gì đã thành công, việc gì còn thiếu, ai được phép xử lý và bằng chứng nào cho phép tiếp tục.

Đọc cùng [Tài khoản](ERD_ACCOUNTS.md), [Thương hiệu](ERD_BRANDS.md), [Đơn hàng](ERD_CART_ORDERS.md), [Tồn kho](ERD_INVENTORY.md), [Thanh toán](ERD_PAYMENTS.md), [Giao nhận](ERD_FULFILLMENT.md), [Tài chính](ERD_FINANCE.md) và [Khám phá](ERD_DISCOVERY_AI.md).

## 1. Tại sao cần Core?

Khách đã nhận lại 760.000 đồng cho sản phẩm của hãng B. Ngay sau đó tiến trình Django dừng trước khi điều chỉnh sổ. Khi khởi động lại, DaBase phải đảo đúng 64.000 đồng phí, 736.000 đồng phải trả hãng và 40.000 đồng voucher. **Không được gửi thêm một lệnh hoàn 760.000 đồng.**

| Câu hỏi | Bảng trả lời | Ví dụ |
|---|---|---|
| Ai thực hiện quyết định nào, lúc nào, dựa vào đâu? | AuditEvent | Sàn duyệt hoàn do hàng lỗi |
| Còn tác động nào phải thực hiện? | PendingTask | Ghi điều chỉnh cho phân bổ hoàn số 501 |
| Đã thử bao nhiêu lần, vì sao dừng? | TaskAttempt | Lần 1 thiếu sự kiện gốc; lần 2 đã ghi sổ |
| Khách đã được hoàn chưa? | Refund, RefundAttempt, MockOperation thuộc Payments | Có biên nhận hoàn thành công |
| Khoản tiền hãng đã được đảo chưa? | Adjustment, FinanceEvent, LedgerEntry thuộc Finance | Một điều chỉnh APPLIED và sự kiện cân bằng |

Core không thay thế sổ tiền, lịch sử kho, quyền truy cập hoặc trạng thái bên vận chuyển. Nếu nhật ký ghi thành công nhưng thiếu chứng từ nghiệp vụ, phải báo sai lệch, không tự suy ra khách đã nhận tiền.

## 2. Sơ đồ quan hệ

```mermaid
erDiagram
    USER o|--o{ AUDIT_EVENT : "người thực hiện"
    USER o|--o{ PENDING_TASK : "người phụ trách"
    PENDING_TASK ||--o{ TASK_ATTEMPT : "lần thực hiện"
    PENDING_TASK o|--o{ AUDIT_EVENT : "quyết định liên quan"
    TASK_ATTEMPT o|--o{ AUDIT_EVENT : "dấu vết lần chạy"
```

USER là accounts.User, không phải bảng mới. Tác vụ do hệ thống tạo có thể chưa có người phụ trách. Một quyết định quản trị không nhất thiết tạo tác vụ. Nếu AuditEvent có attempt_id thì task_id phải đúng tác vụ chứa lần chạy đó.

**Không tạo bảng sự kiện chung thứ tư trong MVP.** Sự kiện gốc nằm ở module phát sinh. Khi một sự kiện có hai bên cần xử lý, ghi hai PendingTask có khóa đích khác nhau trong cùng giao dịch. Ví dụ ghi sổ bán và đối chiếu khoản thu là hai công việc độc lập. Không dùng AuditEvent làm hàng đợi.

## 3. Từ điển dữ liệu

Mỗi bảng có id bigint PK và created_at timestamptz do máy chủ cấp. Trường có thể bỏ trống ghi NULL. UUID là mã tra cứu, không thay thế kiểm tra quyền. Khóa đến người dùng dùng cấu hình AUTH_USER_MODEL. Bảo vệ quan hệ lịch sử, không xóa dây chuyền khi khóa người dùng.

### 3.1. AuditEvent – core_auditevent

Nhật ký chỉ thêm mới cho hành động quan trọng, quyết định quản trị, ngoại lệ an toàn và thao tác phục hồi. Không ghi mọi lần tải trang, xem sản phẩm hoặc kiểm tra sức khỏe thành một sự kiện quản trị.

| Trường | Kiểu | Quy tắc |
|---|---|---|
| event_ref | uuid | UNIQUE; mã bản ghi nhật ký |
| correlation_ref | uuid | Mã theo dõi xuyên các bước cùng luồng do backend cấp; không bắt buộc duy nhất |
| action_key | varchar(180) NULL | UNIQUE khi có; dùng cho một quyết định cụ thể đã được chấp nhận |
| actor_type | varchar(16) | USER, SYSTEM hoặc ANONYMOUS |
| actor_id | bigint FK User NULL | Bắt buộc khi USER, để NULL khi SYSTEM hoặc ANONYMOUS |
| actor_scope | varchar(48) | Phạm vi quyền tại thời điểm thao tác, không dùng để cấp lại quyền hiện tại |
| brand_id | bigint FK Brand NULL | Hãng bị tác động nếu xác định được, không suy từ giá trị tùy ý của client |
| action | varchar(64) | Mã ổn định như BRAND_VERIFIED, ACCESS_DENIED, OFFSET_AUTHORIZED, TASK_REQUEUED |
| target_type, target_ref | varchar(48), varchar(128) | Loại đối tượng và mã nguồn nghiệp vụ, theo danh sách cho phép |
| outcome | varchar(16) | APPLIED, DENIED, FAILED hoặc REVIEW |
| reason_code | varchar(64) NULL | Bắt buộc khi từ chối, chuyển rà soát, ghi lỗi hoặc can thiệp thủ công |
| evidence_ref | varchar(160) NULL | Mã chứng từ nội bộ, không lưu đường dẫn tải công khai hay tệp gốc |
| change_set | jsonb | Chỉ các trường được phép, ví dụ trạng thái trước/sau, phiên bản, phạm vi |
| task_id | bigint FK PendingTask NULL | Liên kết tác vụ nếu có |
| attempt_id | bigint FK TaskAttempt NULL | Liên kết lần thực hiện nếu có |
| occurred_at | timestamptz | Mốc phát sinh từ nguồn tin cậy; created_at là mốc tiếp nhận |

**Ba mã khác nhau:** event_ref định danh một bản ghi; correlation_ref nhóm nhiều hành động; action_key ngăn ghi nhận lại đúng một quyết định thành công. Không dùng chung correlation_ref để chặn mọi hành động trong đơn. Hai lần truy cập bị từ chối có thể là hai sự kiện riêng; áp dụng giới hạn tần suất để tránh làm đầy nhật ký.

Ví dụ thay quản trị hãng: ghi mã phân công cũ và mới, người duyệt, hãng, thời điểm, căn cứ và tác động đến auth_version. Không lưu mật khẩu, lời mời nguyên văn, mã xác thực hoặc cookie. Nếu ghi nhật ký bắt buộc thất bại thì giao dịch thay quyền cũng phải rollback.

**Giới hạn:** chỉ thêm mới ở lớp ứng dụng không đồng nghĩa chống sửa tuyệt đối bởi tài khoản quản trị cơ sở dữ liệu. Trong bản thử, tắt sửa và xóa qua giao diện vận hành. Nếu cần đính chính, thêm sự kiện mới kèm mã sự kiện cũ. Không tuyên bố nhật ký bất biến ở cấp hạ tầng.

### 3.2. PendingTask – core_pendingtask

Một dòng đại diện cho một tác động cần hoàn tất. Giữ cả dòng đã xong để tra cứu và chống tạo lặp trong thời gian lưu. Trạng thái hiện tại ở bảng này, lịch sử xử lý nằm trong TaskAttempt.

| Trường | Kiểu | Quy tắc |
|---|---|---|
| task_ref | uuid | UNIQUE, mã tra cứu tác vụ |
| task_key | varchar(180) | UNIQUE; xác định tác động cần làm, không thay khi chạy lại |
| task_type | varchar(64) | Tên thao tác đã đăng ký trong backend |
| source_type, source_ref | varchar(48), varchar(128) | Đối tượng gốc có thể tra cứu, ví dụ REFUND_ALLOCATION và mã 501 |
| source_version | varchar(40) NULL | Phiên bản nguồn nếu cùng đối tượng phát sinh nhiều lần hợp lệ |
| payload_version | smallint | Phiên bản định dạng tham số, từ 1 |
| payload | jsonb | Tham số tối thiểu theo từng loại; ưu tiên mã tham chiếu thay vì sao chép dữ liệu |
| payload_digest | char(64) | Dấu kiểm tra nội dung chuẩn hóa của lệnh; không gồm giờ thử lại hoặc số lần thử |
| correlation_ref | uuid | Liên hệ với luồng gốc |
| status | varchar(16) | PENDING, RUNNING, RETRY_WAIT, REVIEW, SUCCEEDED hoặc CANCELLED |
| attempt_count, max_attempts | integer | Số lần đã nhận việc và giới hạn chạy tự động; không âm và giới hạn lớn hơn 0 |
| next_run_at | timestamptz NULL | Bắt buộc khi PENDING hoặc RETRY_WAIT |
| lease_token | uuid NULL | Mã quyền xử lý tạm thời của lần chạy hiện tại; chỉ có khi RUNNING |
| lease_until | timestamptz NULL | Hạn quyền xử lý, đi cùng lease_token |
| assigned_to_id | bigint FK User NULL | Người xử lý hồ sơ REVIEW; không phải định danh tiến trình |
| review_due_at | timestamptz NULL | Mốc kiểm tra lại hồ sơ REVIEW, không tự chuyển thành thành công |
| last_error_code | varchar(64) NULL | Mã lỗi đã lọc, không chứa traceback hoặc nội dung bí mật |
| result_ref | varchar(128) NULL | Mã kết quả đã kiểm chứng, ví dụ mã FinanceEvent |
| updated_at, finished_at | timestamptz, timestamptz NULL | Chỉ SUCCEEDED và CANCELLED có finished_at |

Không cho phép client truyền tên hàm Python, câu SQL, đường dẫn tệp hoặc lệnh hệ điều hành. Backend ánh xạ task_type sang hàm xử lý có kiểm tra dữ liệu. Cặp source_type và source_ref không phải FK vật lý. Đổi lại việc tránh phụ thuộc vòng, mỗi hàm phải kiểm tra đối tượng gốc tồn tại, thuộc đúng phạm vi và vẫn hợp lệ. Nguồn không hợp lệ chuyển REVIEW, không đoán đối tượng thay thế.

Cùng task_key và cùng nội dung: trả dòng hiện có kể cả đã thành công. Cùng khóa khác nội dung: không ghi đè, lưu cảnh báo riêng và chặn thao tác mới. Không đổi SUCCEEDED về PENDING chỉ vì nhận lại sự kiện. Nghiệp vụ đính chính có chứng từ mới và khóa mới.

### 3.3. TaskAttempt – core_taskattempt

Một lần tiến trình nhận quyền xử lý. Đây là lần chạy kỹ thuật, không phải lần thu, hoàn hoặc chuyển tiền.

| Trường | Kiểu | Quy tắc |
|---|---|---|
| attempt_ref | uuid | UNIQUE, mã lần chạy |
| task_id | bigint FK PendingTask | UNIQUE(task_id, attempt_no) |
| attempt_no | integer | Dương, tăng dần dưới khóa tác vụ |
| lease_token | uuid | UNIQUE; trùng mã quyền của PendingTask khi lần này đang chạy |
| worker_ref | varchar(80) | Định danh tiến trình thử nghiệm, không dùng tên người đăng nhập máy |
| trigger_type | varchar(16) | INITIAL, RETRY, RECOVERY hoặc MANUAL |
| initiated_by_id | bigint FK User NULL | Người yêu cầu chạy thủ công; SYSTEM không gán tài khoản giả |
| status | varchar(20) | RUNNING, SUCCEEDED, RETRYABLE_ERROR, REVIEW, LEASE_EXPIRED hoặc CANCELLED |
| started_at, finished_at | timestamptz, timestamptz NULL | Chỉ RUNNING chưa có thời điểm kết thúc |
| error_code | varchar(64) NULL | Mã lỗi nội bộ an toàn |
| result_ref | varchar(128) NULL | Mã chứng từ đích nếu có |

UNIQUE có điều kiện trên task_id khi status = RUNNING. Kết thúc một lần chạy và cập nhật PendingTask trong cùng giao dịch. Không tái dùng số lần cũ. Khi được phép thử lại thủ công sau khi hết giới hạn, ghi quyết định duyệt và cấp thêm đúng số lượt được duyệt; không đặt attempt_count về 0.

## 4. Ba lớp chống xử lý trùng

| Lớp | Câu hỏi | Ví dụ khóa | Bảo vệ |
|---|---|---|---|
| Tiếp nhận | Đây có phải yêu cầu hoặc thông báo đã nhận? | Order.customer_id + request_key; PaymentEvent.source + event_ref | Không tạo thêm đơn hoặc nhận lại cùng thông báo |
| Điều phối | Tác động này đã được lên lịch chưa? | FINANCE_ADJUST:ALLOCATION:501 | Một việc cho đúng phân bổ |
| Nghiệp vụ đích | Tác động thực sự đã được ghi chưa? | Adjustment.allocation_id; FinanceEvent.source_key | Không ghi tiền lần hai dù công việc chạy lại |

Ví dụ hai thông báo khác mã cùng xác nhận một giao dịch hoàn. Chúng có thể tạo hai bản ghi bằng chứng hợp lệ nhưng không được tạo hai nghĩa vụ hay hai điều chỉnh cho cùng phân bổ. Nếu tác vụ cũ đã dọn khỏi Core, khóa duy nhất tại Finance vẫn ngăn ghi tiền trùng.

Không đề xuất bảng IdempotencyKey dùng chung trong giai đoạn này. Các module đã có khóa nghiệp vụ riêng; sao chép sang bảng chung sẽ tạo thêm hai nơi cần đồng bộ. Khi thiết kế API, chỉ bổ sung cơ chế dùng chung cho thao tác thật sự chưa có khóa nguồn.

## 5. Danh mục công việc và trách nhiệm

| Loại đề xuất | Khóa ổn định | Nguồn phải kiểm tra | Kết quả mong đợi |
|---|---|---|---|
| CHECK_PAYMENT | CHECK_PAYMENT:payment_ref | PaymentAttempt và MockOperation | Xác minh khoản thu cũ, không tạo lệnh thu khác |
| CHECK_REFUND | CHECK_REFUND:command_ref | RefundAttempt và giao dịch hoàn | Đối chiếu đúng lần hoàn chưa rõ |
| POST_SALE | POST_SALE:unit_id | OrderUnit, khoản thu được chấp nhận | Một sự kiện bán cân bằng cho chiếc |
| POST_SHIPPING | POST_SHIPPING:shipping_ref | ShippingCharge và giao dịch thu | Một sự kiện thu phí hợp lệ nếu có tiền |
| FINANCE_ADJUST | FINANCE_ADJUST:ALLOCATION:allocation_id | RefundAllocation, Refund, sự kiện gốc | Một Adjustment.APPLIED và sự kiện đảo tương ứng |
| CHECK_PAYOUT | CHECK_PAYOUT:command_ref | PayoutAttempt và MockTransfer | Xác nhận lần chuyển cũ, không phát lệnh mới |
| EXPIRE_CHECKOUT | EXPIRE_CHECKOUT:checkout_ref | Order, trạng thái thu, khoản giữ | Nhả đúng một lần nếu chắc chắn chưa thu, nếu không thì rà soát |
| REVIEW_RETURN | REVIEW_RETURN:return_unit_ref:version | ReturnUnit và quyết định gần nhất | Nhắc xử lý đúng phiên bản, không tự duyệt hoàn |
| CLEAN_DISCOVERY | CLEAN_DISCOVERY:cutoff_date:policy_version | Quy tắc lưu dữ liệu và mốc cố định | Dọn theo đợt, không ảnh hưởng dữ liệu giao dịch |

Các phần sau dấu hai chấm là giá trị định danh cụ thể, không phải chuỗi tên trường. Mỗi lệnh tra cứu chưa kết luận tiếp tục cùng tác vụ qua RETRY_WAIT hoặc REVIEW. Hành động mới có chứng từ mới dùng khóa mới. Không thêm số ngẫu nhiên hoặc thời điểm hiện tại vào khóa chỉ để vượt ràng buộc duy nhất.

**Không đưa vào hàng đợi:** xác minh quyền bán tại thời điểm truy cập, kiểm tra hợp đồng hết hạn, giữ tồn khi chốt, ghi nhận kết quả thu và chuyển khoản giữ thành bán, khóa trạng thái lúc hủy hoặc bàn giao. Đây là những thay đổi phải nhất quán ngay trong giao dịch nghiệp vụ. Core chỉ hỗ trợ công việc sau đó hoặc khôi phục khi có bằng chứng.

## 6. Vòng đời và phục hồi

```mermaid
stateDiagram-v2
    [*] --> PENDING
    PENDING --> RUNNING : Nhận việc
    RETRY_WAIT --> RUNNING : Đến lịch
    RUNNING --> SUCCEEDED : Đã kiểm chứng
    RUNNING --> RETRY_WAIT : Lỗi tạm thời an toàn
    RUNNING --> REVIEW : Chưa rõ hoặc hết lượt
    RETRY_WAIT --> REVIEW : Phát hiện sai lệch
    REVIEW --> PENDING : Duyệt xử lý lại
    REVIEW --> SUCCEEDED : Đối chiếu thấy đã xong
    REVIEW --> CANCELLED : Xác nhận không còn nghĩa vụ
    PENDING --> CANCELLED : Việc không còn cần thiết
```

### 6.1. Tạo việc bền vững cùng thay đổi gốc

1. Backend kiểm tra quyền, mã yêu cầu và trạng thái gốc trước khi ghi.
2. Trong cùng giao dịch PostgreSQL, cập nhật kết quả gốc, tạo PendingTask cần thiết và AuditEvent bắt buộc. Nếu tạo việc thất bại, rollback phần cập nhật nội bộ đi cùng.
3. Chỉ sau commit mới báo có việc cho tiến trình xử lý. Nếu tín hiệu bị mất, lần quét sau vẫn đọc được PendingTask. Không chỉ giữ việc cần làm trong RAM.
4. Nếu giao dịch bên mô phỏng đã thành công trước khi giao dịch nội bộ rollback, kết quả bên mô phỏng vẫn còn. Đọc lại đúng giao dịch cũ, không giả định tiền chưa chuyển.

Ví dụ một Refund có ba phân bổ. Khi xác nhận hoàn thành công, tạo ba việc FINANCE_ADJUST theo ba allocation_id. Không tạo một việc cho toàn bộ Order vì các chiếc có thể thuộc nhiều hãng và nhiều quyết định khác nhau. REVERSAL không có phân bổ hàng phải đi theo luồng khoản thu bất thường của Finance.

### 6.2. Nhận việc và kết thúc

- Trong giao dịch ngắn, chọn tác vụ đến hạn theo next_run_at rồi id, khóa dòng và bỏ qua dòng đang được tiến trình khác nhận. Kiểm tra lại trạng thái và giới hạn thử.
- Tăng attempt_count, cấp lease_token mới cùng thời hạn, tạo TaskAttempt RUNNING và commit. Chỉ nhận số việc có thể bắt đầu trước khi hết quyền.
- Tra nguồn, kiểm tra xem kết quả đích đã tồn tại đúng nội dung chưa. Nếu đã có thì ghi nhận kết quả cũ. Nếu chưa có, xử lý theo module đích với khóa nghiệp vụ ổn định.
- Với tác động chỉ nằm trong PostgreSQL, khóa các đối tượng nghiệp vụ theo thứ tự chung, sau đó kiểm tra lại tác vụ và mã quyền dưới khóa trước khi ghi. Ghi tác động, hoàn thành TaskAttempt và PendingTask cùng giao dịch. Không khóa tác vụ rồi chờ đơn trong khi luồng khác khóa đơn rồi chờ tác vụ.
- Không giữ khóa PostgreSQL trong lúc chờ nguồn mô phỏng. Sau khi có kết quả, kiểm tra lại nguồn, trạng thái, mã quyền và bằng chứng. Nếu mất quyền, không được ghi đè lần xử lý mới.

Mục tiêu là cho phép chạy lại công việc mà không lặp tác động. Khóa tạm thời chỉ ngăn hai tiến trình cùng sở hữu việc một cách hợp lệ; không tự ngăn tác động bên ngoài đã xảy ra trước khi mất kết nối.

### 6.3. Tiến trình dừng giữa chừng

```mermaid
flowchart TD
    A["Phát hiện RUNNING quá hạn"] --> B["Khóa tác vụ, xác minh mã quyền"]
    B --> C{"Lần cũ còn hiệu lực?"}
    C -->|Có| D["Không giành việc"]
    C -->|Không| E["Đóng lần cũ và thu hồi mã quyền"]
    E --> F{"Có thể thử lại an toàn?"}
    F -->|Có| G["Hẹn tra kết quả trước khi thực hiện"]
    F -->|Không| H["Chuyển REVIEW và chặn tác động mới"]
```

Khi thu hồi, đặt TaskAttempt cũ thành LEASE_EXPIRED, xóa mã quyền hiện tại và chuyển PendingTask sang RETRY_WAIT hoặc REVIEW trong cùng giao dịch. Tiến trình cũ quay lại phải thấy mã không còn khớp. Mọi công việc có thể làm thay đổi tiền mà chưa có bằng chứng cuối phải chuyển sang tra cứu hoặc rà soát, không phát lại lệnh chi.

### 6.4. Chính sách thử lại đề xuất cho bản thử

| Tình huống | Xử lý |
|---|---|
| Lỗi khóa tạm thời hoặc nguồn chỉ đọc chưa phản hồi | Thử lại có giới hạn, đọc trạng thái mới trước khi ghi |
| Thiếu sự kiện SALE vì công việc trước chưa xong | Hẹn lại, kiểm tra công việc nguồn; quá giới hạn chuyển REVIEW |
| Mất phản hồi sau thu, hoàn hoặc chuyển | Chỉ tra mã lệnh cũ. Không phát sinh lần tiền mới |
| Sai hãng, sai số tiền, trùng khóa khác nội dung | REVIEW ngay, không tự sửa dữ liệu |
| Hết quyền của người xử lý | Từ chối can thiệp, phân công lại; không tự hủy nghĩa vụ của khách |
| Đã có kết quả đích khớp | SUCCEEDED và lưu mã kết quả cũ |
| Không còn việc vì điều kiện nguồn đã thay đổi hợp lệ | Ghi căn cứ kết thúc; CANCELLED chỉ khi không còn nghĩa vụ |

Đề xuất mặc định tối đa 4 lần nhận việc gồm lần đầu và 3 lần thử lại sau 15 giây, 1 phút, 5 phút. Quyền xử lý thử 60 giây cho việc ngắn; công việc dài chia nhỏ hoặc gia hạn có kiểm tra mã quyền. Các mốc này là tham số thử, không phải thời hạn trả hàng, hết hạn giữ tồn hoặc cam kết xử lý khiếu nại. Khi chạy thủ công, tác vụ chỉ được xử lý từ lần quét kế tiếp sau mốc hẹn.

## 7. Nhật ký và quyền vận hành

### 7.1. Hành động cần truy vết

| Nghiệp vụ | Dữ liệu tối thiểu | Yêu cầu |
|---|---|---|
| Xác minh hãng, ký hoặc gia hạn | Hãng, hợp đồng, người duyệt, phiên bản và căn cứ | Không ghi nội dung hợp đồng, mã truy cập hoặc hồ sơ cá nhân |
| Thay quản trị hãng | Phân công cũ/mới, người thực hiện, thời điểm, trạng thái | Cùng giao dịch thu hồi và cấp quyền |
| Chặn và mở bán | Đối tượng, phạm vi, mã hồ sơ, hành động, lý do | Không gỡ một lý do rồi vô hiệu hóa lý do còn lại |
| Xử lý tranh chấp | Hồ sơ, mã quyết định, người tiếp quản | Diễn biến chi tiết vẫn thuộc DisputeEntry |
| Cho phép bù trừ | Hãng, dòng gốc, số tiền tối đa, căn cứ, người duyệt | Chỉ Finance tính và kiểm tra số được bù |
| Chạy lại hoặc đóng việc | Mã việc, lần xử lý, tình trạng trước/sau, người duyệt | Không can thiệp trực tiếp số dư hoặc chứng từ |
| Truy cập bị từ chối | Loại tài nguyên, phạm vi, thời điểm, mã lý do | Không ghi lại toàn bộ yêu cầu hoặc bí mật |

Thao tác thành công cần dấu vết bắt buộc phải lưu đồng thời với thay đổi gốc. Với truy cập bị từ chối hoặc giao dịch đã rollback, ghi sự kiện tối thiểu sau khi thoát giao dịch thất bại để không mất dấu vết. Nếu nhật ký từ chối không ghi được, vẫn từ chối truy cập và báo lỗi vận hành đã lọc.

### 7.2. Chặn bán vì nhiều nguyên nhân

Nếu SKU có hai khiếu nại đang hiệu lực, đóng một hồ sơ chưa cho phép mở bán. Dùng block_ref của SKU hoặc Product làm mã nhóm ổn định trong khi còn lệnh chặn. Ghi hành động liên kết và giải phóng từng căn cứ riêng. Kiểm tra hồ sơ nguồn, trạng thái hãng, StoreHold và hợp đồng trước khi gỡ. Với hãng, dùng StoreHold đã có thay vì tạo bảng Core trùng chức năng.

Không dùng cách “đọc sự kiện mới nhất” để cấp quyền bán. Nếu chưa xác định đủ căn cứ đang tồn tại, tiếp tục chặn và chuyển sàn kiểm tra. Tại 04.12.12 cần quyết định có phải bổ sung bảng liên kết lệnh chặn ở Catalog khi một mẫu có nhiều căn cứ độc lập hay không. Chưa cộng bảng đó vào thiết kế hiện tại.

### 7.3. Quyền bù trừ trong Finance

Ví dụ hãng B đã nhận 736.000 đồng, sau đó hàng được hoàn. Trước khi bù vào 900.000 đồng kỳ sau, Finance phải kiểm tra đúng hãng, đúng điều chỉnh gốc, chứng từ cho phép và số chưa sử dụng. Nếu đủ căn cứ, thực chuyển 164.000 đồng. Nếu không, hiển thị khoản cần thu hồi và chuyển người có quyền xem xét.

Dùng SettlementItem.authorization_event_id tham chiếu AuditEvent bằng FK bảo vệ lịch sử; bắt buộc khi khóa dòng RECOVERY. Khi duyệt phải khóa dòng công nợ, xác nhận không có liên kết hiệu lực khác và không có quyết định thu hồi quyền bù. Không lấy một dòng nhật ký chung làm bằng chứng duy nhất để tự trừ tiền. Quan hệ đã được ghi trong bản thiết kế Finance cùng gói; chưa triển khai trên DB.

### 7.4. Ma trận thao tác đề xuất

| Chủ thể | Được phép | Không được phép |
|---|---|---|
| Khách | Xem trạng thái nghiệp vụ của đơn mình qua API của module | Xem bảng Core, thử lại lệnh tài chính |
| Quản trị hãng | Xem hồ sơ và bảng kê thuộc hãng khi còn quyền | Xem nhật ký nội bộ, cấp quyền bù, chạy lại việc của sàn |
| Người vận hành được phân quyền | Xem mã lỗi đã lọc, phân công hoặc đề nghị chạy lại | Tự thay số tiền, biên nhận, trạng thái chuyển tiền |
| Người duyệt được phân quyền | Duyệt trường hợp ngoại lệ trong phạm vi và có chứng từ | Dùng quyền cũ sau khi đã bị thu hồi |
| Tiến trình hệ thống | Gọi hàm đã đăng ký cho công việc hợp lệ | Nhận lệnh tùy ý từ frontend |

Đây là nhóm quyền thao tác đề xuất, không tạo thêm loại tài khoản. Khi triển khai, đối chiếu với PERMISSION_MATRIX.md và kiểm tra quyền hiện tại ở backend. Với quyết định tài chính nhạy cảm, đề xuất người lập khác người duyệt; đồ án một người có thể trình diễn bằng hai tài khoản mô phỏng riêng.

## 8. Dữ liệu cần bảo vệ và vận hành tối giản

- Chỉ ghi trường thuộc danh sách cho phép. Không ghi SECRET_KEY, DB_PASSWORD, mật khẩu, mã OTP, token, cookie, mã lời mời, thông tin ngân hàng, số đo cơ thể, câu chat hoặc ảnh khiếu nại.
- Dấu kiểm tra nội dung dùng để phát hiện cùng khóa khác nội dung, không thay thế phân quyền, xác minh nguồn hay mã hóa. Không đưa dữ liệu bí mật vào bản ghi chỉ vì đã băm.
- Dùng session_ref riêng cho Discovery, không dùng khóa đăng nhập Django. Xoay khi đăng xuất hoặc đổi tài khoản. Không nối hành vi của hai người dùng chung máy. Không đưa mọi lượt xem vào AuditEvent.
- Core cung cấp quy tắc cấp mã phiên, giới hạn tần suất và việc dọn dữ liệu; Discovery vẫn quyết định điều kiện nhận sự kiện, thời hạn và nguồn dữ liệu. Mốc 30 ngày trong 04.12.10 là đề xuất cho đo lường, không áp dụng tự động cho nhật ký tài chính.
- Không xóa tác vụ đang chạy, chờ thử, REVIEW hoặc bằng chứng còn được tham chiếu. Khi chưa chốt thời gian lưu, không tự dọn nhật ký tài chính. Khi dọn dữ liệu thử, dùng đúng dataset_ref và kiểm tra số dòng trước khi xóa.
- API /api/v1/health/ hiện có chỉ nên phản ánh tình trạng dịch vụ ở mức đã xác định. Không công khai danh sách tác vụ, thông tin cấu hình, mã đơn hay lỗi nội bộ. API báo healthy không chứng minh mọi điều chỉnh đã hoàn tất.

**Vận hành trên máy cá nhân:** đề xuất một lệnh quản trị Django để quét việc đến hạn, một chế độ chỉ xem và một chế độ nhận việc theo lô nhỏ. Chạy thủ công trong buổi trình diễn; chưa cần tiến trình nền liên tục. Nếu không chạy lệnh, công việc vẫn lưu nhưng chưa được xử lý. Không để việc này làm hợp đồng hết hạn tiếp tục bán hoặc cho phép chi khoản đang chờ xác minh.

Bảng theo dõi nội bộ nên có số việc đến hạn, tuổi việc cũ nhất, số lần chạy quá hạn, hồ sơ REVIEW chưa phân công và số chênh lệch với nguồn. Tách số việc kỹ thuật khỏi số giao dịch tiền. Một khoản hoàn có ba phân bổ có thể tạo ba tác vụ chứ không phải ba khoản hoàn.

## 9. Ràng buộc và ví dụ phục hồi

| Mã | Nơi kiểm tra | Điều kiện |
|---|---|---|
| CR01 | DB | UNIQUE cho mã công khai, task_key, cặp task_id và attempt_no, mã quyền từng lần |
| CR02 | DB | Một lần RUNNING trên mỗi tác vụ; mã quyền và hạn chỉ có khi RUNNING |
| CR03 | DB | PENDING và RETRY_WAIT có lịch; trạng thái kết thúc có mốc kết thúc; số lần không âm |
| CR04 | DB | Actor USER có actor_id, các nguồn hệ thống và ẩn danh không mạo danh người dùng |
| CR05 | Dịch vụ | Cùng khóa phải khớp dấu nội dung; cùng loại công việc phải dùng đúng phiên bản tham số |
| CR06 | Dịch vụ | Người xử lý còn quyền, đúng hãng, đúng chứng từ; khóa tác vụ không thay thế quyền nghiệp vụ |
| CR07 | Dịch vụ | Chỉ lần chạy còn mã quyền hợp lệ được kết thúc việc; kiểm tra kết quả gốc trước khi thử |
| CR08 | Đối chiếu | Không có tác động tài chính thiếu chứng từ hoặc lặp vì tác vụ được chạy nhiều lần |

Chỉ mục dự kiến: PendingTask(next_run_at, id) cho PENDING và RETRY_WAIT; PendingTask(lease_until) cho RUNNING; PendingTask(review_due_at) cho REVIEW; AuditEvent(target_type, target_ref, occurred_at) và AuditEvent(correlation_ref). Đo trên dữ liệu thử trước khi thêm chỉ mục. Không coi ràng buộc một dòng là đủ để xác minh quan hệ nhiều bảng.

### 9.1. Hoàn khách đã xong, sổ chưa cập nhật

| Mốc | Trạng thái quan sát | Hành động đúng |
|---|---|---|
| T1 | Bộ mô phỏng hoàn 760.000 cho khách | Giữ mã giao dịch cũ |
| T2 | Refund SUCCEEDED, phân bổ 501, tác vụ PENDING | Đã có bằng chứng hoàn; chặn đối soát phần B chưa điều chỉnh |
| T3 | Lần 1 thiếu sự kiện bán gốc | RETRY_WAIT; kiểm tra việc ghi bán, không gửi lại hoàn |
| T4 | Sự kiện gốc đã có, lần 2 xử lý | Ghi một Adjustment và một sự kiện đảo |
| T5 | Thông báo hoàn gửi lặp | Đọc kết quả đã có, không tạo nghĩa vụ khác |

Đối chiếu: 736.000 + 64.000 = 760.000 + 40.000 = 800.000 đồng. Kết quả có hai lần chạy kỹ thuật, một khoản hoàn thành công, một điều chỉnh và không có biến động kho do Core tự tạo.

### 9.2. Tiến trình cũ quay lại

Tiến trình A nhận việc với mã L1 rồi dừng. Sau khi quyền hết hạn, hệ thống thu hồi L1 và đóng lần chạy cũ. B nhận L2, kiểm chứng và ghi kết quả. A hoạt động lại nhưng không thể dùng L1 để đổi việc từ SUCCEEDED thành FAILED. Nếu A từng gọi dịch vụ mô phỏng trước khi dừng, B tra cùng mã giao dịch thay vì tạo mã tiền mới.

### 9.3. Hết hạn giữ tồn khi chưa rõ đã thu

Tác vụ EXPIRE_CHECKOUT nhìn thấy PaymentAttempt.UNKNOWN. Không được suy luận hết hạn nghĩa là chưa thu. Giữ nguyên phần chờ, chặn giao và chuyển bước xác minh theo Payments. Khi chắc chắn chưa thu, module nghiệp vụ mới nhả đúng một lần. Khi phát hiện thu muộn không thể bán, lập nghĩa vụ hoàn ngoại lệ; không tự khôi phục đơn đã đóng.

## 10. Ca nghiệm thu dự kiến

| Mã | Kịch bản | Kết quả cần kiểm tra |
|---|---|---|
| CRT01 | Đổi quản trị hãng nhưng ghi nhật ký bắt buộc lỗi | Không ghi nửa giao dịch; quyền cũ và mới nhất quán |
| CRT02 | Hãng truy vấn dữ liệu hãng khác | Từ chối, có dấu vết tối thiểu, không lộ dữ liệu |
| CRT03 | Hai yêu cầu tạo cùng việc, cùng nội dung | Một PendingTask |
| CRT04 | Cùng khóa nhưng số tiền hoặc nguồn khác | Không ghi đè, tạo cảnh báo |
| CRT05 | Giao dịch nghiệp vụ rollback | Không còn tác vụ mồ côi từ giao dịch đó |
| CRT06 | Commit xong nhưng mất tín hiệu xử lý | Lần quét sau nhận được việc |
| CRT07 | Hai tiến trình cùng chọn một việc | Một TaskAttempt đang RUNNING |
| CRT08 | Tiến trình chết ngay sau khi nhận | Hết hạn được phát hiện; không bị treo vô thời hạn khi có quét |
| CRT09 | Tiến trình cũ quay lại sau khi đổi mã quyền | Không ghi đè kết quả mới |
| CRT10 | Điều chỉnh tài chính lỗi sau hoàn thành công | Thử lại phần sổ, không gọi hoàn lần hai |
| CRT11 | Ba phân bổ cùng một Refund | Ba tác vụ đích, không phải ba lần hoàn |
| CRT12 | Sự kiện tới trước sự kiện nguồn | Hẹn lại có giới hạn, không tự tạo số liệu |
| CRT13 | Hết lượt thử tự động | REVIEW, lưu lịch sử, không bỏ nghĩa vụ |
| CRT14 | Mất phản hồi chuyển tiền hãng | Tra lệnh cũ; không chuyển thêm |
| CRT15 | Đơn hết hạn khi trạng thái thu UNKNOWN | Không tự giao hoặc nhả phần giữ khi chưa có kết luận |
| CRT16 | Người vận hành mất quyền sau khi mở màn hình | Kiểm tra lại ngay khi thao tác, từ chối nếu đã mất quyền |
| CRT17 | Hai lý do chặn cùng SKU, gỡ một | Không mở bán khi còn căn cứ chặn |
| CRT18 | Bù trừ thiếu chứng từ hoặc sai hãng | Không trừ công nợ |
| CRT19 | Đăng xuất rồi người khác đăng nhập | Xoay mã phiên, không nối lịch sử Discovery |
| CRT20 | Tắt đo lường và dọn lô dữ liệu thử | Không xóa chứng từ tiền, hồ sơ đang xử lý hay dữ liệu ngoài lô |
| CRT21 | Nội dung lỗi chứa mật khẩu hoặc token giả lập | Không xuất hiện trong bảng Core và phản hồi công khai |
| CRT22 | Health trả healthy trong khi còn việc REVIEW | Màn hình vận hành vẫn hiển thị ngoại lệ |
| CRT23 | Chạy lại việc sau khi kết quả đích đã tồn tại | Xác minh đúng nội dung rồi kết thúc, không ghi lặp |
| CRT24 | Dừng tiến trình quét khi hợp đồng đến hạn | Kiểm tra trực tiếp theo thời gian vẫn chặn bán |

Khi triển khai, dùng hai kết nối PostgreSQL độc lập cho ca cạnh tranh. Mô phỏng dừng tiến trình ở các ranh giới commit, kiểm tra trạng thái sau khi chạy lại. Không dùng số dòng của TaskAttempt để suy ra số lần trả tiền. Đây là danh sách nghiệm thu, chưa phải kết quả thực thi.

## 11. Bàn giao sang 04.12.12 – ERD tổng thể

1. Rà soát tên thật của app và bảng. Tài liệu Inventory dùng chung app catalog; không suy ra số app Django bằng số tài liệu. Không đếm User, Brand, bảng hệ thống Django hay bảng liên kết tự sinh thêm lần nữa.
2. Chốt quan hệ tài khoản tùy chỉnh trước migration đầu tiên. Core phụ thuộc User và Brand; các module có thể tạo AuditEvent qua dịch vụ mà không nhất thiết có FK ngược. Với liên kết phê duyệt của Finance, cân nhắc migration bổ sung sau khi cả hai bảng tồn tại.
3. Rà soát quan hệ chặn nhiều căn cứ cho SKU hoặc Product, chứng từ quyền bù trừ và khóa duy nhất theo phạm vi. Không coi các đề xuất chưa ghép là đã được bảo đảm ở DB.
4. Chốt thứ tự khóa liên module, ranh giới giao dịch, quy tắc phục hồi và người chịu trách nhiệm từng công việc. Đối chiếu tài liệu kiến trúc, yêu cầu phi chức năng và ma trận phân quyền trước khi khóa thiết kế.
5. Phân loại bảng cần cho luồng đầu, bảng bổ trợ và bảng mô phỏng. Tổng thiết kế hiện tại là 69 + 3 = 72 bảng đề xuất; không yêu cầu triển khai cả 72 bảng cùng lúc.

Không chạy migrate chỉ để kiểm tra tài liệu. Bước kế tiếp là kiểm tra quan hệ và tính nhất quán của toàn bộ thiết kế trước khi chuyển sang API và lập trình.
