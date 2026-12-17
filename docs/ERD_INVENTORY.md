# DaBase | 04.12.04 – ERD biến thể, kích cỡ và tồn kho

**Trạng thái:** Đề xuất cho MVP, chưa tạo bảng hay migration. Bổ sung 9 bảng trong app catalog. Đọc cùng [Danh mục](ERD_CATALOG.md), [Thương hiệu](ERD_BRANDS.md), [Yêu cầu chức năng](FUNCTIONAL_REQUIREMENTS.md) và [Phạm vi](MVP_SCOPE.md).

## 1. Một biến thể bán được là một SKU

Product là mẫu để khách duyệt. SKU là lựa chọn cụ thể để đặt hàng, định giá, giữ tồn, giao và nhận lại. Một mẫu phải có ít nhất một SKU hợp lệ trước khi bán, kể cả khi không có lựa chọn màu hoặc cỡ. Không tạo tự động mọi tổ hợp màu × cỡ.

| Tình huống | Cách biểu diễn | Điều cần tránh |
|---|---|---|
| Áo đen M và áo trắng L | Hai SKU, mỗi SKU có màu và cỡ riêng | Ghép đen với L nếu không có SKU đó |
| Một đôi giày có nhãn EU, US và UK | Một SKU, một cỡ chuẩn theo bảng hãng, các nhãn còn lại chỉ để tra cứu | Nhân ba số đôi tồn kho |
| Đầm Free Size | Một SizeOption mang nhãn ONE_SIZE; được phép kèm khoảng số đo | Khẳng định mặc vừa mọi người |
| Túi một quy cách, không phân cỡ | Một tùy chọn DIMENSION ẩn nếu cần số đo, hoặc size_option_id NULL nếu không có bảng | Dùng chiều rộng túi như số đo cơ thể |
| Nhẫn, thắt lưng | Cỡ riêng của hãng, kèm đường kính trong hoặc chiều dài tới lỗ giữa với cách đo rõ ràng | Đồng nhất đường kính với chu vi, hoặc chiều dài dây với vòng eo |
| Phụ kiện không chọn màu, không chọn cỡ | Một SKU có cả hai FK tùy chọn NULL | Cho tạo nhiều SKU rỗng của cùng mẫu |

MVP quản lý một nguồn tồn bán được cho mỗi SKU của hãng. Không quản lý nhiều kho, lô, hàng đặt trước hoặc số serial. Đơn vị là số lượng bán nguyên: một SKU giày bán theo đôi thì tồn 1 là một đôi.

## 2. Sơ đồ quan hệ

### 2.1. Mẫu, biến thể và hướng dẫn chọn cỡ

~~~mermaid
erDiagram
    BRAND ||--o{ SIZE_CHART : "ban hành"
    SIZE_CHART ||--o{ SIZE_OPTION : "định nghĩa"
    SIZE_OPTION ||--o{ SIZE_MEASUREMENT : "mô tả"
    PRODUCT ||--o{ SKU : "có biến thể"
    COLOR o|--o{ SKU : "màu"
    SIZE_OPTION o|--o{ SKU : "cỡ"
    SKU ||--o{ SKU_IMAGE : "chọn ảnh"
    PRODUCT_IMAGE ||--o{ SKU_IMAGE : "dùng lại"
~~~

### 2.2. Số dư, giữ hàng và nhật ký

~~~mermaid
erDiagram
    SKU ||--|| STOCK_BALANCE : "số dư"
    SKU ||--o{ STOCK_RESERVATION : "giữ hàng"
    SKU ||--o{ STOCK_MOVEMENT : "biến động"
    STOCK_RESERVATION o|--o{ STOCK_MOVEMENT : "phát sinh"
~~~

BRAND, PRODUCT và PRODUCT_IMAGE đã có trong các bước trước. Một số dư bằng 0 được tạo cùng SKU. Nhật ký có thể không liên quan khoản giữ, ví dụ nhập đầu kỳ.

## 3. Từ điển dữ liệu

Mỗi bảng có created_at kiểu timestamptz và id bigint tự sinh làm PK, trừ StockBalance dùng sku_id làm PK. Cột chỉ cho phép NULL khi ghi rõ. Mọi thời điểm dùng timestamptz. Không xóa dữ liệu đã được đơn hàng tham chiếu. Tên bảng dưới đây là tên dự kiến trong PostgreSQL.

### 3.1. Color – catalog_color

| Cột | Kiểu | Quy tắc |
|---|---|---|
| code | varchar(48) | UNIQUE, mã sắc độ ổn định, ví dụ BLACK, OFF_WHITE |
| name | varchar(80) | Tên hiển thị tiếng Việt |
| family_code | varchar(32) | Màu cơ sở để lọc, ví dụ WHITE cho trắng và trắng ngà |
| swatch_hex | varchar(7) NULL | Mã minh họa dạng #RRGGBB, không phải định danh |
| is_active | boolean | Ngừng cấp mới nếu false |

MVP dùng một màu chính hoặc mã MULTICOLOR cho phối nhiều màu. Hai phối màu khác nhau phải có mã sắc độ khác nhau nếu cùng mẫu, cùng cỡ và được bán riêng. Không gộp SKU vì có cùng family_code. Bộ lọc và ô chọn phải có tên bằng chữ, không chỉ dựa vào màu.

### 3.2. SizeChart – catalog_sizechart

| Cột | Kiểu | Quy tắc |
|---|---|---|
| brand_id | bigint FK Brand | Hãng sở hữu bảng |
| code | varchar(64) | Mã dòng bảng trong hãng |
| version | integer | Dương; UNIQUE(brand_id, code, version) |
| name | varchar(160) | Tên bảng, dòng sản phẩm và đối tượng áp dụng |
| category_id | bigint FK Category | Lá áp dụng; MVP mỗi bảng cho một lá |
| primary_system | varchar(24) | Ví dụ ALPHA, EU, US, UK, BRAND, ONE_SIZE, DIMENSION |
| source_ref | varchar(255) | Căn cứ bảng do hãng cung cấp hoặc nhãn dữ liệu mô phỏng |
| status | varchar(12) | DRAFT, ACTIVE, RETIRED |
| instructions | text | Cách đo chung; cho phép chuỗi rỗng |

Quyết định MVP: một dòng bảng chỉ có tối đa một phiên bản ACTIVE. Không sửa số đo bản đã phát hành. Khi thay bảng, ánh xạ rõ từng cỡ cũ sang cỡ mới, giữ nguyên mã SKU và số dư nếu hàng thực tế không đổi. Nếu biến thể vật lý thay đổi thì tạo SKU mới và xử lý tồn riêng. Đơn cũ lưu nhãn cỡ cùng id phiên bản tại lúc chốt. Không tự chuyển đổi EU/US/UK theo công thức toàn sàn.

### 3.3. SizeOption – catalog_sizeoption

| Cột | Kiểu | Quy tắc |
|---|---|---|
| chart_id | bigint FK SizeChart | Bảng và phiên bản áp dụng |
| code | varchar(48) | UNIQUE(chart_id, code); giữ dạng chữ cho M, 42.5 hoặc W30-L32 |
| label | varchar(80) | Nhãn chính người dùng thấy |
| aliases | jsonb | Mặc định đối tượng rỗng; ánh xạ hệ cỡ sang nhãn do hãng xác nhận |
| sort_order | integer | Không âm; không xếp cỡ bằng thứ tự chữ cái |

Ví dụ mô phỏng: nhãn chính EU 42, aliases = {"UK":"8","US_MEN":"9"}. Đây không phải bảng quy đổi chung. Các nhãn phụ dẫn về cùng option_id. Nếu thiếu dữ liệu, hiển thị nhãn gốc; nếu nhãn phụ không đủ xác định một cỡ, yêu cầu chọn lại theo bảng. Không dùng nhãn phụ làm mã tồn. Chỉ tách thành bảng riêng nếu cần lọc chéo hệ cỡ ở quy mô lớn.

### 3.4. SizeMeasurement – catalog_sizemeasurement

| Cột | Kiểu | Quy tắc |
|---|---|---|
| size_option_id | bigint FK SizeOption | Một cỡ có nhiều phép đo |
| target | varchar(12) | BODY: kích thước cơ thể tham chiếu; ITEM: kích thước sản phẩm |
| metric_code | varchar(48) | Ví dụ CHEST_CIRCUMFERENCE, CHEST_FLAT_WIDTH, FOOT_LENGTH, INNER_DIAMETER, BAG_WIDTH |
| min_mm | numeric(9,2) | Lớn hơn 0 |
| max_mm | numeric(9,2) | Không nhỏ hơn min_mm; bằng nhau nếu số đo cố định |
| method | text | Điểm đo, tư thế hoặc cách đặt sản phẩm, không rỗng |

UNIQUE(size_option_id, target, metric_code). Dùng mm cho độ dài, đổi sang cm khi hiển thị nếu thích hợp. Ví dụ túi rộng 28 cm lưu 280 mm. Không so chiều ngang áo trải phẳng với vòng ngực. Bảng này mô tả hướng dẫn của hãng, không chứa số đo cá nhân khách. Nếu nhiều khoảng cùng khớp, trình bày lựa chọn và cách đo; không khẳng định chắc chắn vừa.

### 3.5. SKU – catalog_sku

| Cột | Kiểu | Quy tắc |
|---|---|---|
| product_id | bigint FK Product | Mẫu sở hữu |
| brand_id | bigint FK Brand | Bản sao có kiểm soát để ràng buộc mã trong hãng, phải khớp Product |
| sku_code | varchar(96) | UNIQUE(brand_id, sku_code); không tái sử dụng mã đã bán |
| color_id | bigint FK Color NULL | NULL khi mẫu không phân màu |
| color_label | varchar(100) | Tên màu do hãng đặt, cho phép rỗng nếu dùng tên chuẩn |
| size_option_id | bigint FK SizeOption NULL | NULL khi không phân cỡ và không cần bảng đo |
| status | varchar(12) | DRAFT, ACTIVE, HIDDEN, ARCHIVED |
| blocked_at | timestamptz NULL | Lệnh chặn riêng SKU của sàn |
| block_ref | varchar(120) NULL | Phải có cùng blocked_at hoặc cùng NULL |
| updated_at | timestamptz | Lần cập nhật gần nhất |

Đề xuất UNIQUE NULLS NOT DISTINCT(product_id, color_id, size_option_id) để cả tổ hợp thiếu màu hoặc cỡ cũng không bị trùng. Giới hạn MVP: nếu cần phân biệt thêm chiều biến thể vật lý không biểu diễn được bằng màu và cỡ, tách mẫu hoặc mở rộng khóa trước khi nhập, không dùng tên màu giả.

Để bảo đảm đúng hãng ở DB, dự kiến bổ sung UNIQUE(id, brand_id) cho catalog_product và FK ghép (product_id, brand_id) tham chiếu cặp đó. Đây là thay đổi đề xuất so với 04.12.03, cần xem lại SQL migration ở 04.12.12. Không cho người dùng tự gán brand_id. Dịch vụ kiểm tra bảng cỡ cùng hãng, cùng lá, đúng phiên bản. Các SKU đang bán của cùng mẫu phải nhất quán về chiều chọn màu/cỡ và bảng cỡ đang dùng. Không đổi danh tính biến thể đã bán bằng cách sửa màu hoặc chuyển sang mẫu khác.

### 3.6. SKUImage – catalog_skuimage

| Cột | Kiểu | Quy tắc |
|---|---|---|
| sku_id | bigint FK SKU | Biến thể được minh họa |
| image_id | bigint FK ProductImage | Ảnh của cùng Product |
| sort_order | integer | Không âm, ảnh đầu tiên theo sort_order rồi id là ảnh ưu tiên |

UNIQUE(sku_id, image_id). Một ảnh đen có thể dùng cho S, M, L mà không sao chép tệp. Dịch vụ chặn liên kết ảnh khác mẫu. Thiếu ảnh riêng thì dùng ảnh chính của mẫu và ghi rõ nếu chỉ là hình minh họa.

### 3.7. StockBalance – catalog_stockbalance

| Cột | Kiểu | Quy tắc |
|---|---|---|
| sku_id | bigint PK, FK SKU | Một số dư duy nhất mỗi SKU |
| on_hand | integer | Mặc định 0, không âm; lượng đủ chuẩn còn trong sổ bán, gồm phần đang giữ |
| reserved | integer | Mặc định 0; từ 0 đến on_hand |
| updated_at | timestamptz | Cập nhật cùng biến động |

**Khả dụng = on_hand − reserved.** Không lưu cột khả dụng thứ ba. Vì trừ tồn khi xác nhận thanh toán, on_hand không phải tổng số vật phẩm vật lý trong kho: hàng đã thanh toán chờ gửi và hàng trả chưa kiểm tra đều không nằm trong số dư bán này. Không dùng số dư này thay kiểm kê vật lý toàn kho.

### 3.8. StockReservation – catalog_stockreservation

| Cột | Kiểu | Quy tắc |
|---|---|---|
| sku_id | bigint FK SKU | Khóa số dư của SKU khi thay đổi |
| checkout_ref | uuid | Mã lần chốt chung do workflow tạo; không phải ID giỏ hay tài khoản |
| quantity | integer | Dương, gộp các dòng cùng SKU trong một lần chốt |
| status | varchar(12) | HELD, CONSUMED, RELEASED |
| expires_at | timestamptz | Sau created_at; hạn giữ do cấu hình, chưa chốt số phút |
| resolved_at | timestamptz NULL | Chỉ HELD được để NULL |
| resolution_reason | varchar(48) NULL | Mã lý do tiêu thụ hoặc nhả |

UNIQUE(checkout_ref, sku_id). Mã chung giúp tránh FK ngược từ catalog sang orders. Bước 04.12.06 cần lưu checkout_ref duy nhất trên đơn tổng và ánh xạ đúng số lượng từng dòng. Hết giờ là tín hiệu cần xét, không phải lệnh tự nhả nếu đang xác minh đã thu tiền hay chưa.

### 3.9. StockMovement – catalog_stockmovement

| Cột | Kiểu | Quy tắc |
|---|---|---|
| sku_id | bigint FK SKU | SKU phát sinh |
| reservation_id | bigint FK StockReservation NULL | Có cho HOLD, RELEASE, SALE; phải cùng SKU |
| event_key | varchar(160) | UNIQUE toàn bảng, ổn định qua lần thử lại, gồm loại sự kiện, mã nguồn và SKU |
| kind | varchar(24) | RECEIPT, HOLD, RELEASE, SALE, CANCEL_RESTOCK, RETURN_RESTOCK, ADJUST |
| delta_on_hand | integer | Thay đổi có dấu của on_hand |
| delta_reserved | integer | Thay đổi có dấu của reserved |
| source_ref | varchar(128) | Tham chiếu chứng từ, lần chốt, phần hủy hoặc lần kiểm hàng |
| actor_id | bigint FK User NULL | NULL khi tác vụ hệ thống; ghi nguồn trong nhật ký |
| reason | text | Căn cứ; bắt buộc giải thích khi hiệu chỉnh |

Chỉ thêm sự kiện, không sửa hoặc xóa lịch sử. Mỗi lần nhập lại một phần phải dùng mã phần được duyệt riêng, không dùng mỗi mã đơn. Gửi lại cùng khóa và nội dung trả kết quả cũ; khác nội dung báo xung đột. Chặn nhập lại vượt số đã bán kể cả khi có khóa mới. Số dư và sự kiện phải cập nhật trong cùng giao dịch.

## 4. Quy tắc ghi kho

Với q là số lượng dương, bảng dưới ghi mức thay đổi, không phải số dư cuối.

| Sự kiện | Δ on_hand | Δ reserved | Điều kiện |
|---|---:|---:|---|
| RECEIPT | +q | 0 | Nhập mới hoặc đầu kỳ, có chứng từ |
| HOLD | 0 | +q | Chốt giỏ thành công, khả dụng ≥ q |
| RELEASE | 0 | −q | Khoản đang HELD, đã xác nhận không thu hoặc hủy trước thu |
| SALE | −q | −q | Khoản đang HELD và xác nhận thu hợp lệ |
| CANCEL_RESTOCK | +q | 0 | Đã bán, chưa bàn giao, hủy được duyệt và hàng đủ chuẩn |
| RETURN_RESTOCK | +q | 0 | Hàng thực nhận, kiểm tra đạt; chỉ cộng phần đạt |
| ADJUST | ±q | 0 | Có quyền và lý do, số dư sau sửa không thấp hơn lượng giữ |

Thêm giỏ, xem sản phẩm hay gửi yêu cầu trả không tạo biến động. RELEASE và SALE loại trừ nhau trên cùng khoản giữ. Không tạo RELEASE cho hàng đã bán. Hoàn tiền không tự sinh RETURN_RESTOCK.

### Ví dụ đối chiếu một SKU

| Bước | on_hand | reserved | Khả dụng |
|---|---:|---:|---:|
| Nhập 10 | 10 | 0 | 10 |
| A thêm giỏ 3 | 10 | 0 | 10 |
| A chốt 3 | 10 | 3 | 7 |
| B chốt 2 | 10 | 5 | 5 |
| A thanh toán 3 | 7 | 2 | 5 |
| B thất bại xác định, nhả 2 | 7 | 0 | 7 |
| A trả 2, chỉ 1 đạt | 8 | 0 | 8 |

## 5. Đồng thời và khôi phục

1. Chốt giỏ: gộp lượng theo SKU; khóa các số dư theo sku_id tăng dần, áp dụng một thứ tự khóa chung với đơn và ngân sách. Kiểm tra lại quyền bán, giá, lượng khả dụng. Một SKU thiếu thì hủy toàn bộ lần ghi, không giữ dở phần của hãng khác.
2. Ghi khoản giữ, biến động, số dư và đơn cùng giao dịch. Không giữ khóa DB khi chờ mô phỏng thanh toán.
3. Khi xác nhận thu, kiểm tra khoản HELD của chính lần chốt, không yêu cầu lượng khả dụng còn lại phải đủ thêm một lần. Nếu giữ chiếc cuối, khả dụng bằng 0 vẫn có thể hoàn tất cho chủ khoản giữ.
4. Đường xác nhận thu và đường hết hạn phải tuần tự hóa trên cùng lần chốt. PENDING chưa bắt đầu thu và đã hết hạn thì nhả. PROCESSING hoặc UNKNOWN chưa rõ kết quả thì chuyển REVIEW khi hết hạn và giữ nguyên phần đang chờ. Không trừ kho lần hai nếu callback lặp.
5. Nếu đã nhả mà xuất hiện bằng chứng thu muộn, không lấy tồn của người khác; tạo ngoại lệ đối chiếu và hoàn theo WF03. Không sửa ngược khoản đã RELEASED.
6. Khi đối chiếu, tổng quantity của HELD bằng reserved, tổng delta_on_hand bằng on_hand và tổng delta_reserved bằng reserved từ mốc khởi tạo 0. Lệch thì báo điều tra theo SKU, không tự sửa lịch sử.

## 6. Chỉ mục và kiểm soát

- DB: CHECK số dư và các khoảng đo; UNIQUE theo từng mục; chỉ mục có điều kiện cho phiên bản ACTIVE trên (brand_id, code) của SizeChart.
- Đề xuất chỉ mục StockReservation(expires_at) cho HELD và StockMovement(sku_id, created_at, id) để truy vết. Không tạo chỉ mục trùng trước khi xem kế hoạch truy vấn.
- Dịch vụ: kiểm tra cùng mẫu, cùng hãng và cùng bảng cỡ, trạng thái chuyển tiếp, quyền chỉnh kho và giới hạn nhập lại. CHECK trên một dòng không thay thế đối chiếu nhiều bảng.
- Giá không nằm trong StockBalance. 04.12.05 cần liên kết giá có hiệu lực với SKU, không thay đổi tồn khi giảm giá hoặc chuyển phân khúc.

## 7. Ca nghiệm thu dự kiến

| Mã | Thao tác | Kết quả cần đạt |
|---|---|---|
| IV01 | Tạo hai SKU cùng mẫu đều thiếu màu và cỡ | Từ chối bản trùng |
| IV02 | Tạo SKU của A dùng mẫu hoặc bảng cỡ của B | Từ chối |
| IV03 | Đổi hiển thị EU sang UK theo nhãn cùng bảng | Vẫn một SKU, không nhân tồn |
| IV04 | Gắn ảnh sản phẩm khác | Từ chối, cho dùng lại ảnh cùng mẫu |
| IV05 | So cỡ cơ thể với chiều ngang áo phẳng | Không tự quy hai phép đo thành một |
| IV06 | Hai khách mua chiếc cuối | Chỉ một lần giữ thành công; người giữ thanh toán được |
| IV07 | Giỏ hai hãng thiếu một SKU | Không có phần giữ mới còn sót lại |
| IV08 | Hai thông báo thanh toán cùng giao dịch | Một SALE, một lần trừ tồn |
| IV09 | Hết hạn lúc kết quả chưa rõ | Giữ khoản đang xác minh, không tự nhả |
| IV10 | Nhả trước khi thu rồi nhận kết quả thu muộn | Không tái giữ; chuyển đối chiếu |
| IV11 | Trả hai món, một đạt và một lỗi | Cộng đúng một dù hoàn tiền cả hai |
| IV12 | Hủy đã trả tiền trước bàn giao rồi thử nhập lại lần hai | Không cộng trùng phần đã phục hồi |
| IV13 | Hãng giảm on_hand thấp hơn reserved | Từ chối, giữ số dư cũ |
| IV14 | Đổi phiên bản bảng cỡ | Đơn cũ giữ nhãn cỡ gốc, không tự sinh tồn mới |

Tất cả ca trên chưa chạy. Kiểm thử cạnh tranh phải dùng PostgreSQL thử riêng. Tham khảo: [PostgreSQL 18 – Unique Constraints](https://www.postgresql.org/docs/18/ddl-constraints.html#DDL-CONSTRAINTS-UNIQUE-CONSTRAINTS).
