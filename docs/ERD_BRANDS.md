# DaBase | 04.12.02 – ERD thương hiệu, hợp đồng và gian hàng

**Trạng thái:** Đề xuất thiết kế cho PostgreSQL và Django. Chưa tạo bảng, chưa chạy migration. Đọc cùng [Tài khoản](ERD_ACCOUNTS.md), [Tiếp nhận hãng](BRAND_ONBOARDING.md), [Vai trò](ACTORS_AND_ROLES.md), [Mô hình kinh doanh](BUSINESS_MODEL.md) và [Yêu cầu chức năng](FUNCTIONAL_REQUIREMENTS.md).

## 1. Phạm vi và lựa chọn

Chỉ chính hãng thông qua pháp nhân của hãng được ký trực tiếp với DaBase để bán. Giấy phép bán lại, tài khoản BRAND hay một gian hàng có trạng thái ACTIVE đều không đủ. Dùng hồ sơ và bằng chứng giả lập trong bản thử.

Giữ 5 model chính đã dự kiến. Bổ sung 2 bảng phụ trong cùng app brands, không thêm Django app:

- BrandContractScope: một phiên bản hợp đồng có thể áp dụng cho nhiều nhóm hàng và thị trường. Không lưu danh sách bằng chuỗi dấu phẩy.
- StoreHold: mỗi lý do chặn toàn gian là một bản ghi riêng. Ví dụ hết hạn hợp đồng và đang xác minh nguồn gốc cùng lúc; gia hạn chỉ giải quyết lý do thứ nhất.

MVP giữ thông tin pháp nhân hiện tại trong Brand và chụp lại thông tin bên ký trên từng phiên bản hợp đồng. Không coi tên thương hiệu là mã pháp nhân. Nếu một pháp nhân quản lý nhiều nhãn hiệu, mỗi nhãn hiệu vẫn có hồ sơ và phạm vi ký riêng. Khi cần quản lý pháp nhân dùng chung, xem xét tách LegalEntity.

## 2. Sơ đồ quan hệ

~~~mermaid
erDiagram
    BRAND ||--o| STORE : "có gian hàng"
    STORE ||--o{ STORE_HOLD : "có lý do chặn"
    BRAND ||--o{ BRAND_CONTRACT : "có bản hợp đồng"
    BRAND_CONTRACT ||--o{ BRAND_CONTRACT_SCOPE : "quy định phạm vi"
    BRAND ||--o{ BRAND_INVITATION : "mời người phụ trách"
    BRAND ||--o{ BRAND_MEMBERSHIP : "lưu phân công"
    USER ||--o{ BRAND_MEMBERSHIP : "nhận phân công"
    BRAND_INVITATION ||--o| BRAND_MEMBERSHIP : "được chấp nhận"
~~~

USER là accounts_user đã thiết kế, không tính vào 7 bảng mới. Sơ đồ biểu diễn lịch sử: nhiều người có thể từng phụ trách một hãng nhưng tại một thời điểm chỉ tối đa một người ACTIVE. Khóa ngoại của người duyệt, người mời và người gỡ chặn được ghi trong từ điển thay vì vẽ lặp trên sơ đồ.

## 3. Từ điển dữ liệu

Tên bảng theo app brands. Trừ khi ghi NULL, trường bắt buộc. Mỗi bảng có thêm id bigint tự sinh làm PK và created_at timestamptz ghi lúc tạo. Các trường kết thúc bằng _at là timestamptz. FK đến User dùng mô hình tài khoản đã cấu hình. Bảo vệ bản ghi đã được tham chiếu bằng PROTECT ở Django; không xóa dây chuyền lịch sử. Trường tham chiếu bằng chứng là mã tài liệu riêng tư, không phải đường dẫn công khai.

### 3.1. Brand – brands_brand

| Cột | Kiểu | Quy tắc |
|---|---|---|
| code | varchar(40) | UNIQUE, mã ổn định, không thay khi đổi tên |
| name | varchar(160) | Tên hiển thị, không dùng làm bằng chứng pháp nhân |
| legal_name | varchar(255) | Tên pháp nhân đang xác minh |
| legal_country | varchar(2) | Mã quốc gia đăng ký |
| registration_no | varchar(80) | Mã đăng ký dạng chữ, không UNIQUE riêng vì có thể nhiều nhãn hiệu |
| verification_status | varchar(16) | DRAFT, IN_REVIEW, NEEDS_INFO, VERIFIED, REJECTED, SUSPENDED |
| evidence_ref | varchar(255) NULL | Căn cứ đối chiếu hãng và thẩm quyền ký |
| reviewed_by_id | bigint FK User NULL | Người nội bộ có quyền xác minh |
| reviewed_at | timestamptz NULL | Thời điểm quyết định gần nhất |
| review_reason | text NULL | Bắt buộc khi yêu cầu bổ sung, từ chối hoặc đình chỉ |

VERIFIED cần bằng chứng, người duyệt và thời điểm. Đổi pháp nhân phải dừng bán và xét lại; không chuyển hợp đồng cho chủ thể mới bằng cách sửa tên. Lưu lịch sử quyết định trong AuditEvent của core khi triển khai.

### 3.2. BrandContract – brands_brandcontract

Mỗi dòng là một phiên bản. Gia hạn tạo dòng mới, không ghi đè điều khoản đã ký.

| Cột | Kiểu | Quy tắc |
|---|---|---|
| brand_id | bigint FK Brand | Hãng được phép bán |
| contract_no | varchar(80) | Số hợp đồng |
| version | integer | Lớn hơn 0; UNIQUE theo brand_id, contract_no, version |
| signer_legal_name | varchar(255) | Tên pháp nhân tại thời điểm ký |
| signer_country | varchar(2) | Quốc gia của pháp nhân ký |
| signer_registration_no | varchar(80) | Mã đăng ký tại thời điểm ký |
| signed_at | timestamptz NULL | Mốc xác nhận đủ chữ ký trực tiếp hai bên |
| signed_ref | varchar(255) NULL | Bản ký và căn cứ thẩm quyền |
| confirmed_by_id | bigint FK User NULL | Quản trị sàn xác nhận, không phải quản trị hãng |
| starts_at | timestamptz | Mốc bắt đầu, có tính thời điểm này |
| ends_at | timestamptz | Mốc kết thúc, không tính thời điểm này; lớn hơn starts_at |
| control_status | varchar(12) | DRAFT, SIGNED, SUSPENDED, TERMINATED |
| terminated_at | timestamptz NULL | Chỉ có khi chấm dứt, lưu mốc chấm dứt thực tế |
| fee_policy_key | varchar(80) | Mã phiên bản phí bất biến; 04.12.05 sẽ liên kết với pricing |

**Trạng thái hiển thị của 04.04** được tính từ dữ liệu trên. DRAFT chưa có hiệu lực. Nếu đã chấm dứt, hiển thị TERMINATED. Nếu đã hết hạn, hiển thị EXPIRED. Nếu đang bị đình chỉ, hiển thị SUSPENDED. Bản SIGNED chưa tới hạn là SIGNED_PENDING, còn trong hạn là EFFECTIVE. Không lưu thêm cờ is_effective dễ lỗi thời.

Chỉ chuyển khỏi DRAFT khi có đủ căn cứ ký trực tiếp, xác minh đúng hãng, ít nhất một phạm vi, chính sách phí hợp lệ và đúng người duyệt. Thời gian cho phép bán không sớm hơn cả starts_at và signed_at. Bản bị đình chỉ không được tự động thay bằng hợp đồng khác để né lệnh chặn. Đơn cũ giữ đúng contract_id và phiên bản phí lúc chốt.

### 3.3. BrandContractScope – brands_brandcontractscope

| Cột | Kiểu | Quy tắc |
|---|---|---|
| contract_id | bigint FK BrandContract | Phiên bản sở hữu phạm vi |
| market_code | varchar(2) | Thị trường giao hàng, bản đầu VN |
| category_code | varchar(64) | Mã nhóm hàng cụ thể; đối chiếu với danh mục ở 04.12.03 |

UNIQUE(contract_id, market_code, category_code). Một hợp đồng có thể có nhiều dòng. Ví dụ VN / APPAREL và VN / FOOTWEAR cho cùng bản ký. MVP không dùng mã ALL hoặc tự suy quyền từ danh mục cha. Thêm nhóm hàng chưa ký không được tự mở bán. Chưa dùng FK ngược từ brands sang catalog để tránh vòng phụ thuộc: workflows kiểm tra mã tồn tại và ổn định trước khi duyệt; cấm tái sử dụng mã đã ngừng.

### 3.4. Store – brands_store

| Cột | Kiểu | Quy tắc |
|---|---|---|
| brand_id | bigint FK Brand | UNIQUE, tối đa một gian hàng cho một hãng |
| slug | varchar(160) | UNIQUE, chuẩn chữ thường cho URL |
| display_name | varchar(160) | Tên công khai |
| status | varchar(10) | DRAFT, READY, ACTIVE, PAUSED, CLOSED |
| support_email | varchar(254) NULL | Đầu mối hỗ trợ, cần trước khi gửi duyệt |
| dispatch_ref | varchar(160) NULL | Tham chiếu điểm gửi hàng nội bộ |
| return_ref | varchar(160) NULL | Tham chiếu điểm nhận hàng trả nội bộ |
| first_opened_at | timestamptz NULL | Chỉ đặt lần đầu mở bán thành công; không đặt lại khi gia hạn |
| closed_at | timestamptz NULL | Ghi khi đóng; không xóa dữ liệu cũ |

Không dùng sổ địa chỉ khách hàng làm địa chỉ kho. READY yêu cầu thông tin vận hành và SKU đủ điều kiện. ACTIVE phải có first_opened_at. SKU cuối hết tồn không làm mất ngày mở bán. Khi tái hợp tác sau CLOSED, cần xét duyệt lại theo quy trình riêng trên cùng định danh hãng, không tạo gian thứ hai hoặc đặt lại ưu đãi. Chưa cho mở lại trực tiếp trong MVP.

### 3.5. BrandMembership – brands_brandmembership

| Cột | Kiểu | Quy tắc |
|---|---|---|
| brand_id | bigint FK Brand | Hãng phụ trách |
| user_id | bigint FK User | Tài khoản loại BRAND |
| invitation_id | bigint FK BrandInvitation | UNIQUE, lời mời đã chấp nhận đúng hãng và đúng người |
| role | varchar(20) | MVP chỉ BRAND_ADMIN |
| status | varchar(12) | ACTIVE, SUSPENDED, REVOKED, EXPIRED |
| starts_at | timestamptz | Thời điểm bắt đầu quyền |
| ends_at | timestamptz NULL | Nếu có phải sau starts_at; thu hồi phải ghi kết thúc |
| assigned_by_id | bigint FK User | Người có thẩm quyền xác nhận |
| end_reason | text NULL | Lý do ngừng hoặc thu hồi |

Trạng thái INVITED của quy trình 04.04 được biểu diễn bằng lời mời PENDING, không tạo phân công hoạt động trước khi nhận lời. Nếu hết hạn nhưng tác vụ nền chưa cập nhật, quyền vẫn bị chặn theo thời gian. Khi thay người, kết thúc cả phân công cũ đang tạm dừng nếu có, không để tự phục hồi sau bàn giao.

### 3.6. BrandInvitation – brands_brandinvitation

| Cột | Kiểu | Quy tắc |
|---|---|---|
| brand_id | bigint FK Brand | Hãng đã đủ điều kiện mời |
| invited_email | varchar(254) | Kênh liên hệ, không phải bằng chứng nhận dạng duy nhất |
| designation_ref | varchar(255) | Căn cứ hãng chỉ định đúng người |
| invited_by_id | bigint FK User | Quản trị sàn được cấp quyền |
| token_digest | varchar(128) | UNIQUE, chỉ lưu dấu kiểm chứng, không lưu mã mời rõ |
| status | varchar(12) | PENDING, ACCEPTED, REVOKED, EXPIRED |
| expires_at | timestamptz | Sau created_at; đề xuất 48 giờ |
| accepted_at | timestamptz NULL | Bắt buộc khi ACCEPTED |
| accepted_by_id | bigint FK User NULL | Tài khoản BRAND đã xác minh; không tự liên kết chỉ dựa trên email |

Chỉ một lời mời PENDING mỗi hãng trong MVP. Khi gửi lại, vô hiệu lời mời cũ trước khi tạo mới trong cùng giao dịch. Chấp nhận phải kiểm tra thời gian, danh tính, thẩm quyền, hãng, hợp đồng và trạng thái tài khoản. Không dùng một tài khoản CUSTOMER cùng email để cấp quyền quản trị.

### 3.7. StoreHold – brands_storehold

| Cột | Kiểu | Quy tắc |
|---|---|---|
| store_id | bigint FK Store | Gian hàng bị chặn toàn bộ |
| reason_code | varchar(40) | Ví dụ CONTRACT_GAP, NO_ADMIN, VERIFICATION, ORIGIN_REVIEW |
| case_ref | varchar(100) | Mã vụ việc, cho phép nhiều vụ cùng lý do |
| imposed_by_id | bigint FK User NULL | NULL nếu do tác vụ hệ thống, ghi nguồn trong nhật ký |
| released_at | timestamptz NULL | NULL nghĩa là lý do vẫn còn hiệu lực |
| released_by_id | bigint FK User NULL | Người gỡ hoặc tác vụ hệ thống có ghi nhận |
| release_reason | text NULL | Cần căn cứ khi gỡ |

UNIQUE(store_id, reason_code, case_ref) với mỗi đợt chặn có mã vụ riêng. Dùng created_at làm mốc áp dụng. Gỡ một vụ không được xóa các vụ khác. Không dùng StoreHold để chặn riêng một SKU; phần đó thuộc catalog. Nếu chỉ mất một nhóm hàng, chặn đúng nhóm theo hợp đồng, không tự dừng toàn gian.

## 4. Ràng buộc và chỉ mục trọng yếu

| Mã | Cơ chế đề xuất | Điều cần bảo vệ |
|---|---|---|
| BR01 | UNIQUE trên Store.brand_id | Không có hai gian của cùng hãng |
| BR02 | UNIQUE có điều kiện trên BrandMembership.brand_id khi status = ACTIVE | Không có hai quản trị chính đang hoạt động cùng hãng |
| BR03 | UNIQUE có điều kiện trên BrandMembership.user_id khi status = ACTIVE | Không có một quản trị chính đang hoạt động ở hai hãng |
| BR04 | UNIQUE có điều kiện trên BrandInvitation.brand_id khi status = PENDING | Không có hai lời mời chờ đồng thời |
| BR05 | CHECK thời hạn, danh sách trạng thái hợp lệ và trường bắt buộc theo trạng thái | Chặn bản ghi tự mâu thuẫn trong cùng một dòng |
| BR06 | Chỉ mục BrandContract(brand_id, starts_at), BrandContractScope(market_code, category_code, contract_id) | Tra cứu hợp đồng theo hãng, thời điểm và phạm vi |
| BR07 | Chỉ mục StoreHold(store_id) với released_at IS NULL | Tìm lệnh chặn còn hiệu lực |
| BR08 | Dịch vụ khóa Brand rồi kiểm tra phạm vi giữa các bản ký | Không để hai phiên bản cùng bao phủ một nhóm hàng tại cùng thị trường và thời điểm |

BR02–BR04 dựa vào trạng thái lưu, không dựa vào đồng hồ trong điều kiện chỉ mục. Khi thay thế bản đã hết hạn, cập nhật trạng thái cũ trong giao dịch trước khi tạo bản mới. Không đặt UNIQUE vĩnh viễn trên cặp hãng và người vì một cá nhân có thể được bổ nhiệm lại sau này.

**BR08 không được bảo đảm chỉ bởi UNIQUE của bảng phạm vi.** Khi ký, gia hạn, thay đổi phạm vi dự thảo thành bản ký hoặc khôi phục hợp đồng, mọi đường ghi phải khóa cùng hàng Brand trong một giao dịch, sau đó đọc lại các bản liên quan. Với cùng hãng, thị trường và nhóm hàng, hai khoảng [a,b) và [c,d) giao nhau khi a < d và c < b. Dùng mốc kết thúc thực nếu đã chấm dứt sớm; bản bị đình chỉ vẫn giữ phạm vi. Bản mới có thể bắt đầu đúng mốc kết thúc bản trước. Không sửa phạm vi bản đã ký tại chỗ.

MVP chọn kiểm soát chồng lấn qua dịch vụ, chưa yêu cầu extension PostgreSQL. Ghi SQL trực tiếp ngoài luồng có thể vượt kiểm tra này. Nếu sau này cần bảo đảm hoàn toàn ở DB, cân nhắc đưa khoảng thời gian và hãng về cùng bản ghi phạm vi rồi dùng ràng buộc loại trừ. Không triển khai đồng thời hai nguồn thời gian không được đồng bộ.

## 5. Hai giao dịch cần thiết kế trước khi viết API

### Bàn giao từ người A sang B

1. Sàn kiểm tra chỉ định của B và gửi lời mời. Nếu A còn được hãng cho phép làm việc thì chưa thu hồi A chỉ vì đã gửi lời mời.
2. Khi B chấp nhận, khóa các bản ghi liên quan theo thứ tự thống nhất giữa các luồng; kiểm tra lại lời mời, chủ thể, hợp đồng, tài khoản và phân công của B.
3. Kết thúc quyền A, tăng auth_version của A, tạo quyền B, đánh dấu lời mời ACCEPTED và lưu nhật ký trong cùng giao dịch. Nếu lỗi, không ghi một nửa. Nếu A đã bị thu hồi từ trước thì không khôi phục A.
4. Nếu A nghỉ ngay trước khi có người thay, thu hồi ngay, chặn bán mới do NO_ADMIN và giao sàn tiếp nhận nghĩa vụ cũ. Khi B nhận việc, chỉ gỡ đúng lý do NO_ADMIN; gian đã PAUSED cần duyệt mở lại.

### Kiểm tra bán một SKU tại thời điểm t

Xác minh hãng VERIFIED, pháp nhân đúng bản ký, đúng một hợp đồng trực tiếp có hiệu lực cho thị trường và nhóm hàng, Store ACTIVE, không có StoreHold mở, đúng một quản trị đủ quyền với tài khoản còn hoạt động. Sau đó catalog kiểm tra SKU được công khai, không bị chặn và còn đủ tồn. Kiểm tra lại khi chốt giỏ và trước khi xác nhận thu. Thiếu hoặc mâu thuẫn dữ liệu thì từ chối bán và chuyển kiểm tra.

Quyền xử lý đơn cũ độc lập với quyền bán mới. Chỉ cho người còn phân công hợp lệ xử lý phần hậu mãi được giao. Nếu không có ai đủ quyền, sàn tiếp quản; không mở lại tài khoản đã khóa.

## 6. Ca kiểm thử dự kiến

| Mã | Tình huống | Kết quả cần đạt |
|---|---|---|
| B01 | Đại lý có giấy phép bán lại | Không xác minh thành chính hãng, không được mở gian |
| B02 | Đã ký nhưng chưa tới ngày bắt đầu | Không cấp lời mời, không nhận đơn mới |
| B03 | Hai phiên bản nối tiếp đúng mốc 00:00 | Chỉ bản mới có hiệu lực ở mốc chuyển |
| B04 | Hai yêu cầu ký đồng thời bị trùng phạm vi | Tối đa một yêu cầu thành công |
| B05 | Cùng hãng và thời gian, khác nhóm hàng đã ký | Không coi là chồng lấn nếu phạm vi thực sự tách biệt |
| B06 | Hai người cùng xin ACTIVE tại một hãng | Tối đa một phân công ACTIVE |
| B07 | Một người xin ACTIVE tại hai hãng | Tối đa một hãng thành công |
| B08 | Dùng lại lời mời, hoặc tài khoản mua sắm trùng email | Không tạo quyền quản trị |
| B09 | Phiên A đang mở khi B nhận bàn giao | A mất quyền, B chỉ thấy đúng hãng, đơn không đổi chủ |
| B10 | Gia hạn khi vẫn còn vụ xác minh nguồn gốc | Không mở bán dù lý do hết hạn đã được gỡ |
| B11 | Hợp đồng hết hạn khi còn đơn trả hàng | Chặn bán mới, xử lý đơn cũ theo phân công |
| B12 | Tạm dừng, gia hạn rồi mở lại | Không đổi first_opened_at, không cấp lại ngân sách hoặc suất ưu đãi |

Các ca chưa chạy. Bước 04.12.03 cần chốt nhóm hàng ổn định, cách ánh xạ sản phẩm và điều kiện công khai. Bốn phân khúc giá hiển thị không phải bốn loại hợp đồng; giảm giá không tự làm mất hoặc mở rộng phạm vi ký.

Tham khảo kỹ thuật: [PostgreSQL 18 – Chỉ mục có điều kiện](https://www.postgresql.org/docs/18/indexes-partial.html) và [Khoảng thời gian và ràng buộc loại trừ](https://www.postgresql.org/docs/18/rangetypes.html).
