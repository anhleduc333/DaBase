# DaBase | 04.10 – Kiến trúc hệ thống

**Quyết định đề xuất cho MVP:** một ứng dụng React, một backend Django chia theo nghiệp vụ và một cơ sở dữ liệu PostgreSQL cho mỗi môi trường. Các module có trách nhiệm riêng nhưng được triển khai cùng nhau (modular monolith).

**Mốc tham chiếu:** f61522f. Đây là thiết kế, không phải báo cáo đã triển khai. Mục tiêu kiểm chứng đầu tiên: một khách mua hàng của hai hãng trong một lần thanh toán và trả một món mà không làm sai tiền, tồn hay quyền truy cập của hãng kia.

Căn cứ: [Phạm vi](MVP_SCOPE.md) · [Vai trò](ACTORS_AND_ROLES.md) · [Mô hình kinh doanh](BUSINESS_MODEL.md) · [Tiếp nhận hãng](BRAND_ONBOARDING.md) · [Chức năng](FUNCTIONAL_REQUIREMENTS.md) · [Phi chức năng](NON_FUNCTIONAL_REQUIREMENTS.md) · [Phân quyền](PERMISSION_MATRIX.md) · [Ca sử dụng](USE_CASES.md) · [Quy trình](BUSINESS_WORKFLOWS.md).

## 1. Hiện trạng và đích đến

| Thành phần | Đã quan sát qua kết quả chạy tại máy phát triển | Đề xuất tiếp theo |
|---|---|---|
| Giao diện | React, TypeScript, Vite và Tailwind CSS hiển thị trạng thái dịch vụ | Ba khu vực mua sắm, quản trị hãng và quản trị sàn trong cùng ứng dụng |
| API | Django, Django REST Framework, ứng dụng core và GET /api/v1/health/ hoạt động trực tiếp và qua Vite | API phiên bản v1, kiểm tra quyền và điều phối nghiệp vụ tại backend |
| Dữ liệu | Django kết nối PostgreSQL 18 bằng Psycopg ở chế độ Python với libpq cục bộ | Lược đồ nghiệp vụ, ràng buộc toàn vẹn và kiểm thử đồng thời |
| Nghiệp vụ | Đã đặc tả ca sử dụng, phân quyền và quy trình | Chưa coi bất kỳ luồng bán hàng, thanh toán hay AI nào là đã chạy |

Kết quả kiểm tra kết nối không chứng minh đã có bảng nghiệp vụ. Không thay cấu hình Psycopg hoặc Rollup đang hoạt động chỉ để thực hiện bước thiết kế này.

## 2. Sơ đồ thành phần mục tiêu

~~~mermaid
flowchart TD
    subgraph UI["Một ứng dụng React"]
        SHOP["Mua sắm"]
        BRAND["Quản trị hãng"]
        OPS["Quản trị sàn"]
    end
    subgraph SERVER["Một backend Django"]
        API["REST API v1"]
        AUTH["Phiên và chính sách truy cập"]
        FLOW["Điều phối ca sử dụng"]
        DOMAIN["Module nghiệp vụ"]
        JOB["Tác vụ định kỳ"]
        GATE["Bộ kết nối mô phỏng"]
    end
    SHOP --> API
    BRAND --> API
    OPS --> API
    API --> AUTH
    AUTH --> FLOW
    JOB --> FLOW
    FLOW --> DOMAIN
    FLOW --> GATE
    DOMAIN --> DB[("PostgreSQL")]
    DOMAIN --> MEDIA["Kho tệp phân quyền"]
    GATE --> SIM["Thanh toán, vận chuyển và chuyển tiền giả lập"]
~~~

Các khối bên trong backend là ranh giới trách nhiệm, không phải từng máy chủ. Tác vụ định kỳ dùng cùng mã nghiệp vụ và chạy bằng danh tính hệ thống giới hạn quyền. Không có kết nối trực tiếp từ React tới PostgreSQL. Bộ mô phỏng không được ghi thẳng vào đơn, tồn hoặc khoản phải trả.

### Vì sao chọn cách này?

| Lựa chọn | Đánh đổi | Quyết định |
|---|---|---|
| Dồn nghiệp vụ vào core hoặc các view | Ít tệp lúc đầu nhưng dễ tính phí và kiểm tra quyền theo nhiều cách khác nhau | Không chọn. Giữ core nhỏ, không biến thành nơi chứa mọi quy tắc |
| Một backend chia module | Dễ giữ đơn, tồn và ngân sách trong cùng giao dịch; cần quy tắc hạn chế sửa chéo dữ liệu | Chọn cho MVP |
| Dịch vụ độc lập, mỗi nơi một kho dữ liệu | Có thể triển khai riêng nhưng phải giải quyết lỗi mạng, đồng bộ và bù trừ giữa dịch vụ | Chỉ xem xét khi có bằng chứng cần tách |

Đánh đổi được chấp nhận: lỗi hoặc quá tải trong một phần có thể ảnh hưởng toàn backend. Giới hạn truy vấn, phân trang báo cáo, đặt thời hạn chờ và tách tác vụ nặng khỏi yêu cầu mua hàng trước khi nghĩ đến tách dịch vụ.

## 3. Ranh giới giao diện và quyền

| Đường dẫn đề xuất | Trách nhiệm | Không được làm |
|---|---|---|
| / | Duyệt hàng, giỏ, chốt đơn, theo dõi và hậu mãi | Gửi giá hoặc tổng tiền do trình duyệt tự tính làm căn cứ thu |
| /brand/ | Danh mục, tồn và đơn con đúng hãng | Tự chọn hãng để mở rộng quyền, xem đơn tổng hoặc sửa phí |
| /admin/ | Quản trị nghiệp vụ DaBase | Dùng quyền siêu quản trị thay cho quyền công việc |
| /api/v1/ | Hợp đồng giao tiếp giữa React và Django | Cho phép ghi trực tiếp trạng thái tài chính từ giao diện |

Phát triển: trình duyệt mở localhost:5173; Vite chuyển tiếp /api/ tới Django tại 127.0.0.1:8000. Chỉ dùng URL tương đối cho API nội bộ. Trang quản trị kỹ thuật Django nếu bật thì truy cập riêng qua cổng backend khi phát triển. Khi dùng một tên miền, dành /admin/ cho React; đề xuất đặt Django Admin tại /internal/django-admin/ có kiểm soát truy cập riêng hoặc không công bố. Không dùng đổi tên đường dẫn thay cho bảo vệ quyền.

Đề xuất xác thực bằng phiên Django cho ứng dụng web cùng nguồn. Dùng cookie phiên HttpOnly, Secure khi triển khai HTTPS, kiểm tra CSRF cho thao tác thay đổi dữ liệu, kể cả đăng nhập. Kiểm thử lấy và làm mới CSRF qua proxy. Không trao quyền bằng cách ẩn nút hoặc chỉ dựa vào vai trò lưu trên trình duyệt.

Backend xác định người dùng và phân công; lọc tập bản ghi trước khi đếm, phân trang hoặc xuất báo cáo. Tách quyền xem từng trường khỏi quyền xem đối tượng. Kiểm tra lại trước khi ghi để xử lý trường hợp mất quyền giữa lúc mở trang và lưu.

## 4. Ai được ghi dữ liệu nào?

Đây là nhóm trách nhiệm logic, chưa phải danh sách Django app phải tạo. Bước 04.11 sẽ xác định cụ thể module, giao diện gọi và phụ thuộc.

| Chủ trách nhiệm | Dữ liệu được ghi | Quy tắc khi bên khác cần thay đổi |
|---|---|---|
| Danh tính và phân công | Tài khoản, hồ sơ, phiên, quan hệ quản trị hãng | Bàn giao qua nghiệp vụ thu hồi và cấp quyền, không sửa chủ sở hữu đơn |
| Hợp tác thương hiệu | Xác minh, hợp đồng, gian hàng, lý do chặn | Cung cấp quyết định được bán theo hãng, phạm vi và thời điểm cho WF01 |
| Danh mục và kho | Sản phẩm, SKU, tồn, phần giữ và lịch sử kho | WF02: chốt đơn gọi thao tác giữ, tiêu thụ hoặc nhả; không tự trừ tồn |
| Giá và ưu đãi | Phiên bản quy tắc, ngân sách, suất, phân bổ | Trả kết quả tính theo dòng; không tự sửa đơn đã thanh toán |
| Giỏ và đơn hàng | Giỏ, đơn tổng, đơn con, dòng và điều kiện đã chốt | Điều phối WF02, WF04; không áp đặt giao dịch đã thu |
| Thanh toán | Lần thanh toán, kết quả xác minh, khoản hoàn | WF03 và phần hoàn tiền WF07 dùng mã nghiệp vụ chống ghi lặp |
| Giao nhận và hậu mãi | Kiện, lượng giao, hồ sơ trả, kiểm tra hàng và tranh chấp | WF05, WF06 yêu cầu kho nhập lại hàng đạt; không tự đánh dấu đã hoàn tiền |
| Tài chính | Phí, khoản phải trả, điều chỉnh, kỳ và kết quả chi trả | WF07, WF08 ghi sự kiện tham chiếu bản gốc; không sửa kỳ cũ |
| Khám phá và báo cáo | Sự kiện tối thiểu và dữ liệu tổng hợp | Không sửa dữ liệu giao dịch; lọc quyền bán trước khi trả gợi ý |

Mỗi nhóm cung cấp hàm nghiệp vụ hoặc truy vấn có tên rõ. Không gọi HTTP giữa các module cùng tiến trình. Không để hai module gọi vòng nhau: nếu đặt hàng cần cả kho lẫn phí thì lớp điều phối gọi cả hai. Không đặt logic tài chính cốt lõi trong tín hiệu chạy ngầm. Báo cáo chỉ đọc dữ liệu đúng phạm vi, không được dùng làm nguồn quyết định còn hàng.

## 5. Giao dịch mẫu: khách mua của A và B

~~~mermaid
sequenceDiagram
    participant C as Khách hàng
    participant D as Django
    participant P as PostgreSQL
    participant M as Bộ mô phỏng
    C->>D: Xác nhận giỏ và mã yêu cầu
    D->>P: T1 kiểm tra, giữ nguồn lực, tạo đơn
    alt Một dòng không còn hợp lệ
        P-->>D: Hủy toàn bộ lần ghi
        D-->>C: Báo dòng cần xác nhận lại
    else Đã chốt đầy đủ
        P-->>D: Một đơn tổng và hai đơn con
        D-->>C: Trả mã đơn và tổng phải trả
        C->>D: Khởi tạo thanh toán cho đơn
        D->>P: T2 ghi mã giao dịch chung
        D->>M: Yêu cầu thu ngoài giao dịch dữ liệu
        alt Đã biết kết quả
            M-->>D: Trả kết quả theo mã
            D->>P: T3 ghi kết quả và xử lý phần giữ
            D-->>C: Trả trạng thái đã lưu
        else Chưa rõ kết quả
            D->>P: Ghi chờ xác minh nếu chưa có kết quả cuối
            D-->>C: Tra cứu lại giao dịch cũ
        end
    end
~~~

- **T1 – Chốt giỏ:** trong một giao dịch ngắn, kiểm tra chủ giỏ, quyền bán, giá, tồn, suất và ngân sách. Khóa hoặc cập nhật có điều kiện theo thứ tự ổn định. Lưu một đơn tổng, mỗi hãng một đơn con và phân bổ VND nguyên. Không giữ dở một phần nếu B thất bại.
- **T2 – Khởi tạo thu:** kiểm tra hạn giữ và điều kiện trước khi bắt đầu. Lưu mã giao dịch dùng lại được và trạng thái đang xử lý trước khi gọi bộ mô phỏng. Không giữ khóa cơ sở dữ liệu trong lúc chờ mạng.
- **T3 – Áp dụng kết quả:** chống lặp theo giao dịch và mã sự kiện. Nếu đủ điều kiện, ghi thu, tiêu thụ phần giữ và mở xử lý đơn con trong cùng lần ghi. Nếu chắc chắn không thu, nhả đúng một lần. Nếu đã thu nhưng không thể giao hợp lệ, chuyển đối chiếu và hoàn ngoại lệ theo WF03, không tự giao.
- **Khi phản hồi bị mất:** React tra cứu mã cũ. Nếu backend đã ghi thành công, trả kết quả cũ, không hạ xuống UNKNOWN. Nếu chưa xác định được, chặn giao và thu lần hai. Khi hết hạn trong lúc chưa rõ, chuyển REVIEW chứ không tự nhả như giao dịch chưa bắt đầu.

Mã chống lặp gắn với người thực hiện, loại thao tác và nội dung yêu cầu. Cùng mã nhưng nội dung khác phải báo xung đột. Cần thêm ràng buộc nghiệp vụ để hai mã khác nhau không cùng ghi nhận thanh toán thành công cho một lần chốt. Không dựa riêng vào việc vô hiệu hóa nút.

## 6. Tác vụ nền, lỗi và phục hồi

MVP đề xuất lệnh quản lý Django chạy theo lịch hoặc gọi thủ công trong kiểm thử, không cần bổ sung hàng đợi riêng ngay. Nếu một tác vụ bắt buộc phải hoàn thành sau khi ghi dữ liệu, lưu yêu cầu xử lý bền vững trong cùng giao dịch. Tác vụ lấy việc theo mã, ghi kết quả và có thể tiếp tục sau khi khởi động lại. Không dùng bộ nhớ tiến trình làm nơi duy nhất giữ việc cần làm.

| Tình huống | Phản ứng cần có | Bằng chứng nghiệm thu |
|---|---|---|
| Hai khách mua SKU cuối | Chỉ một lần giữ hợp lệ | NFR-I01, W01; thử trên PostgreSQL riêng |
| Tiến trình dừng sau T2 | Tra cứu theo mã trước khi thử lại, đưa ngoại lệ chưa rõ vào danh sách xử lý | Không phát sinh lần thu thứ hai |
| Hủy và bàn giao đồng thời | Hai thao tác cùng kiểm tra phần số lượng đang tranh chấp; chỉ một được ghi trước | W06; không cùng hủy và giao một chiếc |
| Hàng B lỗi, khách đã nhận tiền nhưng điều chỉnh hãng lỗi | Chỉ chạy lại điều chỉnh đang thiếu, không nhập hàng lỗi vào tồn bán được | W08, W09; không hoàn hai lần |
| Kỳ của B đã chi trả | Ghi khoản điều chỉnh liên kết giao dịch gốc, theo dõi thu hồi | W10; không sửa kỳ cũ hoặc khoản A |
| Dịch vụ gợi ý lỗi | Bỏ qua khối gợi ý, không cản trở giỏ và thanh toán | NFR-R03 |
| PostgreSQL không khả dụng | Không báo giao dịch thành công khi chưa có bằng chứng; API health trả 503 nếu backend còn phản hồi | NFR-R01; phân biệt backend không liên lạc được |

Tiền đã hoàn, hàng có thể nhập lại và điều chỉnh của hãng là ba kết quả riêng. Ca đối chiếu AT06: khi trả B, hoàn khách 760.000 đồng, đảo phí B 64.000 và giảm phải trả B 736.000; giữ nguyên khoản A 1.104.000. Không tự động nhập kho khi chỉ biết khách đã được hoàn.

## 7. Môi trường, dữ liệu và vận hành

- **Phát triển:** giữ bộ công cụ đang chạy. Cấu hình máy nằm ngoài Git. Không sao chép bí mật backend sang biến frontend. Không dùng tài khoản PostgreSQL của ứng dụng làm tài khoản người mua.
- **Kiểm thử:** cơ sở dữ liệu và kho tệp riêng, dữ liệu giả lập. Chuẩn bị quyền tạo hoặc cấp sẵn cơ sở dữ liệu thử; không nâng tài khoản chạy ứng dụng lên siêu quản trị. Không chạy thử tải hay phục hồi đè lên dữ liệu đang làm việc.
- **Triển khai sau này:** HTTPS, máy chủ phân tuyến tài nguyên React và API cùng nguồn, tiến trình phục vụ Django riêng, PostgreSQL giới hạn truy cập, sao lưu và thử phục hồi. Không dùng máy chủ phát triển làm môi trường thật.
- **Tệp:** ảnh sản phẩm công khai tách khỏi bằng chứng hợp đồng và khiếu nại. Tệp riêng chỉ tải sau kiểm tra quyền. Sao lưu cả tệp cần giữ và dữ liệu tham chiếu, không đưa bản sao vào Git.
- **Theo dõi:** dùng mã yêu cầu, mã đơn và mã giao dịch để liên kết nhật ký. Theo dõi thời gian phản hồi, lỗi, tuổi giao dịch chưa rõ, khoản giữ quá hạn và chênh lệch đối soát. Không ghi cookie, mã mời, mật khẩu hoặc địa chỉ giao đầy đủ.

## 8. Khi nào cần thay đổi kiến trúc?

| Dấu hiệu đo được | Việc làm trước | Chỉ cân nhắc sau đó |
|---|---|---|
| Tìm kiếm vượt mục tiêu p95 | Xem truy vấn, chỉ mục, phân trang và lượng dữ liệu trả về | Bộ nhớ đệm hoặc công cụ tìm kiếm riêng |
| Tác vụ không xử lý kịp lịch | Đo số việc tồn, thời gian chờ, nguyên nhân thử lại và chi phí mỗi lần chạy | Tiến trình xử lý nền chuyên dụng hoặc hàng đợi |
| Gợi ý làm chậm API mua hàng | Giới hạn thời gian, tính trước danh sách ứng viên và lọc lại quyền bán | Tách dịch vụ suy luận khi có nhu cầu tài nguyên độc lập |
| Báo cáo cạnh tranh tài nguyên với chốt đơn | Giới hạn khoảng truy vấn, tổng hợp trước và đo lại | Kho phân tích riêng nếu số liệu chứng minh cần thiết |

Chưa đưa Redis, Celery, Kubernetes hoặc microservices vào danh sách bắt buộc. So sánh theo điều kiện đo ở 04.06, không coi kết quả kiểm tra health là kết quả thử tải.

## 9. Quyết định cần chốt và bước tiếp theo

1. **04.11:** xác định danh sách Django app, ranh giới mã nguồn và phụ thuộc; chọn mô hình người dùng tùy chỉnh trước lần migrate đầu tiên. Đề xuất tách tài khoản khỏi hồ sơ khách và phân công hãng.
2. **04.12:** thiết kế khóa, ràng buộc, chỉ mục, lưu tiền theo VND nguyên, thời điểm và lịch sử chuyển trạng thái. Chưa tạo bảng ở bước 04.10.
3. **04.13:** chốt hợp đồng API, CSRF, lỗi, quyền đọc từng trường, khóa chống lặp và truy vấn trạng thái giao dịch.
4. **04.14–04.15:** xác định dữ liệu gợi ý, cách đo, thứ tự phát triển và điều kiện nghiệm thu từng mốc.
5. Trước khi triển khai bán hàng, chốt thời hạn giữ, xử lý giao dịch chưa rõ, quy tắc hủy, trả, phí vận chuyển và cơ chế duyệt ngoại lệ tài chính. Chưa chấp nhận tiền thật.

### Tài liệu kỹ thuật để triển khai

- [Django 5.2 – Mô hình người dùng tùy chỉnh](https://docs.djangoproject.com/en/5.2/topics/auth/customizing/)
- [Django 5.2 – Giao dịch dữ liệu](https://docs.djangoproject.com/en/5.2/topics/db/transactions/)

Các lựa chọn module, đường dẫn và quy trình T1–T3 là đề xuất cho DaBase, không phải cấu trúc bắt buộc của Django.
