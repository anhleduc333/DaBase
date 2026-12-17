# DaBase | 04.12.01 – ERD và từ điển dữ liệu tài khoản

**Trạng thái:** Thiết kế đề xuất cho MVP, chưa tạo bảng hoặc migration. Đặt tệp này trong docs/ cạnh [Thiết kế module](MODULE_ARCHITECTURE.md). Đối chiếu [vai trò](ACTORS_AND_ROLES.md), [tiếp nhận hãng](BRAND_ONBOARDING.md) và [yêu cầu chức năng](FUNCTIONAL_REQUIREMENTS.md), nhất là FR-A01–A03, FR-A06–A07, FR-B07 và FR-B12.

## 1. Quyết định cần giữ nhất quán

- Một danh tính đăng nhập thuộc một mục đích sử dụng: CUSTOMER (mua sắm), BRAND (quản trị hãng) hoặc PLATFORM (nội bộ). Đây là giới hạn loại tài khoản, không phải giấy phép thao tác. Khách truy cập không có bản ghi User dùng chung.
- Đề xuất giữ username làm tên đăng nhập cho MVP, gồm cả ba cổng, để không phải đổi cơ chế đăng nhập ngay trong bản đầu. Username không phải tên công khai. Email là thông tin liên hệ bắt buộc, được phép trùng giữa các tài khoản; không tìm một tài khoản duy nhất hoặc tự cấp quyền chỉ bằng email.
- Nếu chuyển sang đăng nhập bằng email, phải chốt trước migration cách chuẩn hóa, chống trùng và phân biệt người vừa mua sắm vừa quản trị. Không hỗ trợ đồng thời hai định danh trong bản đầu.
- Dùng accounts.User kế thừa AbstractUser. Không gắn brand_id vào User. Hãng chỉ định một cá nhân; quyền quản trị đến từ phân công BrandMembership còn hiệu lực trong app brands. Không tạo tài khoản dùng chung theo tên hãng.
- Tài khoản PLATFORM không mặc nhiên là nhân viên kỹ thuật hay siêu quản trị. Quyền nội bộ do nhóm quyền và phạm vi nhiệm vụ quyết định. Chỉ cho phép tạo tài khoản kỹ thuật qua quy trình nội bộ, không qua đăng ký công khai.

## 2. Sơ đồ quan hệ logic

~~~mermaid
erDiagram
    USER ||--o| CUSTOMER_PROFILE : "có hồ sơ mua sắm"
    CUSTOMER_PROFILE ||--o{ ADDRESS : "lưu địa chỉ"
    USER {
        bigint id PK
        varchar username UK
        varchar email
        varchar account_kind
        boolean is_active
        bigint auth_version
    }
    CUSTOMER_PROFILE {
        bigint user_id PK,FK
        varchar display_name
    }
    ADDRESS {
        bigint id PK
        bigint customer_id FK
        varchar recipient_name
        varchar recipient_phone
        boolean is_default
    }
~~~

Sơ đồ chỉ hiện các cột chính. USER là nhãn logic cho accounts_user, không phải tên bảng SQL. Một User có tối đa một hồ sơ khách. Sau khi đăng ký mua sắm thành công phải có đúng một hồ sơ; tài khoản quản trị không có hồ sơ này. Một hồ sơ có thể chưa có địa chỉ hoặc có nhiều địa chỉ. Một địa chỉ chỉ thuộc một hồ sơ.

Ba bảng dưới đây do ứng dụng accounts quản lý. Không tính các bảng nhóm quyền, bảng liên kết quyền, phiên đăng nhập và bảng hệ thống Django vào con số ba. Không tạo thêm bảng auth_user độc lập để chứa bản sao người dùng.

## 3. Quy ước đọc từ điển

Tên bảng và kiểu vật lý dưới đây là mục tiêu thiết kế PostgreSQL, cần so với SQL migration khi triển khai. Trừ khi ghi NULL, cột bắt buộc ở cơ sở dữ liệu. Dấu “mặc định” chỉ hành vi khởi tạo dự kiến trong ứng dụng; không mặc định coi đó là DEFAULT của SQL. Khóa bigint tự sinh dùng cho bản ghi độc lập. Thời điểm lưu có múi giờ, hiển thị theo giờ Việt Nam. Không tự thêm chỉ mục thường nếu đã có chỉ mục tương đương.

### 3.1. accounts_user – Danh tính và trạng thái truy cập

| Cột | Kiểu dự kiến | Ràng buộc / khởi tạo | Ý nghĩa |
|---|---|---|---|
| id | bigint | PK, tự sinh | Định danh nội bộ ổn định, không dùng username làm khóa ngoại |
| username | varchar(150) | UNIQUE, không rỗng | Tên đăng nhập, chuẩn hóa như mục 4 |
| email | varchar(254) | Không rỗng, không UNIQUE | Email liên hệ; kiểm tra định dạng tại ứng dụng |
| password | varchar(128) | Do Django quản lý | Chuỗi mật khẩu đã băm hoặc dấu không cho phép đăng nhập bằng mật khẩu; không lưu mật khẩu rõ |
| first_name | varchar(150) | Cho phép chuỗi rỗng | Tên, không bắt buộc khi mở tài khoản |
| last_name | varchar(150) | Cho phép chuỗi rỗng | Họ, không dùng làm định danh |
| is_active | boolean | Mặc định true khi kích hoạt hợp lệ | Quyền sử dụng tài khoản; không đồng nghĩa hãng được bán |
| is_staff | boolean | Mặc định false | Điều kiện truy cập quản trị kỹ thuật, không cấp quyền hãng |
| is_superuser | boolean | Mặc định false | Chỉ cho quản trị kỹ thuật đặc biệt |
| last_login | timestamptz | NULL khi chưa đăng nhập | Lần đăng nhập gần nhất |
| date_joined | timestamptz | Thời điểm tạo | Không trùng mục đích với ngày mở bán đầu tiên của hãng |
| account_kind | varchar(12) | CHECK thuộc CUSTOMER, BRAND, PLATFORM | Giới hạn mục đích tài khoản; máy chủ xác định |
| auth_version | bigint | Mặc định 1, CHECK ≥ 1 | Phiên bản kiểm tra thu hồi toàn bộ phiên đăng nhập của tài khoản |

Các trường chuẩn sử dụng lại từ AbstractUser; account_kind và auth_version là phần bổ sung. Đề xuất ràng buộc: nếu is_staff hoặc is_superuser là true thì account_kind phải là PLATFORM. Chiều ngược lại không đúng. Luồng tạo siêu quản trị nội bộ phải gán rõ PLATFORM; không để mặc định thành khách hàng. Với lời mời hãng chưa hoàn tất, ưu tiên chỉ lưu lời mời, chưa tạo phiên hoạt động.

### 3.2. accounts_customerprofile – Hồ sơ mua sắm

| Cột | Kiểu dự kiến | Ràng buộc / khởi tạo | Ý nghĩa |
|---|---|---|---|
| user_id | bigint | PK đồng thời là FK → accounts_user.id | Quan hệ một–một, không cần thêm id |
| display_name | varchar(100) | Cho phép chuỗi rỗng | Tên hiển thị tùy chọn, không cần duy nhất |
| created_at | timestamptz | Khi tạo | Mốc tạo hồ sơ |
| updated_at | timestamptz | Khi cập nhật | Mốc đổi thông tin hồ sơ |

Không sao chép email, mật khẩu hoặc quyền đăng nhập vào hồ sơ. MVP chưa lưu ảnh cơ thể, số đo hay dữ liệu dùng để suy luận vóc dáng. Nếu cần tư vấn kích cỡ trong bản thử, đề xuất cho khách nhập theo phiên, không bắt buộc cung cấp khi đăng ký.

### 3.3. accounts_address – Sổ địa chỉ

| Cột | Kiểu dự kiến | Ràng buộc / khởi tạo | Ý nghĩa |
|---|---|---|---|
| id | bigint | PK, tự sinh | Định danh một địa chỉ |
| customer_id | bigint | FK → accounts_customerprofile.user_id | Chủ sở hữu do backend xác định |
| label | varchar(50) | Cho phép chuỗi rỗng | Ví dụ: Nhà, Công ty |
| recipient_name | varchar(150) | Không rỗng | Người nhận có thể khác chủ tài khoản |
| recipient_phone | varchar(24) | Không rỗng | Lưu dạng chuỗi để giữ số 0 đầu hoặc dấu cộng |
| country_code | varchar(2) | Mặc định VN | MVP chỉ cho chốt địa chỉ nhận hàng tại Việt Nam |
| province_city | varchar(120) | Không rỗng | Tỉnh hoặc thành phố |
| ward_commune | varchar(120) | Không rỗng | Phường, xã hoặc đơn vị tương đương |
| address_line | varchar(255) | Không rỗng | Số nhà, đường, thôn hoặc chỉ dẫn địa điểm |
| is_default | boolean | Mặc định false | Tối đa một địa chỉ mặc định cho từng hồ sơ |
| created_at | timestamptz | Khi tạo | Mốc tạo |
| updated_at | timestamptz | Khi cập nhật | Mốc thay đổi |

Bản đầu cho nhập địa chỉ dạng chữ, không phụ thuộc API bản đồ hoặc dịch vụ trả phí. Không coi thông tin nhập tay là địa chỉ đã được đơn vị vận chuyển xác minh. Không dùng số điện thoại người nhận làm khóa duy nhất.

## 4. Ràng buộc và chỉ mục

| Mã | Nơi thực hiện | Quy tắc |
|---|---|---|
| AC01 | Ứng dụng + DB | Đề xuất username dài 3–150, chỉ dùng a–z, 0–9, dấu chấm, gạch dưới và gạch nối sau khi cắt khoảng trắng hai đầu và chuyển về chữ thường. Áp dụng cùng hàm khi tạo và đăng nhập. CHECK dạng chuẩn và UNIQUE trên giá trị lưu. Không giới hạn tên hiển thị theo quy tắc này. |
| AC02 | DB | CHECK loại tài khoản, giới hạn cờ kỹ thuật và auth_version. Không nhận account_kind, is_staff, is_superuser, groups hoặc user_permissions từ API đăng ký khách. Phần loại bỏ trường là trách nhiệm API. |
| AC03 | DB + dịch vụ | PK dùng chung ngăn hai hồ sơ cho một User. FK không tự kiểm tra loại tài khoản. Dịch vụ đăng ký tạo User và hồ sơ cùng giao dịch, chỉ cho CUSTOMER; cấm đổi loại qua sửa hồ sơ. |
| AC04 | DB | UNIQUE có điều kiện trên customer_id khi is_default = true. Chỉ mục FK phục vụ danh sách theo khách. Không thêm UNIQUE cho mọi cặp customer_id và is_default vì sẽ vô tình giới hạn cả địa chỉ không mặc định. |
| AC05 | Dịch vụ | Khi chọn mặc định, khóa hồ sơ khách, xác minh địa chỉ thuộc khách, bỏ mặc định cũ rồi đặt mặc định mới trong cùng giao dịch. Hai yêu cầu đồng thời không được để lại hai mặc định. |
| AC06 | Dịch vụ + DB | Kiểm tra trường bắt buộc sau khi loại khoảng trắng, định dạng email và điện thoại. NOT NULL không tự loại chuỗi rỗng. Không tạo chỉ mục cho trường không có nhu cầu tìm kiếm trong MVP. |

Không đặt CHECK đọc bảng khác để ràng buộc loại chủ hồ sơ. Với MVP, mọi đường ghi kể cả trang quản trị và nhập dữ liệu thử phải đi qua cùng quy tắc dịch vụ. Ghi SQL trực tiếp có thể bỏ qua phần kiểm tra này; kiểm thử riêng dữ liệu mồ côi và sai loại.

## 5. Vòng đời và dữ liệu lịch sử

1. **Đăng ký khách:** server ấn định CUSTOMER, tạo User và CustomerProfile trong một giao dịch. Nếu tạo hồ sơ lỗi, không để tài khoản thiếu hồ sơ. Khách truy cập có thể duyệt trước khi đăng ký.
2. **Đăng nhập:** kiểm tra thông tin, is_active và mục đích cổng. Ghi auth_version hiện tại trong phiên. Từng yêu cầu bảo vệ kiểm tra lại phiên bản, trạng thái và quyền thực tế. Đăng xuất riêng chỉ đóng phiên đang dùng.
3. **Khóa hoặc bàn giao:** tăng auth_version để vô hiệu mọi phiên cũ của người bị thu hồi. Khi mở khóa, phiên cũ vẫn không hợp lệ. Phân công hãng và quyền hậu mãi được xét riêng ở 04.12.02; không tự chuyển tài khoản cũ cho người mới.
4. **Địa chỉ:** đề xuất địa chỉ đầu tiên làm mặc định. Xóa địa chỉ mặc định cho phép còn 0 mặc định, khách chọn lại trước khi đặt; không tự thay địa chỉ nhận trên đơn. Không chấp nhận customer_id do trình duyệt khai làm căn cứ sở hữu.
5. **Chốt đơn:** orders sao chép tại thời điểm chốt tên, điện thoại và địa chỉ giao đã được khách xác nhận. Nếu địa chỉ thay đổi trước lúc chốt, yêu cầu xác nhận lại. Sau đó, sửa hoặc xóa địa chỉ trong sổ không sửa nội dung đơn. Hãng chỉ xem thông tin cần giao kiện được phân công.
6. **Xóa dữ liệu:** đề xuất PROTECT từ hồ sơ về User và từ địa chỉ về hồ sơ trong Django; không cung cấp thao tác xóa cứng User qua giao diện vận hành. Khóa tài khoản không xóa đơn, nhật ký hay phân công. Quy tắc lưu giữ và xóa dữ liệu thật cần quyết định riêng trước khi vận hành.

## 6. Kịch bản nghiệm thu thiết kế

| Mã | Thử nghiệm | Kết quả mong đợi |
|---|---|---|
| ACC01 | Đăng ký tên Anh.DB rồi đăng ký anh.db | Một tài khoản duy nhất với username chuẩn anh.db |
| ACC02 | Lỗi khi tạo hồ sơ khách | Không lưu User dở dang |
| ACC03 | Tạo hồ sơ thứ hai hoặc tạo hồ sơ cho tài khoản hãng | DB chặn trùng; dịch vụ chặn sai loại |
| ACC04 | Đăng ký gửi kèm quyền quản trị | Không có quyền quản trị hoặc phân công hãng |
| ACC05 | Hai khách mỗi người chọn địa chỉ mặc định | Mỗi người có thể có một mặc định riêng |
| ACC06 | Một khách có ba địa chỉ và đổi mặc định đồng thời | Lưu được nhiều địa chỉ thường; không quá một mặc định |
| ACC07 | K1 yêu cầu chỉnh hoặc dùng địa chỉ K2 khi đặt hàng | Không lộ thông tin, không thay đổi địa chỉ hoặc tạo đơn trái quyền |
| ACC08 | Khách xóa địa chỉ sau khi mua | Đơn đã chốt giữ nguyên địa chỉ giao nhận |
| ACC09 | Khóa rồi mở lại tài khoản, dùng phiên cũ | Phiên cũ bị từ chối, cần đăng nhập mới |
| ACC10 | Email liên hệ trùng giữa tài khoản mua sắm và quản trị | Không gộp tài khoản, không cấp quyền hãng theo email, đăng nhập bằng đúng username |

## 7. Điều kiện trước lần tạo bảng đầu tiên

- Chốt lựa chọn username hay email và quy tắc chuẩn hóa. Đề xuất hiện tại là username; nếu thay đổi thì cập nhật cả 04.11, AC01 và ACC01/ACC10.
- Cấu hình AUTH_USER_MODEL = 'accounts.User' trước lần migrate đầu. Tạo User ở accounts.0001_initial và không để migration này phụ thuộc brands. Model các app khác tham chiếu tài khoản theo cấu hình.
- Kiểm tra kế hoạch migration, SQL sinh ra và chạy thử trên cơ sở dữ liệu thử riêng khi đến giai đoạn lập trình. Chưa chạy makemigrations hay migrate trong bước tài liệu này.
- Tham khảo: [Django 5.2 – Customizing authentication](https://docs.djangoproject.com/en/5.2/topics/auth/customizing/).

**Tiếp theo – 04.12.02:** Brand, BrandContract, Store, BrandMembership và BrandInvitation. Kiểm tra riêng điều kiện tối đa một quản trị viên hoạt động cho mỗi hãng và tối đa một hãng đang phụ trách cho mỗi quản trị viên.
