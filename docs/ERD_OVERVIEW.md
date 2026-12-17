# DaBase | 04.12.12 – ERD tổng thể và kế hoạch tạo cơ sở dữ liệu

**Kết luận rà soát:** 11 tài liệu ERD mô tả 72 bảng có tên riêng, thuộc 10 app Django dự kiến. Inventory nằm trong catalog. Giữ 72 bảng làm bản thiết kế tham chiếu, không triển khai tất cả trong lần đầu. Hai bảng MockOperation và MockTransfer phục vụ mô phỏng; không cộng thêm bảng hệ thống Django, bảng quyền tự sinh hay đề xuất chưa duyệt.

**Mức kiểm chứng:** rà soát tài liệu và thứ tự phụ thuộc, chưa kiểm tra model, DDL, migration hay dữ liệu thực. Bản đồng bộ đề xuất ngày 18/12/2026, xem mục 10 để biết các quyết định cần duyệt.

## 1. Phạm vi và nguồn dữ liệu

| Tài liệu | App dự kiến | Số bảng | Nguồn dữ liệu chính |
|---|---|---:|---|
| [01 – Tài khoản](ERD_ACCOUNTS.md) | accounts | 3 | Danh tính, hồ sơ khách, địa chỉ |
| [02 – Hãng](ERD_BRANDS.md) | brands | 7 | Hợp đồng, quyền quản trị và đình chỉ |
| [03 – Danh mục](ERD_CATALOG.md) | catalog | 8 | Nhóm hợp đồng, mẫu và thuộc tính |
| [04 – Tồn kho](ERD_INVENTORY.md) | catalog | 9 | Màu, cỡ, SKU, số dư, giữ và biến động kho |
| [05 – Giá](ERD_PRICING.md) | pricing | 7 | Giá công khai, phân khúc, phí và ngân sách |
| [06 – Giỏ và đơn](ERD_CART_ORDERS.md) | orders | 8 | Lựa chọn mua, chốt đơn và dữ liệu từng chiếc |
| [07 – Thu và hoàn](ERD_PAYMENTS.md) | payments | 7 | Biên nhận, ngoại lệ và nghĩa vụ hoàn |
| [08 – Giao nhận](ERD_FULFILLMENT.md) | fulfillment | 9 | Cước gốc, kiện thực tế, hậu mãi |
| [09 – Tài chính](ERD_FINANCE.md) | finance | 8 | Sổ quản trị, chi phí và thanh toán hãng |
| [10 – Khám phá](ERD_DISCOVERY_AI.md) | discovery | 3 | Danh sách gợi ý, thứ hạng và tương tác |
| [11 – Core](ERD_CORE.md) | core | 3 | Dấu vết và phục hồi |
| **Tổng** | **10 app** | **72** | **70 bảng nghiệp vụ và hỗ trợ, 2 bảng mô phỏng** |

Đọc cùng [Phạm vi MVP](MVP_SCOPE.md), [Yêu cầu chức năng](FUNCTIONAL_REQUIREMENTS.md) và [Mô hình kinh doanh](BUSINESS_MODEL.md). Đơn vị đếm là tên bảng vật lý duy nhất, không phải số hình chữ nhật lặp lại trong sơ đồ.

## 2. Bản đồ toàn hệ thống

Mũi tên thể hiện dữ liệu được cung cấp cho bên sử dụng, không phải danh sách FK hay thứ tự migration. Core ghi dấu vết cho nhiều module; sơ đồ chỉ vẽ những đường chính.

```mermaid
flowchart TD
    A["Accounts"] --> B["Brands"]
    B --> C["Catalog và Inventory"]
    C --> P["Pricing"]
    C --> D["Discovery"]
    P --> D
    A --> O["Orders"]
    C --> O
    P --> O
    O --> T["Payments"]
    O --> F["Fulfillment"]
    F -->|Căn cứ hoàn| T
    T -->|Xác nhận thu| F
    T --> N["Finance"]
    F --> N
    T --> K["Core"]
    K -->|Việc cần phục hồi| N
```

Thay vì đặt 72 bảng vào một hình khó đọc, các sơ đồ sau chia theo câu hỏi nghiệp vụ. Mục 4 cung cấp danh sách tra cứu đủ 72 bảng. Tên trên sơ đồ là nhãn logic; CUSTOMER_ORDER là Order.

### 2.1. Ai có quyền bán mặt hàng này?

```mermaid
erDiagram
    USER ||--o{ BRAND_MEMBERSHIP : "được phân công"
    BRAND ||--o{ BRAND_MEMBERSHIP : "lịch sử quản trị"
    BRAND ||--o{ BRAND_CONTRACT : "ký"
    BRAND_CONTRACT ||--o{ BRAND_CONTRACT_SCOPE : "phạm vi"
    BRAND ||--o| STORE : "gian hàng"
    STORE ||--o{ STORE_HOLD : "căn cứ chặn"
    BRAND ||--o{ PRODUCT : "sở hữu"
    CATEGORY ||--o{ PRODUCT : "phân loại"
    CONTRACT_GROUP o|--o{ CATEGORY : "nhóm hàng"
    PRODUCT ||--o{ SKU : "biến thể"
```

BrandContractScope.category_code phải khớp ContractGroup.code của danh mục lá. Đây là kiểm tra bằng mã trong thiết kế ban đầu, không phải đường FK vật lý. Hợp đồng đã ký nhưng chưa đến hạn không cho phép bán. Một hãng có thể có nhiều phân công lịch sử, tối đa một quản trị đang hoạt động. Khóa tài khoản và đình chỉ gian hàng là hai thao tác khác nhau.

### 2.2. Khách đã mua biến thể nào và theo giá nào?

```mermaid
erDiagram
    CART ||--o{ CART_LINE : "lựa chọn"
    SKU ||--o{ CART_LINE : "biến thể"
    CART ||--o| CUSTOMER_ORDER : "chốt một lần"
    CUSTOMER_ORDER ||--|| ORDER_ADDRESS : "địa chỉ lúc chốt"
    CUSTOMER_ORDER ||--|{ BRAND_ORDER : "tách theo hãng"
    BRAND_ORDER ||--|{ ORDER_LINE : "dòng hàng"
    SKU ||--o{ ORDER_LINE : "được mua"
    SKU_PRICE ||--o{ ORDER_LINE : "bản giá"
    ORDER_LINE ||--|{ ORDER_UNIT : "từng chiếc"
    BRAND_ORDER ||--|{ SHIPPING_CHARGE : "báo phí gốc"
    SHIPPING_CHARGE ||--|{ ORDER_UNIT : "phần được báo phí"
```

Đề xuất mỗi đơn con có ít nhất một phần báo phí, cả khi giao miễn phí. Mỗi chiếc thuộc một phần phí gốc, không nhất thiết một kiện thực tế duy nhất suốt vòng đời. Giỏ không giữ hàng. Đơn lưu giá đã chốt, không đọc giá hiện tại để tính hoàn.

### 2.3. Chiếc nào đã giao, chiếc nào được hoàn?

```mermaid
erDiagram
    BRAND_ORDER ||--o{ SHIPMENT : "kiện"
    SHIPMENT ||--o{ SHIPMENT_UNIT : "đóng gói"
    ORDER_UNIT ||--o{ SHIPMENT_UNIT : "lịch sử"
    SHIPMENT ||--o{ SHIPMENT_EVENT : "hành trình"
    ORDER_UNIT ||--o{ CANCELLATION : "trước bàn giao"
    ORDER_UNIT ||--o{ RETURN_UNIT : "sau bàn giao"
    RETURN_REQUEST ||--|{ RETURN_UNIT : "xét từng chiếc"
    RETURN_UNIT ||--o| RETURN_INSPECTION : "kiểm nhận"
    ORDER_UNIT o|--o| REFUND_ALLOCATION : "phần tiền hàng"
    REFUND ||--o{ REFUND_ALLOCATION : "phân bổ"
    REFUND ||--o{ REFUND_ATTEMPT : "lần thực hiện"
```

GOODS dùng đúng một nguồn được duyệt: Cancellation hoặc ReturnUnit. SHIPPING dùng ShippingCharge, không dùng OrderUnit. REVERSAL cho khoản thu bất thường không được tạo phân bổ hàng. Duyệt trả, hoàn tiền và nhập lại kho là ba kết luận độc lập.

### 2.4. Khoản nào đã được ghi sổ và chuyển cho hãng?

```mermaid
erDiagram
    REFUND_ALLOCATION ||--o| ADJUSTMENT : "điều chỉnh"
    FINANCE_EVENT ||--o{ ADJUSTMENT : "nguồn gốc"
    ADJUSTMENT o|--o| FINANCE_EVENT : "sự kiện đảo"
    FINANCE_EVENT ||--|{ LEDGER_ENTRY : "dòng sổ"
    LEDGER_ENTRY ||--o{ SETTLEMENT_ITEM : "lịch sử chọn"
    SETTLEMENT ||--o{ SETTLEMENT_ITEM : "bảng kê"
    SETTLEMENT ||--o{ PAYOUT_ATTEMPT : "lần chuyển"
    PAYOUT_ATTEMPT ||--o| MOCK_TRANSFER : "biên nhận thử"
```

Một dòng sổ có thể từng thuộc bản nháp đã hủy nhưng chỉ có tối đa một liên kết đối soát hiệu lực. Hai quan hệ FinanceEvent và Adjustment có vai trò khác nhau: một sự kiện bán trước đó và một sự kiện đảo phát sinh sau.

## 3. Các quyết định cần thống nhất trước khi viết model

| Mã | Điểm phát hiện | Phương án đề xuất và nơi cần cập nhật |
|---|---|---|
| R01 | Accounts dùng hồ sơ khách làm chủ địa chỉ, Orders dùng User làm chủ giỏ | Giữ hai quan hệ. Đối chiếu Address.customer_id = CustomerProfile.user_id = Order.customer_id và tài khoản đủ quyền. Không thêm bản sao danh tính. |
| R02 | Brands dùng mã phạm vi và chính sách, không FK ngược | Giữ category_code → ContractGroup.code và fee_policy_key → FeePolicyVersion.policy_key ở dịch vụ; cấm tái sử dụng mã. Kiểm tra khi ký, mở bán và chốt đơn. |
| R03 | SKU lưu brand_id dù Product đã xác định hãng | Giữ để kiểm soát mã SKU trong hãng; đề xuất UNIQUE Product(id, brand_id) cùng FK ghép SKU(product_id, brand_id). Trước khi có ràng buộc thật, kiểm tra ở dịch vụ và truy vấn tìm sai lệch. |
| R04 | Pricing mô tả chính sách theo đơn con, Orders cho phép một hãng có nhiều hợp đồng | OrderLine.contract_id và fee_policy_id là bắt buộc. BrandOrder chỉ điền giá trị chung nếu tất cả dòng đồng nhất; ngược lại NULL. Không tạo hai đơn con chỉ vì hai hợp đồng. |
| R05 | Orders giữ shipping_quote; Fulfillment thêm ShippingCharge | Giữ JSON làm bản chụp, dùng ShippingCharge làm nguồn phân bổ. Thêm OrderUnit.shipping_charge_id. Tổng các phần phí theo hãng phải khớp bản chụp; đóng lại kiện không thu thêm. |
| R06 | Payments để hai mã UUID của Fulfillment chờ xác định | Đề xuất FK theo cột UNIQUE: RefundAllocation.return_unit_ref → ReturnUnit.return_unit_ref và shipping_ref → ShippingCharge.shipping_ref. Giữ tên cột vật lý, không sinh cột trùng. |
| R07 | Inventory và Pricing liên kết bằng checkout_ref | Chốt một UUID ở Order, duy nhất trên Order. Nhiều StockReservation và BudgetHold được dùng chung mã này. Không đặt UNIQUE đơn cột ở hai bảng con. Kiểm tra không mồ côi sau commit. |
| R08 | Finance thiếu điểm nối chứng từ phê duyệt bù trừ | Đề xuất SettlementItem.authorization_event_id nullable → AuditEvent.id, bắt buộc với RECOVERY khi chốt. Kiểm tra hãng, hạn mức, quyết định còn hiệu lực và chống sử dụng lại khoản gốc. |
| R09 | Nhiều hồ sơ có thể chặn cùng mẫu hoặc SKU, nhưng chỉ có một block_ref | MVP dùng mã nhóm và kiểm tra mọi căn cứ đang mở. Nếu không thể liệt kê đầy đủ căn cứ độc lập, tiếp tục chặn; trước khi bật gỡ tự động phải bổ sung liên kết rõ ràng. Chưa tính thêm bảng. |
| R10 | Đơn vị có thể được voucher bù hết nhưng PaymentAttempt yêu cầu tiền dương | Chặn chốt tổng đơn bằng 0 ở MVP; cho phép chiếc 0 đồng trong đơn dương. Khi hoàn chiếc đó dùng NO_TRANSFER, vẫn xử lý phần sổ đúng nguồn. |
| R11 | Hết hạn trong lúc chưa rõ kết quả thu | Chỉ nhả chắc chắn khi chưa thu hoặc đã kết luận không thực hiện bán và ghi nghĩa vụ hoàn nếu cần. UNKNOWN không đồng nghĩa FAILED. |
| R12 | Discovery có ba bảng đo lường nhưng chưa có bảng hội thoại | Không thêm bảng số đo, ảnh cơ thể hay vector ở bước này. Tư vấn theo phiên và thiết kế Agent ở 04.14 là phần khác với đo CTR. |

R05, R06 và R08 là các đường nối đề xuất đã đưa vào ma trận dưới đây, không phải bằng chứng đã được tạo trong mã nguồn. R03 bổ sung ràng buộc trên quan hệ có sẵn. Khi thông qua, đồng bộ lại các file chuyên đề trước khi tạo migration tương ứng.

## 4. Ma trận 72 bảng theo một thứ tự tạo khả thi

Cột cuối liệt kê **model đích**, không phải số cột khóa ngoại. Nhiều FK tới User hoặc cùng một bảng chỉ hiện tên một lần. Ký hiệu (sau) cạnh tên đích nghĩa là thêm FK đó sau khi cả hai bảng đã tồn tại. Tham chiếu chính mình là quan hệ nội bảng. Không đưa mã liên kết logic, trường JSON hoặc bảng Django mặc định vào cột này.

| STT | Model | Bảng PostgreSQL dự kiến | Đích FK và quan hệ bổ sung |
|---:|---|---|---|
| 01 | User | `accounts_user` | — |
| 02 | CustomerProfile | `accounts_customerprofile` | User |
| 03 | Address | `accounts_address` | CustomerProfile |
| 04 | Brand | `brands_brand` | User |
| 05 | BrandContract | `brands_brandcontract` | Brand, User |
| 06 | BrandContractScope | `brands_brandcontractscope` | BrandContract |
| 07 | Store | `brands_store` | Brand |
| 08 | BrandInvitation | `brands_brandinvitation` | Brand, User |
| 09 | BrandMembership | `brands_brandmembership` | Brand, BrandInvitation, User |
| 10 | StoreHold | `brands_storehold` | Store, User |
| 11 | PendingTask | `core_pendingtask` | User |
| 12 | TaskAttempt | `core_taskattempt` | PendingTask, User |
| 13 | AuditEvent | `core_auditevent` | Brand, PendingTask, TaskAttempt, User |
| 14 | ContractGroup | `catalog_contractgroup` | — |
| 15 | Category | `catalog_category` | Category, ContractGroup |
| 16 | FeePolicyVersion | `pricing_feepolicyversion` | — |
| 17 | BrandBenefit | `pricing_brandbenefit` | Brand, FeePolicyVersion |
| 18 | Product | `catalog_product` | Brand, Category |
| 19 | ProductImage | `catalog_productimage` | Product |
| 20 | Attribute | `catalog_attribute` | — |
| 21 | AttributeOption | `catalog_attributeoption` | Attribute |
| 22 | CategoryAttribute | `catalog_categoryattribute` | Attribute, Category |
| 23 | ProductOption | `catalog_productoption` | AttributeOption, Product |
| 24 | Color | `catalog_color` | — |
| 25 | SizeChart | `catalog_sizechart` | Brand, Category |
| 26 | SizeOption | `catalog_sizeoption` | SizeChart |
| 27 | SizeMeasurement | `catalog_sizemeasurement` | SizeOption |
| 28 | SKU | `catalog_sku` | Brand, Color, Product, SizeOption |
| 29 | SKUImage | `catalog_skuimage` | ProductImage, SKU |
| 30 | StockBalance | `catalog_stockbalance` | SKU |
| 31 | StockReservation | `catalog_stockreservation` | SKU |
| 32 | StockMovement | `catalog_stockmovement` | SKU, StockReservation, User |
| 33 | SKUPrice | `pricing_skuprice` | SKU, User |
| 34 | BrandPromotion | `pricing_brandpromotion` | SKUPrice, User |
| 35 | SegmentPolicy | `pricing_segmentpolicy` | ContractGroup |
| 36 | Voucher | `pricing_voucher` | — |
| 37 | BudgetHold | `pricing_budgethold` | BrandBenefit, User, Voucher |
| 38 | Cart | `orders_cart` | User |
| 39 | CartLine | `orders_cartline` | Cart, SKU |
| 40 | Order | `orders_order` | Cart, User, Voucher |
| 41 | OrderAddress | `orders_orderaddress` | Order |
| 42 | BrandOrder | `orders_brandorder` | Brand, BrandContract, FeePolicyVersion, Order |
| 43 | OrderLine | `orders_orderline` | BrandContract, BrandOrder, BrandPromotion, FeePolicyVersion, SKU, SKUPrice, SizeChart |
| 44 | ShippingCharge | `fulfillment_shippingcharge` | BrandOrder, User |
| 45 | OrderUnit | `orders_orderunit` | OrderLine, ShippingCharge |
| 46 | Cancellation | `orders_cancellation` | OrderUnit, User |
| 47 | PaymentAttempt | `payments_paymentattempt` | MockOperation (sau), Order |
| 48 | MockOperation | `payments_mockoperation` | MockOperation, PaymentAttempt, RefundAttempt (sau) |
| 49 | PaymentEvent | `payments_paymentevent` | MockOperation |
| 50 | PaymentReview | `payments_paymentreview` | MockOperation, PaymentAttempt, RefundAttempt (sau), User |
| 51 | Shipment | `fulfillment_shipment` | BrandOrder, ReturnRequest (sau) |
| 52 | ShipmentUnit | `fulfillment_shipmentunit` | OrderUnit, ReturnUnit (sau), Shipment |
| 53 | ShipmentEvent | `fulfillment_shipmentevent` | Shipment, User |
| 54 | ReturnRequest | `fulfillment_returnrequest` | BrandOrder, Shipment, User |
| 55 | ReturnUnit | `fulfillment_returnunit` | OrderUnit, ReturnRequest, ShipmentUnit, User |
| 56 | ReturnInspection | `fulfillment_returninspection` | ReturnUnit, Shipment, StockMovement, User |
| 57 | Dispute | `fulfillment_dispute` | OrderUnit, ReturnUnit, Shipment, User |
| 58 | DisputeEntry | `fulfillment_disputeentry` | Dispute, User |
| 59 | Refund | `payments_refund` | MockOperation, PaymentReview |
| 60 | RefundAttempt | `payments_refundattempt` | Refund |
| 61 | RefundAllocation | `payments_refundallocation` | BrandOrder, Cancellation, OrderUnit, Refund, ReturnUnit, ShippingCharge |
| 62 | CostItem | `finance_costitem` | Brand, CostItem, MockOperation, Order, Shipment |
| 63 | Settlement | `finance_settlement` | Brand, User |
| 64 | PayoutAttempt | `finance_payoutattempt` | Settlement |
| 65 | MockTransfer | `finance_mocktransfer` | PayoutAttempt |
| 66 | FinanceEvent | `finance_financeevent` | Adjustment (sau), CostItem, MockOperation, Order, OrderUnit, PayoutAttempt, ShippingCharge |
| 67 | LedgerEntry | `finance_ledgerentry` | Brand, FinanceEvent, LedgerEntry |
| 68 | SettlementItem | `finance_settlementitem` | AuditEvent, LedgerEntry, Settlement |
| 69 | Adjustment | `finance_adjustment` | FinanceEvent, RefundAllocation, SettlementItem |
| 70 | RecommendationRun | `discovery_recommendationrun` | Product, SKU |
| 71 | RecommendationItem | `discovery_recommendationitem` | Product, RecommendationRun, SKU |
| 72 | DiscoveryEvent | `discovery_discoveryevent` | Product, RecommendationItem, SKU |

**Khóa chính:** mặc định id bigint tự sinh. Ba ngoại lệ sử dụng khóa chính đồng thời là khóa ngoại: CustomerProfile.user_id → User.id, StockBalance.sku_id → SKU.id và OrderAddress.order_id → Order.id. Không thêm id thứ hai cho ba bảng này. Khóa chính dùng chung bảo đảm tối đa một bản ghi con, không bảo đảm tự có bản ghi con. Dịch vụ phải tạo địa chỉ chốt và số dư kho khi cần.

## 5. Xử lý phụ thuộc vòng

Một vòng ở mức bảng không bắt buộc phải bỏ quan hệ. Có thể tạo bảng trước rồi thêm trường tham chiếu tùy chọn ở bước sau. Sáu trường dưới đây đều cho phép NULL theo luồng nghiệp vụ; không dùng giá trị giả để vượt kiểm tra.

| Trường thêm sau | Khi nào thêm | Vì sao |
|---|---|---|
| PaymentAttempt.accepted_charge_id → MockOperation | Sau bảng 48 | Lần thu được tạo trước khi có biên nhận |
| MockOperation.refund_attempt_id → RefundAttempt | Sau khi có RefundAttempt | RefundAttempt phụ thuộc Refund, còn Refund cần khoản thu gốc từ MockOperation |
| PaymentReview.refund_attempt_id → RefundAttempt | Sau khi có RefundAttempt | Refund có thể tham chiếu PaymentReview, không bắt Review chờ bảng lần hoàn lúc khởi tạo |
| Shipment.return_request_id → ReturnRequest | Sau khi có ReturnRequest | Yêu cầu hoàn về lại tham chiếu kiện đi ban đầu |
| ShipmentUnit.return_unit_id → ReturnUnit | Sau khi có ReturnUnit | Chiếc trả tham chiếu dòng kiện đi ban đầu |
| FinanceEvent.adjustment_id → Adjustment | Sau bảng 69 | Adjustment cần sự kiện gốc và có thể cần dòng kỳ cũ; sự kiện đảo mới cần Adjustment |

Các CHECK và UNIQUE phụ thuộc trường thêm sau phải được tạo sau trường tương ứng. Trong khoảng chưa đủ ràng buộc, chưa bật luồng sử dụng các trường đó. Các quan hệ tự tham chiếu Category.parent_id, MockOperation.original_charge_id, LedgerEntry.reverses_entry_id và CostItem.original_cost_id không đòi hỏi bảng mới. Cấm tự trỏ và kiểm tra chu trình nhiều cấp theo từng nghiệp vụ.

**Vòng giữa app khác vòng giữa bảng:** orders tạo tới BrandOrder và OrderLine trước. fulfillment tạo riêng ShippingCharge dựa trên BrandOrder. Sau đó orders mới thêm OrderUnit với FK bắt buộc sang ShippingCharge, rồi Cancellation. Không đặt toàn bộ orders và fulfillment vào hai migration đầu tiên phụ thuộc lẫn nhau. Tương tự, tách phần thu cơ bản khỏi phân bổ hoàn cần ReturnUnit. Đây là thứ tự logic, chưa phải tên và số migration thực.

## 6. Chuẩn hóa và toàn vẹn

| Khía cạnh | Nhận xét | Biện pháp |
|---|---|---|
| Dữ liệu lặp | Màu, cỡ, ảnh, phạm vi, dòng đơn và từng chiếc đã tách bảng | Không lưu danh sách SKU trong chuỗi hoặc dùng JSON thay dòng giao dịch |
| Quan hệ nhiều–nhiều | CategoryAttribute, ProductOption, SKUImage, ShipmentUnit và SettlementItem có ý nghĩa riêng | Khóa theo đúng cặp và trạng thái, không tạo thêm bảng nối tự sinh cho chính quan hệ đó |
| Dư thừa có chủ đích | SKU.brand_id, ShipmentUnit.direction, trạng thái hiện tại và các tổng đơn | Xác định nguồn chuẩn, kiểm tra khi ghi và đối chiếu lại; không sửa độc lập hai bản |
| Dữ liệu lịch sử | OrderAddress, giá, phí, voucher, phiên bản và báo giá | Giữ nguyên tại chốt, không thay theo địa chỉ hoặc giá mới |
| Liên kết mềm | checkout_ref, mã chính sách, tham chiếu nguồn Core | Có bộ kiểm tra tìm mã không khớp; không gọi chúng là FK nếu DB chưa ràng buộc |
| Đối chiếu tiền | Tổng tiền đơn, phần hãng, hoa hồng và sổ có quan hệ tính toán | Kiểm tra ở giao dịch dịch vụ; không giả định CHECK một dòng kiểm được tổng nhiều bảng |

Không kết luận toàn bộ schema đạt 3NF chỉ từ tên bảng và sơ đồ. Cần rà soát phụ thuộc hàm trên DDL cuối, nhất là trường lặp để lọc theo hãng và dữ liệu tổng hợp. Giữ bản chụp đúng thời điểm khác với lưu hai giá trị hiện hành mà không biết giá trị nào đúng.

### 6.1. Các bất biến cần kiểm tra trước khi commit giao dịch

- Một giỏ ACTIVE mỗi khách; một Order trên một giỏ đã chốt; một BrandOrder trên mỗi cặp đơn và hãng; số OrderUnit đúng quantity. Hai yêu cầu mua đồng thời không được cùng sử dụng chiếc cuối.
- Tồn bán được = on_hand − reserved, với 0 ≤ reserved ≤ on_hand. HOLD tăng phần giữ; SALE giảm cả tồn và phần giữ; RELEASE chỉ giảm phần giữ. Không áp dụng cả SALE và RELEASE cho cùng khoản.
- Một khoản giữ ngân sách thuộc đúng một nguồn. Ưu đãi hãng không tự cộng dồn với voucher sàn. Phí tính từ giá sau giảm của hãng, không từ tiền sau voucher. Một đơn con không tiêu hao nhiều suất chỉ vì có nhiều dòng.
- Tổng tiền hàng khách trả từng chiếc cộng phí giao = Order.total_due. Tổng khoản hoàn đã lập không vượt biên nhận thu gốc, kể cả nghĩa vụ thất bại đang chờ thử lại. Không sửa total_due sau hoàn.
- Mỗi chiếc chỉ có tối đa một liên kết vận chuyển hiệu lực trên mỗi chiều. Một đơn vị được hoàn tiền hàng tối đa một lần; không nhập kho chỉ vì đã hoàn.
- Mỗi FinanceEvent cân bằng DEBIT và CREDIT. Không đưa cùng LedgerEntry vào hai bảng kê còn hiệu lực. Khi kỳ trước đã chuyển, tạo điều chỉnh mới, không sửa kỳ cũ.
- Mọi tác động lặp được bảo vệ bằng khóa đầu vào, khóa công việc và khóa đích. Tác vụ kỹ thuật chạy hai lần không có nghĩa được chi hai lần.

### 6.2. Đối chiếu số học bằng dữ liệu thử

| Ca | Dữ liệu | Kết quả bắt buộc |
|---|---|---|
| Hai hãng | A 1.200.000, B 800.000; voucher 100.000; phí chuẩn 8%; phí giao 0 | Khách trả 1.900.000; hãng hưởng 1.840.000; hoa hồng 160.000 |
| Hoàn B | B được chia 40.000 voucher | Hoàn 760.000; đảo 736.000 tiền hãng và 64.000 phí. A không đổi |
| Chi phí không thu hồi | Phí thanh toán 38.000, giao 60.000, phục vụ 20.000 | Lãi đóng góp trước hoàn −58.000; sau hoàn B −82.000, chưa tính chiều về |
| Ba chiếc | 3 × 100.000, voucher 10.000 | Khách trả 96.666 + 96.667 + 96.667 = 290.000; trả chiếc số 2 đúng 96.667 |
| Trần phí | Hàng 200.000, phí chuẩn 16.000, còn được giảm 1.000 | Phí thực 15.000, hãng 185.000; không tính lại theo 6% khi hoàn |
| Thu hồi sau chuyển | B có khoản mới 900.000 và được phép bù 736.000 | Chuyển 164.000; không trừ vào A |

Đây là số thử đối chiếu giữa các tài liệu. Không dùng chúng làm bằng chứng mô hình kinh doanh có lãi hay hệ thống thanh toán đã chạy thành công.

## 7. Kế hoạch triển khai cho một người

| Đợt kỹ thuật | Bảng ở mục 4 | Số mới | Điểm kiểm tra |
|---|---:|---:|---|
| 1. Danh tính và nền tảng quyền bán | 01–17 | 17 | Tạo tài khoản, phân quyền, hợp đồng và chính sách. Chưa tuyên bố mở bán khi chưa có SKU hợp lệ |
| 2. Danh mục, tồn, giá, giỏ và thu mô phỏng | 18–50 | 33 | Hoàn tất kiểm tra quyền bán bằng SKU mẫu; chốt hai hãng, giữ tồn, thu và kiểm tra lỗi |
| 3. Giao nhận, hoàn và tài chính | 51–69 | 19 | Trả một phần, đối chiếu phí, kiểm soát lặp và chuyển hãng mô phỏng |
| 4. Gợi ý và đo lường | 70–72 | 3 | Xếp hạng, dự phòng, lọc cùng SKU và đo tương tác |
| **Tổng** | **01–72** | **72** | **Các đợt chỉ để chia nhỏ việc, không phải bốn migration lớn** |

**Lát cắt đầu tiên chỉ cần 3 model Accounts.** Chốt username, email liên hệ và loại tài khoản trước. Đặt AUTH_USER_MODEL trỏ accounts.User và tạo User ở migration đầu của accounts. Đối chiếu trước tình trạng migration và schema thật; không giả định database vẫn rỗng theo lần kiểm tra cũ. Không xóa DB hoặc sửa lịch sử migration để ép khớp sơ đồ.

Sau đó tách đợt 2 thành các nhóm nhỏ: 18–32 danh mục và tồn, 33–37 giá bán và ngân sách, 38–46 giỏ và đơn, 47–50 thu cơ bản. Nếu cần kiểm tra việc mở bán sớm, chuẩn bị dữ liệu mẫu cho SKU, giá và tồn trước khi nghiệm thu mốc A. Không bật bán thực khi chưa có đường xử lý thu muộn và hoàn ngoại lệ. Đợt 4 có thể làm song song về mặt phụ thuộc sau khi có danh mục và giá, nhưng báo cáo trả hàng cần đợt 3.

**Tối ưu phạm vi:** chưa thêm bảng hồ sơ AI, bảng số dư sửa tay, bảng sự kiện chung thứ hai hoặc dịch vụ hàng đợi riêng. Không gộp PaymentAttempt với RefundAttempt, ShippingCharge với Shipment, hay PendingTask với TaskAttempt chỉ để giảm số lượng. Chúng có nguồn, thời điểm và khóa chống lặp khác nhau. Hai bảng mô phỏng là công cụ tái hiện mất phản hồi, không phải hai hệ thống chuyển tiền thật.

## 8. Giao dịch và kiểm thử tích hợp

Quy tắc khóa đề xuất cho các đường cùng sửa dữ liệu: xác định phạm vi trước, khóa các đối tượng chung theo cùng thứ tự và id tăng dần trong mỗi nhóm. Với giao dịch sau chốt, bắt đầu từ Order, rồi lần thu và biên nhận nếu cần, BrandOrder, OrderUnit, kiện và hồ sơ, khoản giữ và số dư, hoàn, tài chính, cuối cùng tác vụ Core khi cần. Khi chưa có đơn, khóa giỏ và nguồn giá, tồn, ngân sách theo quy ước chung của checkout. Không thực hiện gọi bên ngoài trong khi giữ khóa.

Đường đối soát nhiều đơn cần lấy trước tập ứng viên, khóa theo thứ tự cố định rồi xác minh lại. Tránh một luồng khóa bảng kê trước khi chờ đơn và luồng khác khóa đơn trước khi chờ bảng kê. Việc nhận tác vụ Core là giao dịch ngắn riêng, không giữ khóa PendingTask trong khi chờ module tiền. Trước khi triển khai cần lập bảng thứ tự khóa chi tiết từng dịch vụ và thử hai kết nối độc lập.

| Mã | Tình huống xuyên module | Điều phải quan sát sau commit |
|---|---|---|
| X01 | Hợp đồng hết hạn nhưng tác vụ nền chưa chạy | Không cho bán mới, quyền xử lý đơn cũ theo phân công hợp lệ |
| X02 | Hai khách mua SKU cuối | Một lần bán, không âm tồn |
| X03 | Một hãng hai hợp đồng cho hai nhóm sản phẩm | Một đơn con, đúng hợp đồng từng dòng, một suất nếu đủ điều kiện |
| X04 | Mất phản hồi sau thu, gửi lại | Một biên nhận được chấp nhận, không trừ kho hai lần |
| X05 | Hết hạn lúc UNKNOWN và nhận thu muộn | Không tự phục hồi đơn đã đóng, không bỏ sót khoản phải trả khách |
| X06 | Hủy và bàn giao một chiếc cùng lúc | Chỉ một kết quả hợp lệ |
| X07 | Hãng tách hai kiện từ một báo phí | Không thu thêm hoặc hoàn trùng cước |
| X08 | Trả áo lỗi được duyệt | Hoàn đúng tiền, không nhập lại hàng lỗi |
| X09 | Hoàn xong nhưng tiến trình sổ dừng | Chạy lại tác vụ điều chỉnh, không gọi hoàn lần hai |
| X10 | Tranh chấp phát sinh giữa lập kỳ và chuyển | Kiểm tra lại, chặn lệnh chưa phát, xử lý riêng lệnh chưa rõ |
| X11 | Hãng A truy vấn SKU, hồ sơ và bảng kê của B | Từ chối cả danh sách lẫn chi tiết, không lộ dữ liệu |
| X12 | Thuật toán dự phòng khi hết toàn bộ ứng viên | Không gợi ý sản phẩm hết hàng, bị chặn hoặc sai bộ lọc |

## 9. Điều kiện khép bước thiết kế

- [x] Kiểm kê 72 tên bảng duy nhất từ 11 từ điển dữ liệu.
- [x] Xác định ba PK dùng chung với FK, sáu liên kết thêm sau và các tham chiếu logic chính.
- [x] Kiểm tra thứ tự bảng trên đồ thị tham chiếu mô tả, bỏ qua tự tham chiếu và sáu liên kết tách đợt.
- [x] Đối chiếu kiến trúc, quyền, yêu cầu phi chức năng và các quy trình liên quan ở mức tài liệu.
- [ ] Chủ dự án duyệt R01–R12 trước khi khóa thiết kế.
- [x] Đồng bộ đề xuất các FK R05, R06, R08 và cách xử lý thận trọng R09 trong gói rà soát.
- [ ] Kiểm chứng tập căn cứ chặn đầy đủ trước khi cho phép tự động gỡ.
- [ ] Khi tới giai đoạn lập trình, sinh migration trên nhánh thử, kiểm tra kế hoạch, thử từ DB sạch và chạy các ca cạnh tranh, phục hồi.

Bước tiếp theo sau khi rà soát là 04.13 – hợp đồng API. Không chạy migration, không thay đổi cơ sở dữ liệu và không coi danh sách trên là kết quả kiểm thử hệ thống.

## 10. Biên bản đối chiếu ngày 18/12/2026

### 10.1. Phạm vi kiểm tra

Đối chiếu [kiến trúc hệ thống](SYSTEM_ARCHITECTURE.md), [phân chia module](MODULE_ARCHITECTURE.md), [quyền](PERMISSION_MATRIX.md), [yêu cầu phi chức năng](NON_FUNCTIONAL_REQUIREMENTS.md) và [quy trình](BUSINESS_WORKFLOWS.md) với các điểm giao nhau của 11 ERD. Kiểm tra tập mã FR trong yêu cầu chức năng, ma trận quyền và bảng truy vết module: cùng 40 mã, gồm A10, B14, C12, D04 theo số lượng mỗi nhóm. Sự trùng khớp mã không chứng minh đã triển khai đúng quyền.

| Luồng | Kết luận áp dụng cho bản đề xuất |
|---|---|
| WF01 | Username là định danh cho bản thử, email liên hệ không duy nhất. Phiên cũ phải bị từ chối sau bàn giao. Kiểm tra hiệu lực hợp đồng khi truy cập, không đợi tác vụ. |
| WF02 | Một giao dịch chốt gồm giỏ, đơn, phí giao gốc và các khoản giữ. SKUPrice, BrandPromotion thuộc pricing nhưng hãng có quyền là bên quyết định giá. |
| WF03 | Tách lúc thu khỏi lúc nhận thông báo. Đã thu đúng hạn nhưng báo trễ phải REVIEW; chỉ xác nhận nếu còn đủ căn cứ và chưa nhả giữ. Không mở lại đơn đã đóng. |
| WF04 | Hủy và bàn giao khóa cùng OrderUnit. Khi hủy trước thu thì không tạo nghĩa vụ hoàn cho khoản chưa thu. |
| WF05–06 | Tên mốc quy trình và trạng thái DB được ánh xạ ở ERD_FULFILLMENT mục 12. Không tạo ShipmentLine hoặc ReturnLine song song với bảng theo chiếc. |
| WF07 | Trả theo ReturnUnit, hoàn phí theo ShippingCharge. Một nguồn đã hoàn thành không sinh lần chi mới khi chỉ còn thiếu điều chỉnh. |
| WF08 | ELIGIBLE là điều kiện tính trên quyền lợi từng chiếc, IN_BATCH là liên kết SettlementItem hiệu lực; không gắn cả hai vào trạng thái Settlement. PAID cần chứng từ, NETTED dùng khi bù đủ không chuyển tiền. |

### 10.2. Tên dùng thống nhất cho API và model

| Tên mô tả trước đây | Tên sử dụng sau đối chiếu |
|---|---|
| ShipmentLine, ReturnLine, Inspection | ShipmentUnit, ReturnUnit, ReturnInspection |
| PayableEntry | LedgerEntry với account_code = BRAND_BALANCE trong FinanceEvent; không tạo bảng riêng |
| SettlementBatch | Settlement và các SettlementItem |
| Payout | PayoutAttempt cho từng lần, MockTransfer cho kết quả thử |
| InteractionEvent | DiscoveryEvent |

Các quan hệ hai chiều dưới dạng FK không cho phép tạo vòng gọi giữa các dịch vụ. Dùng quy trình điều phối để gọi module sở hữu dữ liệu. Nếu phần sổ thực hiện sau, ghi việc bền vững cùng giao dịch gốc và giữ phần chưa đối soát khỏi kỳ chi.

### 10.3. Tiêu chí chuyển sang API và kiểm thử

- NFR-S01–S05: lọc đúng chủ và hãng trước khi đếm hoặc phân trang; kiểm tra phiên cũ, CSRF kể cả đăng nhập, thông báo lỗi an toàn và giới hạn trường dữ liệu. FR-D03 không cho phiên quản trị ghi tương tác mua sắm.
- NFR-I02: cùng một ý định gửi ba lần, hai lần đồng thời; không ghi tiền trùng. Cùng khóa khác nội dung phải xung đột; hai khách dùng cùng chuỗi khóa không xem được dữ liệu của nhau.
- NFR-P01–P03: mục tiêu p95 từng API đọc ≤ 500 ms, từng thao tác tạo đơn và xác nhận thu ≤ 1.500 ms, lỗi ngoài dự kiến dưới 1% theo từng nhóm. Thử 10 người dùng ảo, ba lượt theo tài liệu gốc. Chưa đo.
- NFR-R04: mục tiêu RPO 24 giờ, RTO 60 phút; thử khôi phục sang DB riêng, không ghi đè dữ liệu làm việc. Chưa thực hiện.
- R09: khi không xác minh đủ căn cứ thì không tự mở bán. Nếu muốn tự gỡ chặn theo nhiều căn cứ độc lập, phải kiểm tra khả năng truy vết trước khi quyết định bổ sung bảng.
- Các mốc thử, thời hạn giữ và quyết định phí giao chưa phải điều khoản kinh doanh chính thức. Các giả định này cần được biểu diễn bằng cấu hình hoặc luồng REVIEW, không gán cứng thành quyền chi tiền.

Bản đối chiếu không thay thế việc duyệt thiết kế, chạy migration trên DB thử, kiểm thử quyền hoặc đo hiệu năng. Không thay đổi số lượng 72 bảng.
