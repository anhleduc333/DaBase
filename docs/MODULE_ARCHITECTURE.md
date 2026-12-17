# DaBase | 04.11 – Thiết kế module và ranh giới dữ liệu

**Quyết định đề xuất:** giữ một backend Django, chia thành 10 ứng dụng nội bộ tính cả core. Chỉ tạo ứng dụng khi bắt đầu triển khai nghiệp vụ tương ứng. Không có 10 máy chủ, 10 cơ sở dữ liệu hay 10 dự án React.

Đây là thiết kế nối tiếp [04.10 – Kiến trúc hệ thống](SYSTEM_ARCHITECTURE.md), chưa tạo mã nguồn hay migration. Các tên model và hàm là tên đề xuất, có thể tinh chỉnh ở bước 04.12–04.13.

## 1. Ai chịu trách nhiệm ghi dữ liệu?

Mỗi loại dữ liệu có một nơi chịu trách nhiệm ghi. Một quy trình có thể gọi nhiều nơi trong cùng giao dịch PostgreSQL. Không cho module khác cập nhật trực tiếp bảng mà nó không sở hữu.

| Django app | Trách nhiệm và dữ liệu dự kiến | Giới hạn |
|---|---|---|
| core | Health check hiện có; nhật ký AuditEvent, công việc PendingTask và lịch sử TaskAttempt | Không chứa công thức tiền, quyền bán hoặc trạng thái đơn |
| accounts | User, CustomerProfile, Address; xác thực, thu hồi phiên và quyền nội bộ | Không gắn trực tiếp tài khoản với một hãng bằng trường brand_id trên User |
| brands | Brand, BrandContract, Store, BrandMembership, BrandInvitation; xác minh, phân công, đình chỉ | Không sửa tài khoản, giá bán hoặc tồn thay hãng |
| catalog | Product, SKU, thuộc tính, ảnh, StockBalance, StockReservation, lịch sử nhập xuất | Không tạo đơn hoặc tự xác nhận thanh toán |
| pricing | SKUPrice, BrandPromotion, SegmentPolicy, FeePolicyVersion, BrandBenefit, Voucher, BudgetHold; tính giá áp dụng, phí, hạn mức và phân bổ | Chỉ ghi bản giá theo quyền của hãng, không tự đổi giá thay hãng hoặc sửa giá đơn cũ |
| orders | Cart, CartLine, Order, BrandOrder, OrderLine; địa chỉ và số tiền đã chốt, yêu cầu hủy | Không gọi cổng thanh toán hoặc sửa tồn bằng ORM trực tiếp |
| payments | PaymentAttempt, Refund, kết quả xác minh và mã sự kiện thu/hoàn cho khách | Không xác nhận hàng trả đạt chất lượng hoặc chi trả cho hãng |
| fulfillment | ShippingCharge, Shipment, ShipmentUnit, ShipmentEvent, ReturnRequest, ReturnUnit, ReturnInspection, Dispute, DisputeEntry | Không tự cộng tồn, hoàn tiền hoặc sửa khoản phải trả |
| finance | FinanceEvent, LedgerEntry, Adjustment, CostItem, Settlement, SettlementItem, PayoutAttempt, MockTransfer; phí đã ghi nhận và tiền chuyển cho hãng | Không tính lại theo giá hiện tại; không tự cho rằng khách đã nhận hoàn |
| discovery | RecommendationRun, RecommendationItem, DiscoveryEvent, truy vấn ứng viên gợi ý, số liệu tương tác tổng hợp | Chỉ đọc danh mục được phép; không sửa giao dịch |

**Ba lựa chọn để giảm số app:** giữ kho trong catalog vì bản đầu quản lý tồn theo SKU; giữ giỏ trong orders vì hai phần cùng dùng dòng hàng; giữ trả hàng và tranh chấp trong fulfillment vì đều cần truy vết kiện và số lượng. Tách tệp bên trong trước khi tách app. Cân nhắc tách kho khi cần nhiều kho vật lý, chuyển kho hoặc quy tắc phân bổ riêng.

**Phân công hãng:** theo 04.10, danh tính và phân công là một nhóm trách nhiệm logic. Ở mức mã nguồn, accounts quản lý danh tính, brands quản lý quan hệ giữa người và hãng. Cách chia này tránh để migration đầu tiên của User phụ thuộc vào Brand.

## 2. Cấu trúc backend đề xuất

Giữ các ứng dụng ngang cấp với core hiện có trong backend. Không di chuyển core chỉ để đổi cấu trúc thư mục.

| Đường dẫn tương đối | Vai trò |
|---|---|
| backend/config/ | Cấu hình, gắn URL, điểm khởi động Django; không chứa quy tắc bán hàng |
| backend/core/ và backend/accounts/ (ví dụ) | Các app trong bảng trên. Mỗi ứng dụng có thư mục riêng.|
| backend/workflows/ | Gói Python điều phối các nghiệp vụ liên app: onboarding, checkout, payment_confirmation, cancellation, returns, settlement |
| backend/api/v1/ | Điểm vào DRF cho các luồng liên app: xác thực, kiểm tra đầu vào, gọi workflows, trả kết quả |
| backend/integrations/ | Giao diện kết nối và bản mô phỏng thanh toán, giao nhận, chuyển tiền; không tự sửa bảng nghiệp vụ |
| backend/reports/ | Ghép các truy vấn chỉ đọc theo phạm vi được cấp; không lưu bản sao giao dịch làm nguồn quyết định |
| backend/tests/ | Kiểm thử tích hợp xuyên app và cạnh tranh đồng thời trên PostgreSQL thử riêng |

Bốn gói workflows, api, integrations và reports không cần đăng ký thành Django app trong đề xuất này. Giữ GET /api/v1/health/ và tên core:health-check hiện có; tránh khai báo trùng route. Lệnh chạy định kỳ đặt trong management/commands của app thích hợp và gọi cùng luồng nghiệp vụ như API; không cài lịch chạy khi import module.

### Quy ước bên trong một app

- models.py: dữ liệu, quan hệ và ràng buộc. Chỉ tách thành gói models khi cần.
- services.py: thao tác ghi có tên nghiệp vụ, ví dụ reserve_stock. Không nhận trạng thái đích tùy ý từ trình duyệt.
- selectors.py: truy vấn đọc có lọc quyền và phạm vi, trước cả bước đếm hoặc phân trang.
- policies.py: điều kiện thao tác như được bán, được xử lý đơn cũ hay được xem trường nào.
- serializers.py, views.py, urls.py: API thuộc riêng app nếu cần. Không lặp lại logic tính phí tại đây.
- tests.py hoặc tests/: kiểm thử nội bộ. Không giữ cả hai cùng tên khi chuyển sang gói tests.
- migrations/: theo dõi bằng Git khi đã đến bước tạo migration. Không tạo trước hàng loạt tệp rỗng.

## 3. Quy tắc phụ thuộc

Mũi tên trong sơ đồ là **gọi mã**, không phải chiều dữ liệu trả về. Các nhóm dưới workflows là những nơi được gọi, không phải thứ tự chạy.

~~~mermaid
flowchart TD
    API["API và lệnh quản lý"] --> WF["Điều phối nghiệp vụ"]
    API --> R["Báo cáo chỉ đọc"]
    WF --> ID["accounts và brands"]
    WF --> GOODS["catalog và pricing"]
    WF --> SALE["orders và fulfillment"]
    WF --> CASH["payments và finance"]
    WF --> EXT["Bộ kết nối mô phỏng"]
    R --> READ["Truy vấn theo quyền của từng app"]
    READ --> DISC["discovery"]
~~~

1. Luồng liên app gọi services, selectors hoặc policies đã công bố. Không có app nghiệp vụ nào gọi ngược workflows từ lớp model hoặc service. Điểm vào như view và management command được phép gọi workflows.
2. Khóa ngoại biểu diễn quan hệ dữ liệu, không cấp quyền ghi. Ví dụ BrandOrder tham chiếu Brand nhưng orders không được tự mở gian hàng.
3. Không tạo vòng gọi dịch vụ giữa các app. Quan hệ FK hai chiều ở tầng dữ liệu được tách migration theo ERD tổng thể. Khi brands cần biết hãng có SKU để mở, workflows.onboarding lấy kết quả kiểm tra từ catalog rồi gọi brands. Khi bán, workflows.checkout kiểm tra cả brands lẫn catalog. Không để hai app gọi qua lại.
4. Không dùng HTTP giữa app cùng backend. Dữ liệu trả về từ bộ mô phỏng chỉ là đầu vào; backend xác minh và áp dụng. Không giữ khóa database khi chờ dịch vụ bên ngoài.
5. Nhật ký tác vụ nhạy cảm ghi cùng thay đổi cần truy vết. Công việc buộc hoàn tất sau đó phải có bản ghi bền vững, mã chống lặp và đường chạy lại. Không chỉ đặt vào bộ nhớ hoặc phụ thuộc tín hiệu ngầm.

## 4. Tài khoản và phân quyền trước migration đầu tiên

**Đề xuất:** accounts.User kế thừa AbstractUser và cấu hình AUTH_USER_MODEL trỏ đến accounts.User trước lần migrate đầu tiên. Để giảm tùy biến, bản đầu giữ username làm định danh đăng nhập; nếu sản phẩm muốn dùng email làm định danh duy nhất, quyết định trước khi khóa ERD. Không mặc định email là duy nhất khi chưa có quy tắc dữ liệu.

| Dữ liệu | Quan hệ đề xuất | Quy tắc |
|---|---|---|
| User | Danh tính cá nhân | Tài khoản quản trị tách khỏi tài khoản mua sắm; không suy quyền kinh doanh từ is_staff |
| CustomerProfile | Tối đa một hồ sơ khách trên một User | Chỉ tài khoản mua sắm có hồ sơ này; không tự tạo cho mọi quản trị viên |
| Address | Nhiều địa chỉ trên một hồ sơ khách | Đơn lưu bản địa chỉ lúc chốt, không đổi khi chủ tài khoản sửa sổ địa chỉ |
| BrandMembership | Liên kết User với Brand theo thời gian | Tối đa một phân công quản trị ACTIVE mỗi hãng và một hãng ACTIVE mỗi quản trị viên trong MVP; lưu phân công đã kết thúc |
| BrandInvitation | Hãng, danh tính được chỉ định, thời hạn, dấu đã dùng | Lưu giá trị kiểm chứng thay vì mã mời nguyên văn; kiểm tra lại hợp đồng và người nhận |
| Quyền nội bộ | Nhóm quyền và nhiệm vụ được giao | Tách phê duyệt hãng, hỗ trợ, tài chính và báo cáo; không cấp toàn quyền chỉ vì vào được cổng sàn |

**Trình tự phụ thuộc dữ liệu dự kiến:** accounts.0001_initial tạo User, không tham chiếu Brand. Sau đó brands mới liên kết đến tài khoản qua cấu hình user đã chọn. Các app khác tham chiếu tài khoản theo cấu hình, không phụ thuộc trực tiếp vào User mặc định. Đây là kế hoạch, chưa phải danh sách migration đã tạo.

Khi bàn giao, khóa các phân công liên quan, xác minh người mới, kết thúc quyền cũ, vô hiệu phiên quản trị cũ và kích hoạt quyền mới trong cùng thay đổi nghiệp vụ. Đề xuất dùng phiên bản quyền trên tài khoản được kiểm tra lại mỗi yêu cầu bảo vệ; không chỉ đợi cookie hết hạn. Khi không còn người phụ trách, tạm dừng bán và chuyển nghĩa vụ tồn cho sàn.

## 5. Tám quy trình liên module

| Mã | Điểm điều phối đề xuất | Trách nhiệm và ranh giới |
|---|---|---|
| WF01 | onboarding | accounts kiểm tra danh tính; brands kiểm tra hợp đồng, phân công và lệnh chặn; catalog xác nhận SKU hợp lệ. Chỉ brands ghi quyết định mở |
| WF02 | checkout | orders đọc giỏ và tạo đơn; brands xét quyền bán; pricing tính, giữ suất và ngân sách; catalog giữ tồn. Tất cả thay đổi chốt giỏ trong một giao dịch |
| WF03 | payment_confirmation | payments tạo mã thu trước khi gọi mô phỏng. Khi xác minh thành công, payments ghi thu, catalog và pricing tiêu thụ phần giữ, orders mở đơn con, ghi nghĩa vụ dự kiến qua Finance hoặc lưu PendingTask cùng giao dịch; chưa đủ chứng từ thì chặn đối soát |
| WF04 | cancellation | orders kiểm tra phần muốn hủy, fulfillment xác nhận lượng đã bàn giao. Duyệt hủy phần chưa giao mới cho phép phục hồi tồn đủ điều kiện và tạo nghĩa vụ hoàn |
| WF05 | shipping | fulfillment quản lý kiện và mốc giao; orders ghi phần lượng được bàn giao cùng giao dịch. Giao lỗi không tính là đã giao |
| WF06 | returns | fulfillment tiếp nhận trả, kiểm hàng và xử lý tranh chấp. Chỉ catalog nhập lại phần đạt. finance chặn khoản liên quan khi có tranh chấp |
| WF07 | refund_adjustment | payments hoàn cho khách theo phân bổ gốc; finance đảo đúng khoản của hãng. Hai kết quả được theo dõi riêng và liên kết bằng mã nghiệp vụ |
| WF08 | settlement | finance xét hạn trả, hồ sơ đang mở và khoản đã vào kỳ; ghi lệnh chi trước khi gọi mô phỏng, đối chiếu kết quả trước khi đánh dấu đã trả |

**Tránh điểm tranh chấp:** WF04 và WF05 phải khóa cùng phần số lượng của dòng đơn theo thứ tự thống nhất. WF06 và WF08 phải kiểm tra cùng khoản phải trả trước lúc đưa vào kỳ. Các khóa cụ thể và ràng buộc duy nhất sẽ được định nghĩa ở 04.12.

### Ví dụ: B đã hoàn khách nhưng chưa ghi điều chỉnh

A bán 1.200.000, B bán 800.000, phí 8%, voucher sàn 100.000 phân bổ A 60.000 và B 40.000. Khách trả toàn bộ B.

1. fulfillment ghi quyết định duyệt trả B và kết quả kiểm hàng. Sản phẩm lỗi không tự trở lại tồn bán được.
2. payments ghi hoàn thành công 760.000 đồng cho khách. Cùng lần ghi, lưu công việc điều chỉnh có mã duy nhất nếu chưa xử lý ngay.
3. Nếu finance lỗi, giữ khoản B ngoài kỳ đối soát và chỉ thử lại điều chỉnh. Không gọi hoàn tiền khách lần hai.
4. Khi khôi phục, finance đảo 64.000 đồng phí B và giảm 736.000 đồng phải trả B. Nếu đã chi, ghi khoản cần thu hồi thay vì sửa kỳ cũ. Khoản A 1.104.000 đồng giữ nguyên.

## 6. Tổ chức React theo tính năng

| Đường dẫn dự kiến | Trách nhiệm |
|---|---|
| frontend/src/app/ | Khởi tạo ứng dụng, điều hướng và cấu hình chung |
| frontend/src/portals/storefront/ | Trang mua sắm, giỏ và theo dõi đơn tại / |
| frontend/src/portals/brand/ | Màn hình vận hành hãng tại /brand/ |
| frontend/src/portals/platform/ | Màn hình vận hành sàn tại /admin/, không phải Django Admin |
| frontend/src/features/ | Nhóm chức năng như auth, catalog, cart, checkout, orders, returns, settlements; mỗi nhóm chứa giao diện, kiểu dữ liệu và lời gọi API liên quan |
| frontend/src/api/ | Giữ client.ts và health.ts hiện có; dùng chung xử lý lỗi, thời hạn chờ và CSRF khi triển khai |
| frontend/src/shared/ | Thành phần dùng chung như hiển thị VND, ngày giờ, lỗi trường nhập và trạng thái tải |

Chiều phụ thuộc: app ghép các portal, portal dùng feature, feature dùng api và shared. Không cho shared nhập lại portal. Không tải dữ liệu toàn sàn rồi lọc ở React. Khi chưa biết kết quả thanh toán, tra cứu giao dịch cũ; không tự tạo yêu cầu thu mới. Chưa cần cài thư viện hoặc di chuyển App.tsx trong bước này.

## 7. Ma trận truy vết 40 yêu cầu

Cột đầu mối xác định nơi điều phối hoặc cung cấp kết quả chính, không trao thêm quyền ghi. Một yêu cầu có thể dùng nhiều app như bảng WF ở trên.

| Đầu mối | Mã chức năng | Phối hợp chính |
|---|---|---|
| accounts | FR-A01, FR-A02, FR-A03 | brands khi kiểm tra phân công |
| brands | FR-A04, FR-A05, FR-A06, FR-A07, FR-A08, FR-A09 | accounts, catalog, core |
| core | FR-A10 | Truy vấn nhật ký có kiểm tra quyền tại điểm vào |
| catalog | FR-B01, FR-B02, FR-B03, FR-B04, FR-B05 | brands, pricing |
| orders và checkout | FR-B06, FR-B07, FR-B08, FR-B09, FR-B12 | accounts, brands, catalog, pricing |
| pricing | FR-B10, FR-B11 | brands, orders |
| payments | FR-B13, FR-B14, FR-C08 | orders, catalog, pricing, finance |
| orders và cancellation | FR-C01, FR-C04 | fulfillment, payments, catalog |
| fulfillment | FR-C02, FR-C03, FR-C05, FR-C06, FR-C07 | orders, catalog, brands, finance |
| finance và reports | FR-C09, FR-C10, FR-C11, FR-C12 | payments, fulfillment, orders |
| discovery và reports | FR-D01, FR-D02, FR-D03, FR-D04 | catalog, brands, fulfillment |

## 8. Thứ tự xây dựng và tiêu chí chuyển bước

| Đợt | Xây gì | Phải chứng minh trước khi đi tiếp |
|---|---|---|
| 1 | core hiện có và accounts | Mô hình người dùng đã chốt; tạo mới được DB thử từ migration, đăng nhập và thu hồi phiên đúng |
| 2 | brands và phần tối thiểu của catalog | Mở hãng đủ điều kiện bằng SKU mẫu; chặn hãng chưa ký và thao tác chéo hãng |
| 3 | catalog, pricing, orders | Chốt giỏ hai hãng, giành SKU cuối, giữ ngân sách và hủy toàn bộ lần ghi lỗi |
| 4 | payments và phần ghi nhận ban đầu của finance | Gửi lại không thu trùng, khôi phục được giao dịch chưa rõ và ghi đúng khoản phải trả |
| 5 | fulfillment, hoàn tiền và đối soát | Hủy cạnh tranh với bàn giao; trả B không sai tiền A; thử lại sau lỗi không hoàn trùng |
| 6 | discovery và reports | Gợi ý không đưa hàng bị chặn trở lại, không lộ dữ liệu hãng khác, không cản thanh toán |

Không cần chờ đợt 6 mới viết kiểm thử. Mỗi đợt bổ sung kiểm thử quyền, logic nghiệp vụ và ca lỗi ngay khi tạo chức năng. Dùng PostgreSQL thử riêng cho các ca đồng thời.

## 9. Tài liệu đối chiếu và việc tiếp theo

- [Vai trò](ACTORS_AND_ROLES.md) · [Ma trận phân quyền](PERMISSION_MATRIX.md) · [Tiếp nhận hãng](BRAND_ONBOARDING.md)
- [Yêu cầu chức năng](FUNCTIONAL_REQUIREMENTS.md) · [Yêu cầu phi chức năng](NON_FUNCTIONAL_REQUIREMENTS.md) · [Ca sử dụng](USE_CASES.md)
- [Phạm vi MVP](MVP_SCOPE.md) · [Mô hình kinh doanh](BUSINESS_MODEL.md) · [Quy trình](BUSINESS_WORKFLOWS.md)
- [Django 5.2 – Tùy chỉnh tài khoản và migration đầu tiên](https://docs.djangoproject.com/en/5.2/topics/auth/customizing/)

**04.12:** xem [ERD tổng thể](ERD_OVERVIEW.md) để tra tên model và thứ tự phụ thuộc. Mốc chức năng không đồng nghĩa với thứ tự tạo bảng. Không thay đổi cơ sở dữ liệu hiện có ở bước tài liệu này.
