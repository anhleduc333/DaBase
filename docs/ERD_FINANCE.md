# DaBase | 04.12.09 – ERD tài chính, đối soát và chuyển tiền cho thương hiệu

**Trạng thái:** Thiết kế đề xuất cho đồ án, gồm 8 bảng trong app finance, trong đó có 1 bảng mô phỏng chuyển tiền. Dùng VND nguyên. Chưa tạo migration, chưa chạy kiểm thử cơ sở dữ liệu và không chuyển tiền thật. Đây là sổ quản trị nội bộ để giải thích số liệu của bản thử, không phải hệ thống kế toán pháp định.

Đọc cùng [Mô hình kinh doanh](BUSINESS_MODEL.md), [Yêu cầu chức năng](FUNCTIONAL_REQUIREMENTS.md), [Phân quyền](PERMISSION_MATRIX.md), [Giá và phí](ERD_PRICING.md), [Đơn hàng](ERD_CART_ORDERS.md), [Thanh toán](ERD_PAYMENTS.md) và [Giao nhận](ERD_FULFILLMENT.md). Phạm vi chính: FR-C09–C12, AT06–AT08.

## 1. Bốn câu hỏi không thể dùng chung một con số

Với chiếc áo giá bán 800.000 đồng, sàn tài trợ 40.000 đồng và thu phí 64.000 đồng, khách chuyển 760.000 đồng. Hãng có khoản dự kiến nhận 736.000 đồng. Chênh lệch 24.000 đồng là phí sàn sau trợ giá, chưa trừ phí thanh toán và giao hàng.

| Câu hỏi | Số tiền trong ví dụ | Ý nghĩa |
|---|---:|---|
| Bán được bao nhiêu tiền hàng? | 800.000 | Giá sau giảm của hãng, trước voucher sàn |
| Khách trả bao nhiêu cho hàng? | 760.000 | Không tính phí giao trong ví dụ |
| Sàn dự kiến phải trả hãng bao nhiêu? | 736.000 | Chưa chắc đủ điều kiện chuyển ngay |
| Phí sàn thực thu theo chính sách là bao nhiêu? | 64.000 | Không phải toàn bộ tiền khách chuyển và cũng chưa phải lợi nhuận |

Nếu khách trả chiếc áo, bốn số đều phải được giải thích từ giao dịch gốc. Không đổi dữ liệu đơn cũ thành 0. Ghi sự kiện mới đảo phần tương ứng; các chi phí đã phát sinh chỉ giảm khi có bằng chứng được hoàn lại.

## 2. Phạm vi và quyết định thiết kế

- **Đơn vị tiền hàng:** một OrderUnit. Mỗi chiếc có giá, phí, voucher và khoản phải trả hãng đã xác định. Không tính lại phí theo hợp đồng đang có hiệu lực hôm nay.
- **Đơn vị đối soát:** một hãng, một loại tiền, một kỳ. Một đơn tổng nhiều hãng có thể vào các kỳ khác nhau. Không dùng công nợ của A để bù khoản phải thu hồi từ B.
- **Thời điểm ghi:** ghi số bán dự kiến khi thu hợp lệ. Chỉ cho chuyển tiền khi từng chiếc đạt điều kiện giao, trả và tranh chấp. Ghi đã chuyển khi có kết quả thành công được xác minh.
- **Chi phí:** phí xử lý thanh toán theo giao dịch; phí vận chuyển theo kiện và chiều; phí phục vụ theo nguồn thực tế. Chưa biết khác với bằng 0.
- **Cách vận hành:** chạy đối soát thủ công bằng lệnh quản trị ở bản thử. Có thể dùng tuần làm khoảng báo cáo, nhưng không mặc định hợp đồng trả tiền hằng tuần. Không cần dịch vụ trả phí.
- **Giới hạn:** không chia một khoản phải trả thành nhiều lần chuyển thành công, không tự động khấu trừ tranh chấp chưa kết luận, không giữ số tài khoản ngân hàng thật. Chưa thiết kế thuế, tỷ giá hoặc quyết toán đa tiền tệ.

## 3. Sơ đồ quan hệ

### 3.1. Nguồn phát sinh và sổ quản trị

```mermaid
erDiagram
    ORDER_UNIT o|--o{ FINANCE_EVENT : "bán hoặc đảo hàng"
    REFUND_ALLOCATION ||--o| ADJUSTMENT : "yêu cầu điều chỉnh"
    FINANCE_EVENT ||--o{ ADJUSTMENT : "sự kiện gốc"
    ADJUSTMENT o|--o| FINANCE_EVENT : "kết quả điều chỉnh"
    COST_ITEM o|--o| FINANCE_EVENT : "chi phí đã xác minh"
    FINANCE_EVENT ||--|{ LEDGER_ENTRY : "các dòng cân bằng"
```

FinanceEvent lưu lý do ghi sổ, LedgerEntry lưu tác động bằng tiền. Một Adjustment có hai quan hệ khác nhau: tham chiếu sự kiện ban đầu và tạo tối đa một sự kiện điều chỉnh mới. Chỉ vẽ các khóa chính của luồng này. Các khoản thu bất thường không được gắn giả vào OrderUnit.

### 3.2. Chốt kỳ và chuyển tiền

```mermaid
erDiagram
    BRAND ||--o{ SETTLEMENT : "kỳ riêng từng hãng"
    SETTLEMENT ||--o{ SETTLEMENT_ITEM : "chi tiết"
    LEDGER_ENTRY ||--o{ SETTLEMENT_ITEM : "lịch sử chọn"
    SETTLEMENT ||--o{ PAYOUT_ATTEMPT : "các lần thử"
    PAYOUT_ATTEMPT ||--o| MOCK_TRANSFER : "lệnh mô phỏng"
    PAYOUT_ATTEMPT o|--o| FINANCE_EVENT : "chuyển thành công"
```

Một dòng sổ có thể xuất hiện trong lịch sử các bản nháp đã hủy nhưng chỉ có một liên kết đối soát còn hiệu lực. Không có bảng số dư sửa bằng tay. Số dư hãng được tổng hợp từ các dòng đã ghi, tách khỏi số tiền đang chờ chuyển.

## 4. Từ điển dữ liệu

Quy ước: mỗi bảng có id bigint PK và created_at timestamptz. Bảng thay đổi trạng thái có updated_at. NULL được ghi rõ. FK lịch sử dùng PROTECT. Mã công khai UUID không thay thế kiểm tra quyền. Trường tiền bigint, không dùng float. Thời điểm nghiệp vụ và thời điểm ghi nhận có thể khác nhau.

### 4.1. FinanceEvent – finance_financeevent

Mỗi tác động kinh tế đã ghi sổ có một khóa nguồn ổn định. Chỉ thêm mới; không sửa số tiền hoặc xóa sự kiện đã ghi.

| Trường | Kiểu | Ý nghĩa và ràng buộc |
|---|---|---|
| event_ref | uuid | UNIQUE, mã tra cứu |
| source_key | varchar(160) | UNIQUE, ghép loại nghiệp vụ với định danh nguồn thật |
| source_digest | char(64) | Dấu kiểm tra nội dung chuẩn hóa, kể cả tiền tệ và số tiền |
| kind | varchar(32) | SALE, SHIPPING_COLLECTED, GOODS_REVERSAL, SHIPPING_REVERSAL, COST, COST_RECOVERY, PAYOUT, EXCESS_RECEIPT hoặc EXCESS_RETURN |
| order_id | bigint FK Order NULL | Bắt buộc cho giao dịch khách; không gán một đơn giả cho chuyển tiền nhiều đơn |
| unit_id | bigint FK OrderUnit NULL | Bắt buộc cho SALE và GOODS_REVERSAL |
| shipping_charge_id | bigint FK ShippingCharge NULL | Chỉ phần phí giao khách chịu và khoản đảo tương ứng |
| operation_id | bigint FK MockOperation NULL | Chứng từ thu hoặc hoàn; nhiều chiếc có thể dùng chung một giao dịch |
| adjustment_id | bigint FK Adjustment NULL | UNIQUE khi có; chỉ sự kiện điều chỉnh |
| cost_item_id | bigint FK CostItem NULL | UNIQUE khi có; nguồn chi phí hoặc thu hồi |
| payout_attempt_id | bigint FK PayoutAttempt NULL | UNIQUE khi có; chỉ PAYOUT thành công |
| currency | varchar(3) | VND trong MVP |
| occurred_at, posted_at | timestamptz | Thời điểm nguồn phát sinh và thời điểm ghi sổ |

Ví dụ khóa: SALE:unit_id, GOODS_REVERSAL:allocation_id, SHIPPING_COLLECTED:shipping_ref, COST:cost_ref, PAYOUT:settlement_ref. Chuyển tiền dùng khóa của kỳ, không dùng mã lần thử làm khóa duy nhất chống chi hai lần. Bổ sung UNIQUE có điều kiện cho SALE theo unit_id và SHIPPING_COLLECTED theo shipping_charge_id. Không dựa vào mã sự kiện HTTP vì cùng một giao dịch có thể gửi nhiều thông báo.

### 4.2. LedgerEntry – finance_ledgerentry

Một dòng có một bên ghi và một số tiền dương. Cặp DEBIT/CREDIT trong tài liệu là quy ước kỹ thuật kiểm tra cân bằng. Không dùng dấu âm đồng thời với việc đảo bên ghi.

| Trường | Kiểu | Ý nghĩa và ràng buộc |
|---|---|---|
| event_id | bigint FK FinanceEvent | UNIQUE(event_id, line_no) |
| line_no | smallint | Dương, ổn định trong một sự kiện |
| account_code | varchar(32) | Nhóm quản trị quy định ở mục 5 |
| side | varchar(6) | DEBIT hoặc CREDIT |
| amount | bigint | Lớn hơn 0; bỏ dòng có giá trị 0 |
| brand_id | bigint FK Brand NULL | Bắt buộc cho BRAND_BALANCE; không gán một hãng bất kỳ cho chi phí chung |
| settlement_role | varchar(16) | NONE, EARNING hoặc RECOVERY |
| reverses_entry_id | bigint FK self NULL | Chỉ dòng gốc tương ứng khi đảo; không tham chiếu chính mình |

Một sự kiện có ít nhất hai dòng và tổng DEBIT bằng tổng CREDIT. FinanceEvent và tất cả LedgerEntry được ghi trong một giao dịch. Chỉ BRAND_BALANCE với EARNING hoặc RECOVERY được chọn vào kỳ. Dòng chi tiền PAYOUT làm giảm số dư hãng nhưng có role NONE, nếu không sẽ bị trừ thêm ở kỳ sau.

### 4.3. Adjustment – finance_adjustment

Một nhiệm vụ điều chỉnh theo từng phân bổ hoàn, bao gồm trường hợp tiền khách bằng 0 nhưng vẫn phải đảo phí và quyền lợi hãng.

| Trường | Kiểu | Ý nghĩa và ràng buộc |
|---|---|---|
| adjustment_ref | uuid | UNIQUE |
| allocation_id | bigint FK RefundAllocation | UNIQUE; một phân bổ chỉ được điều chỉnh một lần |
| original_event_id | bigint FK FinanceEvent | SALE hoặc SHIPPING_COLLECTED đúng nguồn |
| status | varchar(12) | PENDING hoặc APPLIED |
| handling | varchar(24) | UNDECIDED, OFFSET_UNPAID, RECOVER_PAID hoặc SHIPPING_ONLY |
| prior_item_id | bigint FK SettlementItem NULL | Dòng đã chốt có liên quan, bắt buộc khi thu hồi khoản đã chuyển |
| reason_code | varchar(48) | Hủy, trả, quyết định ngoại lệ hoặc hoàn phí giao |
| applied_at | timestamptz NULL | Chỉ có khi APPLIED |

Refund SUCCEEDED hoặc NO_TRANSFER hợp lệ mới tạo điều chỉnh hàng. Nếu sự kiện gốc chưa được ghi vì tác vụ trước đó lỗi, giữ PendingTask của Core, chặn đối soát nguồn liên quan và ghi lại sự kiện gốc trước. Khi đã có Adjustment, tìm sự kiện kết quả qua FinanceEvent.adjustment_id, không tạo FK ngược thứ hai.

### 4.4. CostItem – finance_costitem

Theo dõi khoản phát sinh thực tế trong mô phỏng và phần DaBase chịu. Chi phí hãng tự chịu không tự động bị trừ vào tiền hàng của hãng lần nữa.

| Trường | Kiểu | Ý nghĩa và ràng buộc |
|---|---|---|
| cost_ref, source_key | uuid, varchar(160) | Mỗi trường UNIQUE; khóa ổn định theo loại, chứng từ và thành phần |
| order_id | bigint FK Order | Đơn cần phân tích |
| brand_id | bigint FK Brand NULL | NULL cho khoản chung của đơn nhiều hãng |
| operation_id | bigint FK MockOperation NULL | Bắt buộc khi tính phí giao dịch thanh toán |
| shipment_id | bigint FK Shipment NULL | Bắt buộc với chi phí theo kiện |
| category | varchar(24) | PAYMENT_FEE, FORWARD, REVERSE hoặc SERVICE |
| kind | varchar(12) | CHARGE hoặc RECOVERY |
| original_cost_id | bigint FK self NULL | Bắt buộc riêng RECOVERY, tham chiếu CHARGE gốc |
| gross_amount | bigint NULL | Tổng chi phí thực tế; NULL khi chưa có số liệu |
| platform_amount | bigint NULL | Phần sàn thực chịu hoặc được thu hồi, từ 0 đến gross_amount |
| status | varchar(12) | UNCONFIRMED hoặc CONFIRMED |
| basis_ref | varchar(128) | Căn cứ mô phỏng, phiên bản quy tắc hoặc chứng từ |
| occurred_at | timestamptz | Ngày phát sinh |

Một khoản CONFIRMED phải có cả hai số tiền. Nếu platform_amount bằng 0, giữ dữ liệu phân tích nhưng không ghi sự kiện chi 0 đồng. Phần được tài trợ bằng phí giao khách đã trả không đồng thời tính là chi phí sàn. Phải xác định bên chịu trước khi chuyển từ UNCONFIRMED. Không dùng giá trị thiếu như số 0 để kết luận có lãi.

Một phí thanh toán cho một giao dịch, không nhân theo BrandOrder. Một khoản vận chuyển cho mỗi kiện, chiều và loại chứng từ. Giao lại có chi phí bổ sung cần mã chứng từ riêng và không được đồng thời tính cả tổng tích lũy lẫn phần tăng. Khi thu hồi chi phí, khóa dòng gốc và kiểm tra tổng thu hồi không vượt từng thành phần gốc. Không coi hoàn tiền hàng là hoàn phí thanh toán.

### 4.5. Settlement – finance_settlement

Một bảng kê cho một hãng trong một khoảng thời gian. Dữ liệu thử có thể lập kỳ theo tuần, thao tác thủ công.

| Trường | Kiểu | Ý nghĩa và ràng buộc |
|---|---|---|
| settlement_ref | uuid | UNIQUE; khóa nghiệp vụ của khoản chuyển |
| brand_id | bigint FK Brand | Phạm vi đối soát |
| currency | varchar(3) | VND |
| period_start, period_end | timestamptz | Khoảng báo cáo nửa mở, đầu nhỏ hơn cuối |
| cutoff_at | timestamptz | Mốc chốt dữ liệu, không trước period_end |
| status | varchar(20) | DRAFT, LOCKED, PAYING, REVIEW, PAID, NETTED hoặc VOID |
| earning_amount, recovery_amount | bigint | Tổng cộng và tổng giảm không âm của các dòng hiệu lực |
| net_amount | bigint | earning_amount − recovery_amount; không âm khi chốt theo chính sách MVP |
| prepared_by_id, approved_by_id | bigint FK User, bigint FK User NULL | Người lập và người duyệt |
| locked_at, closed_at | timestamptz NULL | Mốc khóa bảng kê và kết thúc |
| statement_digest | char(64) NULL | Dấu nội dung đã khóa gồm nguồn, tiền, hãng và kỳ |

UNIQUE có điều kiện theo hãng, tiền tệ và hai mốc kỳ khi không VOID. Kiểm tra thêm kỳ chồng lấn dưới khóa hãng. Không dùng ngày bán thuộc kỳ làm điều kiện duy nhất: khoản cũ qua hạn trả muộn phải được quét bù. Đề xuất chỉ một kỳ chưa hoàn tất mỗi hãng để giảm rủi ro khi thao tác thủ công.

Kỳ đã khóa không sửa số tiền. Kỳ chưa chi có thể hủy có dấu vết nếu chứng minh không có lệnh đang chạy, chưa rõ hoặc thành công. Khi phải lập lại, tạo bản mới và giữ bản VOID. Một kỳ PAID hay NETTED không được mở lại.

### 4.6. SettlementItem – finance_settlementitem

Liên kết dòng công nợ cụ thể với bảng kê. Không cộng tiền trực tiếp từ đơn tổng.

| Trường | Kiểu | Ý nghĩa và ràng buộc |
|---|---|---|
| settlement_id | bigint FK Settlement | UNIQUE cùng entry_id |
| entry_id | bigint FK LedgerEntry | Chỉ dòng công nợ đủ điều kiện của đúng hãng |
| authorization_event_id | bigint FK AuditEvent NULL | Bắt buộc khi khóa dòng RECOVERY, để trống với EARNING. Bảo vệ lịch sử, không xóa dây chuyền. |
| role | varchar(12) | EARNING hoặc RECOVERY, khớp dòng sổ |
| amount | bigint | Dương, bằng toàn bộ dòng được chọn |
| eligible_at | timestamptz | Mốc đạt điều kiện theo nguồn |
| released_at | timestamptz NULL | Chỉ có khi bảng kê VOID và chưa chi |

UNIQUE(entry_id) khi released_at IS NULL. Khi PAID hoặc NETTED vẫn giữ liên kết để không dùng lần hai. Hủy bản nháp phải nhả các liên kết trong cùng giao dịch. Không lấy số dư sau chuyển làm một dòng EARNING mới.

### 4.7. PayoutAttempt – finance_payoutattempt

Một lần thực hiện lệnh chuyển cho hãng. Phân biệt lỗi đã xác định với trường hợp chưa biết kết quả.

| Trường | Kiểu | Ý nghĩa và ràng buộc |
|---|---|---|
| settlement_id | bigint FK Settlement | UNIQUE cùng attempt_no |
| attempt_no | integer | Dương, tăng khi lần trước chắc chắn FAILED |
| command_ref | uuid | UNIQUE; giữ mã cũ khi tra cứu hoặc gửi lại cùng lần |
| amount | bigint | Bằng net_amount đã khóa, lớn hơn 0 |
| recipient_ref | uuid | Định danh bên nhận mô phỏng được duyệt cho đúng hãng |
| request_digest | char(64) | Dấu kiểm chứng hãng, kỳ, tiền, bên nhận và mã lệnh |
| status | varchar(16) | PROCESSING, UNKNOWN, REVIEW, FAILED hoặc SUCCEEDED |
| started_at, finished_at | timestamptz, timestamptz NULL | Kết thúc khi có kết luận |
| next_check_at, failure_code | timestamptz NULL, varchar(48) NULL | Mốc tra soát và lý do lỗi |

UNIQUE có điều kiện trên settlement_id cho tập PROCESSING, UNKNOWN, REVIEW, SUCCEEDED cộng lại. Chỉ có thể tạo lần mới sau FAILED chắc chắn không chuyển, với bảng kê vẫn hợp lệ. Nếu cần đổi bên nhận, không sửa lệnh cũ; dừng và xét lại trước khi lập bảng kê thay thế.

### 4.8. MockTransfer – finance_mocktransfer

Mô phỏng bên chuyển tiền độc lập với trạng thái mà DaBase nhìn thấy. Đây không phải bảng MockOperation của Payments: chuyển cho hãng không phải hoàn cho khách.

| Trường | Kiểu | Ý nghĩa và ràng buộc |
|---|---|---|
| transfer_ref | uuid | UNIQUE; biên nhận mô phỏng |
| attempt_id | bigint FK PayoutAttempt | UNIQUE, một kết quả nguồn cho một mã lệnh |
| command_ref | uuid | UNIQUE, khớp lần thực hiện |
| settlement_ref | uuid | Khóa chống chuyển hai lần ở phía mô phỏng |
| recipient_ref, amount, currency | uuid, bigint, varchar(3) | Đúng bên nhận, tiền dương và VND |
| result | varchar(12) | PROCESSING, FAILED hoặc SUCCEEDED |
| completed_at | timestamptz NULL | Có với kết quả cuối |

UNIQUE có điều kiện trên settlement_ref khi result là PROCESSING hoặc SUCCEEDED. Mã lệnh cũ trả kết quả cũ; nội dung khác cùng mã phải từ chối. Ghi giao dịch mô phỏng độc lập trước khi trả kết quả để thử mất phản hồi. Không triển khai cơ chế giả định thành công chỉ vì đã bấm nút.

## 5. Sổ cân bằng và quy tắc ghi tiền

### 5.1. Nhóm quản trị cố định

Dùng tập mã trong chương trình thay vì tạo bảng danh mục thứ chín ở MVP.

| Mã | Cách đọc |
|---|---|
| CASH_SIM | Dòng tiền thu, hoàn và chuyển hãng đã xác minh; tăng bên DEBIT |
| BRAND_BALANCE | Sàn còn phải trả hãng khi CREDIT lớn hơn DEBIT; chiều ngược là khoản cần thu hồi |
| COMMISSION | Phí sàn thực theo đơn sau các lần đảo; tăng bên CREDIT |
| VOUCHER | Phần voucher sàn tài trợ; tăng bên DEBIT |
| SHIPPING_CLEARING | Phí giao thu hộ chờ phân định, không phải hoa hồng |
| VARIABLE_COST | Chi phí biến đổi sàn chịu; tăng bên DEBIT |
| COST_CLEARING | Đối ứng chi phí đã ghi nhận, không giả định đã trả tiền thật |
| EXCESS_CLEARING | Khoản thu bất thường phải trả khách, không phải doanh số |

### 5.2. Mẫu sự kiện

| Nghiệp vụ | DEBIT | CREDIT |
|---|---|---|
| Bán một chiếc | CASH_SIM bằng tiền hàng khách trả; VOUCHER bằng trợ giá | BRAND_BALANCE bằng tiền hãng; COMMISSION bằng phí thực |
| Hoàn một chiếc | BRAND_BALANCE và COMMISSION đúng số gốc | CASH_SIM và VOUCHER đúng phần gốc |
| Thu phí giao của khách | CASH_SIM | SHIPPING_CLEARING |
| Hoàn phí giao được duyệt | SHIPPING_CLEARING | CASH_SIM |
| Chi phí sàn đã xác minh | VARIABLE_COST | COST_CLEARING |
| Thu hồi chi phí có chứng từ | COST_CLEARING | VARIABLE_COST |
| Chuyển tiền thành công cho hãng | BRAND_BALANCE | CASH_SIM |
| Thu thừa hoặc thu muộn không bán | CASH_SIM | EXCESS_CLEARING |
| Trả lại khoản thu bất thường | EXCESS_CLEARING | CASH_SIM |

Với giá bán G, voucher V và phí thực F, hai bên của SALE cùng bằng G vì (G − V) + V = (G − F) + F. Nếu khách trả 0 cho một chiếc thì bỏ dòng CASH_SIM tương ứng. Không bỏ quyền lợi hãng hoặc voucher. Không ghi thêm CASH_SIM toàn đơn sau khi đã ghi từng chiếc và từng phần phí giao.

SHIPPING_CLEARING và COST_CLEARING là khoản còn phải giải thích, không cộng vào lợi nhuận. MVP chưa xây quy trình chi cho nhà vận chuyển. Báo cáo phải hiển thị số chưa phân định, không gọi CASH_SIM là số dư ngân hàng hay tiền sàn được tự do sử dụng.

## 6. Điều chỉnh trước và sau khi chuyển hãng

### 6.1. Khi hoàn tiền cho khách

1. Khi tiếp nhận yêu cầu trả hoặc tranh chấp, chặn xét chuyển tiền đối với chiếc liên quan. Chưa ghi đảo chỉ vì khách gửi yêu cầu.
2. Khi Payments xác nhận SUCCEEDED hoặc NO_TRANSFER hợp lệ, ghi việc cần xử lý với khóa theo RefundAllocation. Giao dịch REVERSAL không có phân bổ hàng đi qua EXCESS_CLEARING.
3. Khóa nguồn, kiểm tra sự kiện bán hoặc thu phí gốc. Đối chiếu đúng hãng, chiếc, giá trị hoàn, loại tiền. Không dùng tỷ lệ hoa hồng hiện tại để tính ngược.
4. Ghi sự kiện đảo và các dòng sổ, đánh dấu Adjustment.APPLIED trong cùng giao dịch. Lỗi thì chỉ chạy lại công việc này, không yêu cầu Payments hoàn lần nữa.
5. Nếu hãng đã được chuyển tiền, ghi khoản cần thu hồi của chính hãng. Không sửa kỳ đã chốt, không tự rút tiền từ tài khoản của hãng.

### 6.2. Chọn đúng cách xử lý

| Trạng thái phần tiền hãng | Cách xử lý |
|---|---|
| Chưa vào kỳ | Ghép dòng bán và dòng đảo theo chiếc. Loại cả cặp đã triệt tiêu khỏi danh sách chuyển. Không tạo khoản thu hồi lần hai. |
| Đang ở DRAFT hoặc LOCKED, chắc chắn chưa phát lệnh | Hủy bảng kê có dấu vết, nhả liên kết, lập lại phần còn đủ điều kiện. |
| Đang PAYING hoặc UNKNOWN | Giữ bảng kê, ngừng lệnh mới. Ghi nhận hoàn khách độc lập. Chờ xác minh chuyển hãng để phân loại khoản đảo; không bỏ sót khoản hoàn trên báo cáo. |
| Đã PAID hoặc đã bù trừ trong NETTED | Giữ bảng kê cũ, xác lập khoản cần thu hồi có liên kết dòng cũ. Chỉ bù khi có căn cứ được duyệt. |
| Chỉ hoàn phí giao | Đảo phần phí thu hộ, không đảo thêm hoa hồng hoặc tiền hàng. |

Nếu chưa rõ kết quả chuyển hãng, Adjustment có thể PENDING với handling UNDECIDED. Phải liệt kê tiền đã hoàn bên Payments nhưng chưa ghi sổ như chênh lệch chờ xử lý, không công bố báo cáo đã khớp. Khi có kết luận chuyển, chọn đúng nhánh rồi áp dụng một lần. Trong thời gian này không mở kỳ mới của hãng.

### 6.3. Bù trừ không tạo chuyển tiền âm

Đề xuất MVP chỉ bù toàn bộ các khoản đã được phép, không bù một phần một dòng. Sắp xếp khoản cần thu hồi từ cũ đến mới. Nếu tổng khoản cần thu hồi được phép lớn hơn tiền đủ điều kiện, giữ các dòng chưa sử dụng của hãng cho lần rà soát tiếp theo; không tạo kỳ âm, không coi nợ đã xóa. Hiển thị riêng số còn phải thu hồi. Nếu chưa có quyền bù, chuyển người có quyền xem xét thay vì âm thầm khấu trừ.

Ví dụ B đã nhận 736.000 rồi khách được hoàn. Kỳ sau có 900.000 tiền hàng mới đủ điều kiện. Nếu được phép bù 736.000 thì chuyển 164.000. Nếu chỉ có 500.000, đề xuất tạm chờ chứ không tạo lệnh âm 236.000. Nếu đúng 736.000 thì chốt NETTED, lưu cả hai dòng, không gọi lệnh 0 đồng. Không ghi thêm sự kiện giảm số dư cho phần bù vì dòng đảo đã ghi giảm trước đó.

## 7. Quy trình đối soát và chuyển tiền

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> LOCKED : Duyệt bảng kê
    DRAFT --> VOID : Hủy bản nháp
    LOCKED --> VOID : Chắc chắn chưa chi
    LOCKED --> NETTED : Bù hết số phải trả
    LOCKED --> PAYING : Phát lệnh
    PAYING --> PAID : Xác minh thành công
    PAYING --> LOCKED : Chắc chắn chưa chi
    PAYING --> REVIEW : Chưa rõ kết quả
    REVIEW --> PAID : Có biên nhận hợp lệ
    REVIEW --> LOCKED : Xác nhận không chi
```

### 7.1. Lập bảng kê

- Chọn các dòng EARNING chưa dùng, có sự kiện thu hợp lệ, đã giao và return_deadline_at không muộn hơn cutoff_at. Không chỉ lọc theo ngày đặt hàng. Khoản ghi sổ sau mốc chốt để kỳ sau dù ngày phát sinh cũ.
- Loại chiếc đã hủy, đã trả, còn hồ sơ mở, điều chỉnh chờ hoặc chênh lệch liên quan. Không chặn hãng A chỉ vì hãng B trong cùng đơn có khiếu nại riêng. Nếu chính khoản thu chung chưa xác minh, chặn toàn bộ phần liên quan.
- Chọn RECOVERY của phần từng được thanh toán hoặc bù trừ và được phép thu hồi. Không chọn phần đã cấn với khoản bán chưa chi. Nếu thiếu bằng chứng, dừng để kiểm tra.
- Khóa và kiểm tra lại trước khi lập SettlementItem. Tính tổng từ các dòng, không từ số phía giao diện gửi lên. Không mở bảng kê rỗng. Tổng bằng 0 chỉ hợp lệ khi có hai phía bù nhau.
- Ngay trước khi khóa và trước khi gửi lệnh, kiểm tra lại điều kiện hiện tại. Một tranh chấp mở sau cutoff nhưng trước lúc gửi vẫn chặn chuyển. Lưu dấu kiểm tra của bảng kê.

### 7.2. Chuyển và phục hồi

1. Trong giao dịch ngắn, khóa bảng kê, kiểm tra số tiền dương và đích nhận. Tạo PayoutAttempt PROCESSING và đặt kỳ PAYING. Commit.
2. Gọi bộ mô phỏng bằng command_ref đã ghi. Không giữ khóa đơn khi chờ. Bộ mô phỏng ghi MockTransfer độc lập.
3. Tra cứu lại mã lệnh, kỳ, người nhận, loại tiền và số tiền. Thành công thì trong cùng giao dịch ghi PAYOUT, cập nhật lần thực hiện SUCCEEDED và kỳ PAID.
4. Nếu mất phản hồi, đặt UNKNOWN và kỳ REVIEW. Tra cứu cùng command_ref. Không tìm thấy bản ghi chưa đủ chứng minh thất bại; trước khi thử mã mới phải đảm bảo lệnh cũ không thể thành công muộn.
5. Nếu nguồn đã chuyển nhưng bước ghi sổ lỗi, chạy lại bước 3. Nếu nguồn chắc chắn không chi, kết thúc lần cũ FAILED và xét lại bảng kê. Không chuyển lại một kỳ đã PAID.

Số dư hãng = tổng CREDIT của BRAND_BALANCE − tổng DEBIT của BRAND_BALANCE. Đối chiếu số đầu kỳ + tiền hàng phát sinh − tiền hãng bị đảo − tiền thực chuyển = số cuối kỳ. Không trừ thêm số đã khóa nhưng chưa chi. Cần hiển thị riêng phần chưa đến hạn, bị chặn, đang chờ chuyển, đã chuyển và cần thu hồi.

## 8. Báo cáo quản trị

### 8.1. Chỉ tiêu và đơn vị tính

| Chỉ tiêu | Cách tính trong MVP |
|---|---|
| Giá trị hàng bán gốc | Tổng giá bán sau giảm của hãng trên các chiếc đã thu hợp lệ, không gồm phí giao |
| Giá trị hàng bán sau hoàn | Giá trị gốc trừ giá bán gốc của các chiếc đã đảo |
| Tiền hàng khách thực trả sau hoàn | Giá trị hàng sau hoàn trừ voucher còn hiệu lực |
| Hoa hồng sau điều chỉnh | CREDIT trừ DEBIT của COMMISSION |
| Voucher sàn thực dùng | DEBIT trừ CREDIT của VOUCHER |
| Chi phí sàn thực chịu | DEBIT trừ CREDIT của VARIABLE_COST, tách theo loại |
| Lãi đóng góp | Hoa hồng sau điều chỉnh − voucher thực dùng − chi phí biến đổi sàn chịu |
| Tỷ lệ phí thực | Hoa hồng sau điều chỉnh chia giá trị hàng sau hoàn; mẫu số 0 hiển thị không áp dụng |

Phí thực đã giảm do ưu đãi hãng thì không trừ ưu đãi lần nữa. Không tính voucher sàn thêm lần thứ hai trong chi phí biến đổi. Không trừ tiền chuyển cho hãng khỏi hoa hồng vì hoa hồng đã là phần phí tách riêng. Lãi đóng góp chưa trừ toàn bộ chi phí cố định, không phải lợi nhuận ròng.

### 8.2. So sánh đơn một hãng và nhiều hãng

Phân nhóm bằng số hãng trong đơn gốc khi thu thành công. Đơn A+B sau khi trả B vẫn nằm trong nhóm nhiều hãng vì chi phí hai kiện đã phát sinh. Tổng hợp riêng theo Order trước khi nối các bảng nhiều dòng. So sánh số đơn, số kiện mỗi đơn, tỷ lệ trả theo chiếc, tỷ lệ đơn có hoàn, lãi đóng góp bình quân và tỷ lệ đơn âm. Không bỏ đơn hoàn hết khỏi mẫu.

Chi phí thanh toán chung không nhân theo hãng. Nếu cần phân tích đóng góp từng hãng, phân bổ chi phí chung theo tỷ trọng tiền khách trả của từng hãng gồm phí giao, chia VND nguyên bằng phần dư lớn nhất và dùng brand_order_ref để phá hòa. Nếu mẫu số bằng 0, để khoản chưa phân bổ. Đây là phép phân tích, không làm thay đổi công nợ. Chi phí trực tiếp của kiện giữ đúng hãng. Không cộng đồng thời dòng gốc và phần phân bổ.

Phân biệt báo cáo theo posted_at của kỳ và báo cáo theo nhóm đơn gốc cập nhật đến ngày xem. Báo cáo kỳ đã khóa không đổi; báo cáo hiệu quả đơn gốc có thể thay đổi sau hoàn. Nếu có chi phí chưa rõ hoặc điều chỉnh đang chờ, ghi “Tạm tính” và số bản ghi thiếu. Không kết luận mô hình nào tốt hơn chỉ từ một đơn minh họa.

## 9. Ví dụ đối chiếu bằng VND

### 9.1. K1 – Hai hãng, hoàn toàn bộ B

Phí chuẩn 8%, voucher sàn 100.000, khách không trả phí giao. Giả định phí thanh toán 38.000, hỗ trợ hai kiện 60.000 và chi phí phục vụ 20.000 không thu hồi. Đây là số thử từ BUSINESS_MODEL, không phải báo giá dịch vụ.

| Khoản | A | B | Tổng ban đầu | Sau hoàn B |
|---|---:|---:|---:|---:|
| Giá trị hàng | 1.200.000 | 800.000 | 2.000.000 | 1.200.000 |
| Voucher | 60.000 | 40.000 | 100.000 | 60.000 |
| Khách trả tiền hàng | 1.140.000 | 760.000 | 1.900.000 | 1.140.000 |
| Hoa hồng | 96.000 | 64.000 | 160.000 | 96.000 |
| Hãng được hưởng từ hàng | 1.104.000 | 736.000 | 1.840.000 | 1.104.000 |

- Trước hoàn: 160.000 − 100.000 − 38.000 − 60.000 − 20.000 = **−58.000**.
- Sau hoàn B: 96.000 − 60.000 − 38.000 − 60.000 − 20.000 = **−82.000**.
- Phần giảm thêm là 24.000, bằng phí B mất đi 64.000 trừ trợ giá B được đảo 40.000. Không phải lỗ thêm toàn bộ 760.000 khách nhận lại.
- Nếu sàn chịu thêm 25.000 chiều về thì kết quả thành **−107.000**. Nếu hãng chịu toàn bộ khoản này, kết quả của sàn vẫn là −82.000.

Kiểm tra sự kiện đảo B: DEBIT khoản hãng 736.000 + phí 64.000 = CREDIT tiền trả khách 760.000 + voucher 40.000. Hai bên cùng 800.000. Nếu B đã nhận tiền trước khi hoàn, dòng công nợ B chuyển sang cần thu hồi 736.000; không yêu cầu A bù.

### 9.2. K2 – Hoàn lẻ và làm tròn

Ba áo 100.000, voucher chia 3.334, 3.333, 3.333. Mỗi áo phí 8.000, hãng hưởng 92.000. Trả chiếc thứ hai: đảo phí 8.000 và tiền hãng 92.000; hoàn khách 96.667, đảo voucher 3.333. Hai bên đều 100.000. Hoàn đủ ba chiếc: khách nhận 290.000, đảo phí 24.000, đảo tiền hãng 276.000, đảo voucher 10.000. Không chia lại sau mỗi lần trả.

### 9.3. K3 – Ưu đãi phí chạm trần

Đơn con 200.000, phí chuẩn 16.000. Hãng chỉ còn 1.000 hạn mức giảm thì phí thực là 15.000, khoản hãng 185.000. Khi hoàn, đảo đúng 15.000, không đảo 12.000 theo mức 6% hay 16.000 theo mức 8%. Không tự khôi phục suất ưu đãi đã sử dụng.

### 9.4. K4 – Khoản thu thừa

Đơn 500.000 nhận hai giao dịch thu thực sự khác nhau. Chỉ ghi một lần bán, khoản thừa 500.000 ghi EXCESS_RECEIPT. Sau khi trả khoản thừa, EXCESS_CLEARING bằng 0. Không tạo thêm hoa hồng, tiền hãng hoặc chi phí voucher. Nếu chỉ nhận hai thông báo cùng biên nhận thì không phát sinh EXCESS_RECEIPT.

## 10. Toàn vẹn, phân quyền và vận hành

| Mã | Nơi kiểm tra | Quy tắc |
|---|---|---|
| FN01 | DB | Khóa duy nhất theo nguồn kinh tế, dòng sự kiện, phân bổ hoàn và khóa lệnh |
| FN02 | DB | Tiền dòng dương, tập mã và trạng thái hợp lệ, số thực chịu không vượt chi phí gốc |
| FN03 | DB | Một liên kết kỳ còn hiệu lực mỗi dòng, một lần chuyển đang mở hoặc thành công mỗi kỳ |
| FN04 | Dịch vụ | Mỗi sự kiện cân bằng, các dòng cùng tiền tệ và đúng hãng; không ghi một nửa sự kiện |
| FN05 | Dịch vụ | Tổng các chiếc cộng phí giao bằng khoản thu được chấp nhận; hoàn khớp phân bổ nguồn |
| FN06 | Dịch vụ | Khóa và xác minh lại hạn trả, hồ sơ mở, điều chỉnh và trạng thái chi ngay trước chuyển |
| FN07 | Dịch vụ | Tách hoàn khách khỏi chuyển hãng, không chuyển âm hoặc gửi lại khi chưa rõ kết quả |
| FN08 | Đối chiếu | Báo cáo đơn lệch tiền, việc chờ, phí chưa rõ, khoản thu hồi và biên nhận không khớp |

Khóa theo thứ tự chung của các module trước khi ghi Finance. Với nhiều đơn, sắp xếp id, không khóa kỳ rồi quay lại lấy khóa đơn nếu luồng hoàn đang làm ngược lại. Đọc danh sách ứng viên trước, khóa theo thứ tự thống nhất, kiểm tra lại phiên bản và trạng thái, rồi ghi. Khi lập hai kỳ cho cùng hãng, dùng khóa chung của hãng để kiểm tra kỳ chồng lấn kể cả khi chưa có dòng kỳ nào. Thứ tự khóa toàn dự án cần thống nhất tại 04.12.12.

- **Khách:** chỉ xem phần tiền mình đã trả và được hoàn, không thấy công nợ, phí nội bộ hay lãi của hãng.
- **Hãng:** chỉ xem dòng đơn, chính sách phí, quyền lợi, khoản điều chỉnh và kỳ của mình. Không được tự đánh dấu đã chuyển hoặc xem dữ liệu hãng khác.
- **Sàn:** kiểm tra riêng quyền lập, duyệt, chạy chuyển và xử lý sai lệch. Đề xuất dùng hai tài khoản thử để minh họa tách quyền; một người có thể vận hành hai vai trò trong đồ án. Ghi nhật ký từng bước.
- **Hệ thống:** nếu cùng source_key khác nội dung, dừng và ghi ngoại lệ, không sửa dữ liệu cũ. Nếu nội dung trùng, trả kết quả đã có. Không ghi dữ liệu ngân hàng thật vào nhật ký.

Chỉ mục đề xuất: FinanceEvent(order_id, posted_at), LedgerEntry(brand_id, settlement_role), Adjustment(status, created_at), Settlement(brand_id, status), PayoutAttempt(status, next_check_at). Ưu tiên khóa duy nhất cần thiết; đo trước khi bổ sung chỉ mục báo cáo.

## 11. Ca nghiệm thu dự kiến

| Mã | Tình huống | Kết quả cần kiểm tra |
|---|---|---|
| FNT01 | Thu một lần cho hai hãng | Tiền hàng và phí giao cộng đúng biên nhận, không ghi thu lần hai |
| FNT02 | Gửi hai thông báo cho cùng giao dịch | Một sự kiện bán mỗi chiếc |
| FNT03 | Cùng khóa nguồn, số tiền khác | Báo sai lệch, không ghi đè |
| FNT04 | Ghi thiếu một dòng đối ứng | Rollback cả sự kiện |
| FNT05 | Hoàn B trong K1 trước chi hãng | Không trả B, không thu hồi trùng; A giữ nguyên |
| FNT06 | Hoàn B sau khi chuyển tiền | Kỳ cũ bất biến, khoản phải thu hồi 736.000 |
| FNT07 | Hoàn đã xong nhưng Finance lỗi | Chỉ chạy lại phần sổ thiếu, không hoàn lần nữa |
| FNT08 | Hoàn khi chuyển hãng UNKNOWN | Không chi mới, hiển thị chênh lệch chờ xác minh |
| FNT09 | K2 trả từng chiếc | Tổng hoàn 290.000, đảo phí 24.000 |
| FNT10 | K3 chạm trần ưu đãi | Đảo 15.000, không tái cấp suất |
| FNT11 | Một giao dịch, hai hãng, hai kiện | Một phí thanh toán, hai chi phí kiện |
| FNT12 | Phí vận chuyển chưa xác định | Kết quả tạm tính, không thay bằng 0 |
| FNT13 | K1 sau hoàn, chi phí không thu hồi | Lãi đóng góp âm 82.000 trước phí chiều về |
| FNT14 | Quá hạn trả nhưng đang tranh chấp | Giữ đúng chiếc, không loại hãng khác vô cớ |
| FNT15 | Đơn cũ đến hạn sau khi kỳ trước khóa | Quét bù ở kỳ sau, không bỏ sót |
| FNT16 | Hai phiên cùng chọn một dòng | Một liên kết hiệu lực |
| FNT17 | Khiếu nại mở sau khi lập nháp | Ngăn chuyển, lập lại khi cần |
| FNT18 | Mất phản hồi sau chuyển thành công | Tra lệnh cũ, đúng một PAYOUT |
| FNT19 | Chuyển FAILED chắc chắn rồi thử lại | Hai lần thử, tối đa một lần chi |
| FNT20 | Khoản thu hồi bằng khoản mới | NETTED, không chuyển 0 đồng |
| FNT21 | Khoản thu hồi lớn hơn khoản mới | Không chi âm, không xóa phần thiếu |
| FNT22 | Hãng A truy vấn bảng kê B | Từ chối cả API danh sách và chi tiết |
| FNT23 | Khách trả 0 cho một chiếc do voucher | Không chuyển 0, vẫn đảo đúng phí và tiền hãng |
| FNT24 | K4 thu thừa được trả lại | EXCESS_CLEARING về 0, chỉ một lần bán |

Các ca trên là tiêu chí nghiệm thu. Khi lập trình, dùng hai kết nối PostgreSQL cho tình huống đồng thời; kiểm tra cả dữ liệu sau commit, số sự kiện, số lệnh và biên nhận. Chưa coi việc kiểm tra số học ví dụ là kiểm thử backend.

## 12. Các điểm cần chốt khi ghép ERD

1. Đối chiếu quyền bù trừ, lịch chuyển và bên chịu phí theo hợp đồng mô phỏng. Chưa có quy tắc thì không tự thu hồi hoặc tự quy chi phí cho một bên.
2. Chốt cơ chế lưu người duyệt và bằng chứng bù trừ, nhật ký ngoại lệ, PendingTask và khóa chống chạy lại tại 04.12.11. Trước khi có bằng chứng quyền bù trừ, chỉ hiển thị khoản cần thu hồi.
3. Tại 04.12.12, tạo các bảng theo thứ tự tránh vòng FK: các nguồn Orders, Payments, Fulfillment trước; FinanceEvent có thể thêm FK tùy chọn đến Adjustment sau khi tạo hai bảng. Kiểm tra lại thứ tự khóa giữa điều chỉnh, xét tranh chấp và chuyển hãng.
4. Khi làm báo cáo, ưu tiên ba màn hình: bảng kê hãng, danh sách sai lệch và hiệu quả đơn một hãng so với nhiều hãng. Tách số mô phỏng khỏi số đã kiểm thử. Không cần dựng thêm các bảng tổng hợp trước khi có dữ liệu đo hiệu năng.

## 13. Căn cứ bù trừ khi chốt kỳ

Kiểm tra AuditEvent.action = OFFSET_AUTHORIZED, outcome = APPLIED, đúng hãng, đúng dòng gốc, chứng từ hợp lệ và số tiền đã duyệt. Khóa dòng công nợ trước khi xác minh liên kết còn hiệu lực và quyền bù chưa bị thu hồi. Không coi chỉ có FK là đủ điều kiện. Nếu thiếu căn cứ, giữ khoản cần thu hồi để rà soát. Không tự động bù. Kiểm tra cả khi khóa bảng kê và trước khi phát lệnh.
