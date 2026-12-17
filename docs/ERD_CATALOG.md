# DaBase | 04.12.03 – ERD và từ điển dữ liệu danh mục thời trang

**Trạng thái:** Thiết kế đề xuất trong app catalog, chưa tạo bảng hoặc migration. Phạm vi: mẫu sản phẩm, phân loại, ảnh và thuộc tính chung. SKU, màu, cỡ, bảng kích thước và tồn thuộc 04.12.04. Giá bán, ưu đãi và phân khúc hiển thị thuộc 04.12.05.

Đối chiếu [ERD thương hiệu](ERD_BRANDS.md), [yêu cầu chức năng](FUNCTIONAL_REQUIREMENTS.md) FR-B01–B05, FR-D01–D04, [quyền người dùng](ACTORS_AND_ROLES.md) và [phạm vi MVP](MVP_SCOPE.md).

## 1. Ba cách phân loại không được dùng thay nhau

| Câu hỏi | Dữ liệu quyết định | Ví dụ |
|---|---|---|
| Hợp đồng cho hãng bán loại hàng nào? | Mã nhóm hợp đồng ổn định + thị trường + hiệu lực | VN / APPAREL |
| Khách tìm sản phẩm ở đâu? | Danh mục duyệt dạng cây | Quần áo → Áo → Áo thun |
| Sản phẩm xuất hiện ở phân khúc giá nào? | Giá bán hiện hành của SKU đủ điều kiện, theo quy tắc 04.12.05 | Khi giảm giá, một SKU có thể chuyển phân khúc hiển thị |

**Quyết định:** không dùng tên danh mục, đường dẫn, thương hiệu hay mức giá để suy ra quyền bán. Một mẫu có đúng một danh mục chính cấp lá trong MVP. Mỗi lá có một ánh xạ tường minh đến nhóm hợp đồng. Không suy quyền từ danh mục cha. Việc đưa một mẫu vào bộ sưu tập sau này không đổi nhóm hợp đồng.

Đề xuất các mã khởi đầu: APPAREL (quần áo), FOOTWEAR (giày dép), BAGS (túi), JEWELRY (trang sức), ACCESSORIES (phụ kiện khác). Đây là dữ liệu mẫu, không phải giới hạn cố định. Túi không tự thuộc ACCESSORIES nếu đã được xếp BAGS. Nhóm mới chưa có trong phạm vi ký không được mở bán.

## 2. ERD logic

~~~mermaid
erDiagram
    CONTRACT_GROUP o|--o{ CATEGORY : "ánh xạ tại lá"
    CATEGORY o|--o{ CATEGORY : "cha và con"
    CATEGORY ||--o{ PRODUCT : "phân loại"
    BRAND ||--o{ PRODUCT : "sở hữu mẫu"
    PRODUCT ||--o{ PRODUCT_IMAGE : "minh họa"
    CATEGORY ||--o{ CATEGORY_ATTRIBUTE : "quy định"
    ATTRIBUTE ||--o{ CATEGORY_ATTRIBUTE : "áp dụng"
    ATTRIBUTE ||--o{ ATTRIBUTE_OPTION : "định nghĩa"
    PRODUCT ||--o{ PRODUCT_OPTION : "mang thuộc tính"
    ATTRIBUTE_OPTION ||--o{ PRODUCT_OPTION : "được chọn"
~~~

BRAND đã có ở 04.12.02. CONTRACT_GROUP là bảng từ điển trong catalog, không phải hợp đồng mới. Sơ đồ chỉ vẽ quan hệ nhóm với danh mục lá; nút điều hướng không có nhóm. Liên kết BrandContractScope.category_code sang ContractGroup.code được kiểm tra ở tầng nghiệp vụ, không phải FK ngược từ brands.

## 3. Từ điển dữ liệu

8 bảng dưới đây đều có id bigint tự sinh làm PK và created_at timestamptz. Mọi cột bắt buộc trừ khi ghi NULL. Chuỗi tùy chọn dùng chuỗi rỗng nếu nêu rõ. Mã nghiệp vụ viết hoa dạng ASCII, chuẩn hóa và kiểm tra trước khi lưu. Tên hiển thị dùng Unicode. Mặc định là hành vi đề xuất khi tạo bản ghi.

### 3.1. ContractGroup – catalog_contractgroup

| Cột | Kiểu | Ràng buộc và mục đích |
|---|---|---|
| code | varchar(64) | UNIQUE, trùng quy ước của BrandContractScope.category_code; bất biến sau khi sử dụng |
| name | varchar(120) | Tên nhóm, có thể đổi mà không đổi code |
| is_active | boolean | Mặc định true; tắt thì ngừng bán mới, không xóa hợp đồng hay đơn cũ |

Sàn quản lý mã này. Không dùng mã ALL. Ngừng dùng mã bằng cách tắt, không xóa và tái sử dụng. Khi duyệt phạm vi hợp đồng, kiểm tra mã tồn tại, đang dùng và đúng ý nghĩa. Khi bán, nếu không tìm được mã phù hợp thì chặn giao dịch và ghi ngoại lệ.

### 3.2. Category – catalog_category

| Cột | Kiểu | Ràng buộc và mục đích |
|---|---|---|
| parent_id | bigint FK Category NULL | NULL cho gốc; không tự trỏ hoặc tạo chu trình |
| code | varchar(64) | UNIQUE; ví dụ T_SHIRT, khác mã hợp đồng APPAREL |
| name | varchar(120) | Tên hiển thị |
| slug | varchar(160) | UNIQUE toàn cây để định tuyến đơn giản |
| node_kind | varchar(8) | BRANCH hoặc LEAF |
| group_id | bigint FK ContractGroup NULL | Bắt buộc cho LEAF; NULL cho BRANCH |
| is_active | boolean | Mặc định true; khi hiển thị phải xét cả chuỗi tổ tiên |
| sort_order | integer | Không âm; nếu bằng nhau thì xếp theo id |

Chỉ BRANCH được có con. Chỉ LEAF được gắn sản phẩm và cấu hình thuộc tính. Dịch vụ quản lý cây kiểm tra toàn bộ tổ tiên khi chuyển nhánh, tuần tự hóa các lần sửa cây đồng thời. Không tự biến lá đang có sản phẩm thành nhánh. Không cho hãng thay ánh xạ nhóm để vượt phạm vi ký.

### 3.3. Product – catalog_product

| Cột | Kiểu | Ràng buộc và mục đích |
|---|---|---|
| brand_id | bigint FK Brand | Gán theo phân công trên máy chủ; không chuyển chủ qua API sửa mẫu |
| category_id | bigint FK Category | Danh mục lá chính |
| model_code | varchar(80) | UNIQUE theo brand_id và model_code; không phải mã SKU |
| name | varchar(200) | Tên mẫu; không bắt buộc duy nhất |
| slug | varchar(220) | UNIQUE theo brand_id và slug; URL đề xuất /brands/{store_slug}/products/{slug} |
| description | text | Có thể rỗng khi nháp; cần nội dung khi công khai |
| care_instructions | text | Cho phép rỗng; hướng dẫn bảo quản khi có |
| publication_status | varchar(12) | DRAFT, PUBLISHED, HIDDEN, ARCHIVED; mặc định DRAFT |
| blocked_at | timestamptz NULL | Lệnh chặn toàn mẫu của sàn, độc lập với lựa chọn công khai của hãng |
| block_ref | varchar(120) NULL | Mã hồ sơ chặn; có cùng blocked_at hoặc cả hai NULL |
| first_published_at | timestamptz NULL | Ghi một lần khi công khai lần đầu |
| updated_at | timestamptz | Thời điểm cập nhật |

MVP dùng một hồ sơ kiểm soát tổng hợp cho mỗi mẫu đang bị chặn. Nếu có nhiều lý do, chỉ gỡ khi đã giải quyết hết trong hồ sơ, ghi lịch sử vào nhật ký. Chặn riêng một màu/cỡ thuộc SKU ở bước sau. Không chặn cả gian chỉ vì một SKU. Không lưu giá hiện hành, tồn khả dụng, phân khúc cố định hay hoa hồng tại Product.

### 3.4. ProductImage – catalog_productimage

| Cột | Kiểu | Ràng buộc và mục đích |
|---|---|---|
| product_id | bigint FK Product | Mẫu sở hữu ảnh |
| storage_key | varchar(512) | Khóa tệp tương đối, không dùng đường dẫn ổ D hoặc dữ liệu ảnh nhị phân |
| alt_text | varchar(255) | Mô tả nội dung ảnh cho người dùng |
| sort_order | integer | Không âm; sắp theo sort_order rồi id |
| is_primary | boolean | Mặc định false; tối đa một ảnh chính mỗi mẫu |
| source_ref | varchar(512) | Nguồn ảnh hoặc căn cứ được phép dùng; không tự công khai ghi chú nội bộ |

Khi công khai cần đúng một ảnh chính hợp lệ. Khi thay ảnh chính, khóa mẫu và cập nhật trong cùng giao dịch. Không xóa ảnh chính của mẫu đang công khai nếu chưa thay thế hoặc ẩn mẫu. 04.12.04 sẽ xác định liên kết ảnh với biến thể, không nhân bản ảnh cho từng cỡ. Dùng ảnh tự tạo hoặc đã được phép sử dụng cho bản thử.

### 3.5. Attribute – catalog_attribute

| Cột | Kiểu | Ràng buộc và mục đích |
|---|---|---|
| code | varchar(64) | UNIQUE; ví dụ MATERIAL, FIT, STYLE, OCCASION |
| name | varchar(120) | Tên hiển thị |
| selection_mode | varchar(8) | SINGLE chọn một hoặc MULTI chọn nhiều |
| is_active | boolean | Không cấp mới lựa chọn thuộc thuộc tính đã tắt |

Chỉ chứa thuộc tính phân loại chung cho toàn bộ mẫu. Không đưa COLOR, SIZE, giá hay tồn vào đây. Định lượng như chiều dài tay áo theo cỡ hoặc tỷ lệ thành phần vải cần dữ liệu có đơn vị riêng nếu sau này dùng để tính toán. Không mã hóa mọi thứ thành chuỗi tự do.

### 3.6. AttributeOption – catalog_attributeoption

| Cột | Kiểu | Ràng buộc và mục đích |
|---|---|---|
| attribute_id | bigint FK Attribute | Nhóm thuộc tính sở hữu |
| code | varchar(64) | UNIQUE theo attribute_id và code, ví dụ FIT / REGULAR |
| label | varchar(120) | Tên hiển thị, ví dụ Dáng tiêu chuẩn |
| is_active | boolean | Có thể chọn cho mẫu mới hay không |

Ví dụ STYLE có MINIMAL, STREETWEAR. MATERIAL có COTTON, LINEN. Không chuyển lựa chọn đã dùng sang một thuộc tính khác. Một nhãn LINEN chỉ nói mẫu có chất liệu này, không khẳng định tỷ lệ 100%.

### 3.7. CategoryAttribute – catalog_categoryattribute

| Cột | Kiểu | Ràng buộc và mục đích |
|---|---|---|
| category_id | bigint FK Category | Chỉ áp dụng cho lá cụ thể |
| attribute_id | bigint FK Attribute | UNIQUE theo cặp category_id, attribute_id |
| is_required | boolean | Bắt buộc trước khi công khai, không bắt buộc khi nháp |
| is_filterable | boolean | Cho phép hiển thị trong bộ lọc của danh mục |
| sort_order | integer | Thứ tự hiển thị không âm |

Ví dụ áo thun cần FIT và MATERIAL; túi không cần FIT. Quy tắc khai báo tại lá, không lặng lẽ kế thừa từ nhánh. Đổi yêu cầu bắt buộc phải kiểm tra trước các mẫu đang công khai bị ảnh hưởng và báo danh sách cần bổ sung.

### 3.8. ProductOption – catalog_productoption

| Cột | Kiểu | Ràng buộc và mục đích |
|---|---|---|
| product_id | bigint FK Product | Mẫu được gắn thuộc tính |
| option_id | bigint FK AttributeOption | UNIQUE theo cặp product_id, option_id |

Không lặp attribute_id đã xác định qua option_id. Dịch vụ khóa dòng Product rồi kiểm tra lựa chọn đang hoạt động, được phép trong danh mục và giới hạn SINGLE/MULTI. UNIQUE theo cặp chỉ ngăn chọn trùng cùng giá trị, không ngăn hai giá trị khác nhau của FIT. Mọi đường ghi, kể cả nhập dữ liệu thử, phải dùng cùng kiểm tra. Khi đổi danh mục phải xử lý lựa chọn không còn phù hợp trước khi công khai lại.

## 4. Quyền công khai và quyền bán

1. **Soạn nháp:** quản trị hãng còn phân công hợp lệ có thể chuẩn bị mẫu cho gian chưa mở. Sàn quản lý cây danh mục, từ điển và lệnh chặn; không tự sửa giá hãng.
2. **Kiểm tra sẵn sàng:** đủ dữ liệu bắt buộc, ảnh chính, danh mục, phạm vi hợp đồng và ít nhất một SKU hợp lệ. Dùng kết quả này khi duyệt mở gian, không yêu cầu gian đã ACTIVE để tránh vòng phụ thuộc.
3. **Hiển thị công khai:** sau khi mở, kiểm tra trạng thái PUBLISHED, không có chặn phù hợp, danh mục và nhóm còn hoạt động, hãng đủ điều kiện theo 04.12.02. Mẫu hết tồn được phép hiện trạng thái hết hàng trên trang chi tiết nếu vẫn đủ các điều kiện khác.
4. **Cho mua:** kiểm tra lại trên đúng SKU đang chọn, giá và tồn tại thời điểm chốt. Trước khi thu tiền, kiểm tra phiên bản giá và khoản giữ tương ứng. Không trừ lượng giữ của chính đơn hai lần.
5. **Đề xuất:** không gợi ý nếu không còn SKU đủ điều kiện và có thể mua. Không dùng dữ liệu gợi ý để thay thế kiểm tra bán hàng.

Phải kiểm tra quyền và trạng thái cả khi truy cập trực tiếp bằng URL, không chỉ khi lọc danh sách. Mẫu ngừng bán không làm mất tên, giá và SKU đã chốt trong lịch sử đơn.

## 5. Ví dụ xuyên suốt: một mẫu, nhiều biến thể

Hãng giả lập A có hợp đồng VN / APPAREL. Mẫu A-TEE-01 thuộc lá T_SHIRT ánh xạ trực tiếp đến APPAREL. Có MATERIAL = COTTON, FIT = REGULAR và STYLE = MINIMAL. Các dòng sau minh họa dữ liệu dự kiến cho 04.12.04–05, chưa phải bảng mới trong tệp này.

| SKU | Màu | Cỡ | Giá hiệu lực (VND) | Tồn khả dụng |
|---|---|---|---:|---:|
| A-TEE-01-BLK-M | Đen | M | 450.000 | 2 |
| A-TEE-01-WHT-L | Trắng | L | 600.000 | 1 |
| A-TEE-01-WHT-M | Trắng | M | 400.000 | 0 |

- Tìm Đen + L: không có kết quả. Không ghép màu đen của SKU thứ nhất với cỡ L của SKU thứ hai.
- Tìm Trắng + L và có hàng: mở đúng SKU giá 600.000. Không lấy giá 400.000 của SKU hết tồn để thu hút lượt nhấp.
- Đề xuất cho bốn phân khúc: dựa trên giá công khai áp dụng cho SKU trước voucher cá nhân. Mỗi mẫu xuất hiện tối đa một lần trong một phân khúc, dẫn tới SKU đủ điều kiện. Ngưỡng và xử lý khi nhiều SKU khác phân khúc sẽ chốt ở 04.12.05.
- Chuyển tên danh mục từ Áo thun thành Áo phông không đổi quyền bán. Nếu chuyển mẫu sang lá thuộc BAGS, phải kiểm tra lại và chặn công khai khi chưa có phạm vi đó.

## 6. Chỉ mục và tính toàn vẹn

| Mã | Cơ chế dự kiến |
|---|---|
| CAT01 | UNIQUE trên mã nhóm, mã danh mục, slug danh mục và mã thuộc tính; chỉ mục FK parent_id để duyệt cây |
| CAT02 | CHECK không tự trỏ cha; CHECK LEAF có group_id, BRANCH không có group_id. Dịch vụ ngăn chu trình nhiều cấp |
| CAT03 | UNIQUE(brand_id, model_code) và UNIQUE(brand_id, slug); chỉ mục tra cứu theo category_id và publication_status nếu phù hợp truy vấn |
| CAT04 | UNIQUE có điều kiện trên product_id khi is_primary = true; dịch vụ kiểm tra có đủ một ảnh chính khi công khai |
| CAT05 | UNIQUE các cặp ở mục 3.6–3.8; cân nhắc chỉ mục (option_id, product_id) cho bộ lọc sau khi đo |
| CAT06 | CHECK giá trị trạng thái hợp lệ, sort_order không âm và cặp trường chặn đồng thời có hoặc không có dữ liệu |

Ưu tiên bảo vệ dữ liệu có tham chiếu bằng PROTECT và ngừng sử dụng thay vì xóa danh mục, nhóm hàng, mẫu hoặc giá trị đã dùng. Không tự thêm chỉ mục trùng với PK, FK hay UNIQUE. Đo trên PostgreSQL thử trước khi bổ sung công cụ tìm kiếm riêng.

## 7. Dữ liệu cho tư vấn và phối đồ

Có thể dùng danh mục, chất liệu, phom, phong cách và dịp sử dụng để giải thích gợi ý. Ví dụ: cùng phong cách tối giản nhưng khác loại trang phục là ứng viên phối đồ; cùng danh mục và phom là ứng viên thay thế. Không coi hai mục tiêu này là một. Chưa cam kết vừa cỡ từ nhãn FIT, chưa thu thập ảnh cơ thể và không yêu cầu API trả phí. Thiếu dữ liệu thì hỏi thêm hoặc không đưa kết luận.

## 8. Ca nghiệm thu đề xuất

| Mã | Tình huống | Kết quả mong đợi |
|---|---|---|
| CT01 | Gán mẫu vào nhánh Quần áo | Từ chối; cần lá cụ thể |
| CT02 | Đưa một nhánh vào chính cây con của nó | Chặn chu trình, giữ nguyên cây |
| CT03 | Hãng chỉ có APPAREL tạo mẫu thuộc BAGS | Không được mở bán mẫu đó |
| CT04 | Đổi tên hiển thị của lá, giữ nguyên mã và nhóm | Không đổi phạm vi hợp đồng |
| CT05 | Hai yêu cầu đồng thời đặt ảnh chính khác nhau | Sau giao dịch, mẫu công khai có đúng một ảnh chính |
| CT06 | Thêm hai giá trị FIT loại SINGLE | Chặn giá trị thứ hai nếu không thay thế giá trị trước |
| CT07 | Thêm STYLE loại MULTI hai lần cùng một giá trị | Không tạo dòng trùng |
| CT08 | Lọc Đen + L với dữ liệu mục 5 | Không trả mẫu vì không có SKU phù hợp |
| CT09 | Sàn chặn mẫu rồi hãng yêu cầu đăng lại | Không gỡ lệnh chặn của sàn, URL trực tiếp không bán được |
| CT10 | SKU cuối cùng hết tồn | Không mua hay đề xuất, không tự đóng gian hàng |
| CT11 | Giá một SKU giảm sang phân khúc khác | Không đổi thương hiệu, hợp đồng hoặc mã mẫu |
| CT12 | Khách xem đơn cũ sau khi mẫu bị lưu trữ | Giữ dữ liệu lúc chốt, không mở lại quyền bán |

Các ca chưa chạy. Bước tiếp theo là 04.12.04 – SKU, màu, cỡ, bảng kích thước, tồn và giữ hàng. Cần xử lý cả hàng một cỡ, hàng không phân cỡ và trường hợp hai khách cùng mua chiếc cuối.
