# DaBase | 04.12.05 – ERD giá bán, phân khúc, voucher và hoa hồng

**Trạng thái:** Đề xuất cho đồ án mô phỏng bằng VND, không phải bảng giá thị trường, cam kết lợi nhuận hoặc chính sách thương mại đã áp dụng. Bổ sung 7 bảng trong app pricing. Chưa tạo bảng, migration hay giao dịch thật.

Đọc cùng [Mô hình kinh doanh](BUSINESS_MODEL.md), [Phạm vi MVP](MVP_SCOPE.md), [Hợp đồng](ERD_BRANDS.md), [Mẫu sản phẩm](ERD_CATALOG.md), [SKU và giữ tồn](ERD_INVENTORY.md) và [Yêu cầu chức năng](FUNCTIONAL_REQUIREMENTS.md) FR-B07–B14, FR-C08–C12.

## 1. Ai quyết định giá và ai chịu chi phí?

| Thành phần | Bên quyết định | Ảnh hưởng |
|---|---|---|
| Giá niêm yết SKU | Hãng sở hữu | Giá công khai khi không có giảm giá của hãng |
| Giá bán công khai sau giảm | Hãng sở hữu | Làm thay đổi phân khúc hiển thị và cơ sở tính phí |
| Voucher DaBase | Sàn theo hạn mức | Giảm tiền khách trả, không giảm cơ sở phí và tiền hãng được nhận |
| Giảm hoa hồng giai đoạn đầu | Theo chính sách gắn với hợp đồng | Giảm phí sàn thu, tăng tiền hãng nhận, không đổi giá khách thấy |
| Phí vận chuyển | Xác định theo kiện ở luồng giao nhận | Hiển thị riêng; không cộng vào giá dùng để phân khúc hoặc tính hoa hồng |

Không lưu một trường giá chung trên Product. Đọc giá đúng SKU, thị trường và thời điểm do máy chủ xác định. Dùng bigint cho số VND nguyên và integer cho tỷ lệ theo điểm cơ bản (100 điểm = 1%, 800 = 8%). Không dùng số thực nhị phân để tính tiền. Khoảng hiệu lực gồm đầu và loại cuối: starts_at ≤ t < ends_at. Khi cho phép ends_at NULL thì không có mốc kết thúc.

## 2. Bốn phân khúc trên cùng một website

Đề xuất dùng ba ngưỡng tăng dần cho bốn khoảng liên tục. Bản đầu cấu hình theo nhóm hàng hợp đồng, không phân loại cố định theo tên hãng. Cách này cho phép thử ngưỡng khác nhau cho áo, giày hoặc trang sức mà không phải đổi cấu trúc bảng.

**Ví dụ kiểm thử riêng cho APPAREL tại Việt Nam**, không phải định giá chuẩn của ngành:

| Mã | Nhãn giao diện | Giá công khai của một SKU |
|---|---|---:|
| ACCESSIBLE | Bình dân | Từ 1 đến dưới 500.000 |
| MID_RANGE | Tầm trung | Từ 500.000 đến dưới 2.000.000 |
| PREMIUM | Cao cấp | Từ 2.000.000 đến dưới 10.000.000 |
| LUXURY | Xa xỉ | Từ 10.000.000 trở lên |

Mốc 500.000 thuộc tầm trung, không xuất hiện hai lần. Không có khoảng trống giữa các mức. Tên phân khúc diễn tả mức giá hiển thị, không phải chứng nhận chất lượng hoặc đẳng cấp của thương hiệu.

1. Lọc quyền bán, danh mục, SKU có tồn khả dụng và giá hợp lệ. Khi chọn màu và cỡ, mọi điều kiện phải khớp cùng một SKU.
2. Tính giá công khai theo bản giá và chương trình của hãng có hiệu lực. Không dùng voucher cá nhân, phí giao, tiền quy đổi tham khảo hoặc giá chia bình quân sau voucher.
3. So giá với chính sách phân khúc đúng nhóm và thị trường. Thiếu chính sách thì không tự gán bình dân; vẫn cho xem ở danh mục thường nếu giá và quyền bán hợp lệ. Báo thiếu cấu hình cho sàn.
4. Mỗi SKU chỉ ở một khoảng tại một thời điểm. Một mẫu có SKU thuộc nhiều khoảng có thể xuất hiện trong nhiều khu vực, nhưng chỉ một thẻ mỗi khu vực. Chọn SKU hợp lệ rẻ nhất trong khu vực, phá hòa theo id. Thẻ phải mở đúng biến thể và đúng giá. Không dùng giá của biến thể hết hàng làm giá mồi.
5. Khi giá công khai đổi hoặc khuyến mãi hết hạn, tính lại khi đọc. Nếu dùng bộ nhớ đệm, không giữ kết quả quá mốc thay đổi tiếp theo. Trước khi đặt, luôn kiểm tra lại ở backend.

**Ví dụ:** áo giá 2.400.000, hãng giảm còn 1.900.000 thì chuyển từ cao cấp sang tầm trung. Nếu hãng vẫn bán 2.400.000 và riêng khách có voucher 500.000 thì áo vẫn ở cao cấp dù khách cũng trả 1.900.000. Hai trường hợp có dòng tiền khác nhau. Voucher lớn này chỉ dùng để minh họa, không phải đề xuất phát hành.

Trước khi chốt ngưỡng cho các nhóm khác, thử trên dữ liệu mẫu, đếm số mẫu khác nhau còn bán được mỗi khoảng và xem các trường hợp sát biên. Không tự điều chỉnh ngưỡng hằng ngày để chia đều số lượng; phân khúc sẽ khó dự đoán. MVP không cần thêm dịch vụ trả phí.

## 3. Sơ đồ quan hệ

~~~mermaid
erDiagram
    SKU ||--o{ SKU_PRICE : "lịch sử giá"
    SKU_PRICE ||--o{ BRAND_PROMOTION : "giá giảm của hãng"
    CONTRACT_GROUP ||--o{ SEGMENT_POLICY : "ngưỡng hiển thị"
    BRAND ||--o| BRAND_BENEFIT : "quyền lợi ban đầu"
    FEE_POLICY_VERSION ||--o{ BRAND_BENEFIT : "căn cứ mở đầu"
    BRAND_BENEFIT o|--o{ BUDGET_HOLD : "giữ ưu đãi phí"
    VOUCHER o|--o{ BUDGET_HOLD : "giữ voucher"
~~~

SKU, CONTRACT_GROUP và BRAND đã có từ các bước trước. Mỗi BudgetHold thuộc đúng một nguồn: BrandBenefit hoặc Voucher, không đồng thời cả hai. BrandContract.fee_policy_key liên kết logic với FeePolicyVersion.policy_key. Không thêm FK ngược từ brands sang pricing trong bản đầu. checkout_ref là mã chung với StockReservation và đơn tổng tương lai.

## 4. Từ điển dữ liệu

Mỗi bảng có id bigint tự sinh làm PK, created_at timestamptz. Các mốc thời gian dùng timestamptz. Trường bắt buộc trừ khi ghi NULL. Bản chính sách đã áp dụng không bị sửa hồi tố. Thay đổi nhạy cảm ghi người thực hiện, căn cứ, phiên bản và mã liên kết trong nhật ký.

### 4.1. SKUPrice – pricing_skuprice

| Cột | Kiểu | Quy tắc |
|---|---|---|
| sku_id | bigint FK SKU | SKU thuộc hãng được phân công |
| market_code | varchar(2) | MVP: VN |
| currency | varchar(3) | MVP: VND |
| list_amount | bigint | Giá niêm yết một đơn vị, lớn hơn 0 |
| starts_at | timestamptz | Bắt đầu áp dụng |
| ends_at | timestamptz NULL | Nếu có phải sau starts_at |
| status | varchar(12) | DRAFT, PUBLISHED, VOID |
| created_by_id | bigint FK User | Người có quyền định giá của hãng |

Mỗi SKU, thị trường, tiền tệ chỉ có một giá PUBLISHED tại một thời điểm. Đổi giá bằng cách đóng khoảng cũ và tạo dòng mới trong một giao dịch. Không thay list_amount của bản giá đã áp dụng. VOID cho bản dự kiến bị hủy trước khi bắt đầu. Không có giá hoặc có nhiều giá phù hợp thì chặn chốt món, không lấy giá 0.

### 4.2. BrandPromotion – pricing_brandpromotion

| Cột | Kiểu | Quy tắc |
|---|---|---|
| sku_price_id | bigint FK SKUPrice | Bản giá gốc cụ thể |
| campaign_code | varchar(64) | Nhóm nhiều dòng giảm giá của cùng đợt |
| sale_amount | bigint | Giá bán sau giảm, dương và nhỏ hơn list_amount |
| starts_at, ends_at | timestamptz | Khoảng hữu hạn nằm trong kỳ giá gốc |
| status | varchar(12) | DRAFT, PUBLISHED, VOID |
| created_by_id | bigint FK User | Quản trị hãng sở hữu SKU |

MVP lưu giá cuối do hãng chọn thay vì vừa lưu phần trăm vừa lưu giá cuối. Tỷ lệ hiển thị suy ra; không dùng tỷ lệ hiển thị làm tròn để tính ngược tiền. Một bản giá không có hai đợt PUBLISHED chồng nhau. Nếu kết thúc giá gốc sớm, cùng lúc kết thúc hoặc hủy lịch giảm liên quan; không chuyển ưu đãi sang giá mới một cách tự động.

### 4.3. SegmentPolicy – pricing_segmentpolicy

| Cột | Kiểu | Quy tắc |
|---|---|---|
| group_id | bigint FK ContractGroup | Nhóm hàng đã xác định tại lá danh mục |
| market_code, currency | varchar(2), varchar(3) | VN, VND |
| version | integer | Dương, duy nhất theo nhóm, thị trường, tiền tệ và phiên bản |
| mid_from | bigint | Giá bắt đầu tầm trung |
| premium_from | bigint | Giá bắt đầu cao cấp |
| luxury_from | bigint | Giá bắt đầu xa xỉ |
| starts_at, ends_at | timestamptz, timestamptz NULL | Khoảng áp dụng |
| status | varchar(12) | DRAFT, PUBLISHED, VOID |

CHECK 0 < mid_from < premium_from < luxury_from. Thiết kế ba ngưỡng gọn hơn bốn dòng cận trên/dưới khi đã cố định bốn phân khúc. Sàn quản lý ngưỡng, không thay giá hãng. Không có hai bản PUBLISHED trùng kỳ cho cùng nhóm, thị trường và tiền tệ.

### 4.4. FeePolicyVersion – pricing_feepolicyversion

| Cột | Kiểu | Quy tắc |
|---|---|---|
| policy_key | varchar(80) | UNIQUE; cùng định dạng với BrandContract.fee_policy_key |
| standard_bps | integer | Phí chuẩn đề xuất 800 |
| intro_bps | integer | Phí ưu đãi đề xuất 600 |
| intro_days | integer | 60 ngày kể từ mở bán đầu tiên |
| intro_order_limit | integer | 50 đơn con thanh toán thành công đủ điều kiện |
| intro_cap_amount | bigint | Tối đa 3.000.000 VND phí được giảm trên một hãng |
| status | varchar(12) | DRAFT, PUBLISHED, RETIRED |

CHECK 0 ≤ intro_bps ≤ standard_bps ≤ 10.000; hạn mức không âm. Giá trị 0 ở bất kỳ hạn mức ưu đãi nào nghĩa là tắt ưu đãi, không phải vô hạn. Chỉ cho gắn bản PUBLISHED vào hợp đồng mới. RETIRED không xóa điều khoản đã ký. Workflow duyệt phải tìm đúng policy_key và giữ bản cũ để truy vết.

### 4.5. BrandBenefit – pricing_brandbenefit

| Cột | Kiểu | Quy tắc |
|---|---|---|
| brand_id | bigint FK Brand | UNIQUE; một chương trình nhập sàn trong MVP |
| opening_policy_id | bigint FK FeePolicyVersion | Chính sách xác lập hạn mức ban đầu |
| starts_at, ends_at | timestamptz | Mốc đầu bằng Store.first_opened_at, mốc cuối loại trừ |
| order_limit | integer | Hạn mức số đơn con được chốt khi mở lần đầu |
| cap_amount | bigint | Tổng phí giảm tối đa, không phải khoản tiền chuyển cho hãng |

Tạo cùng giao dịch mở bán đầu tiên; không tạo lại khi đổi quản trị, tạm dừng hoặc gia hạn. Đề xuất giữ thời hạn và trần gốc; tỷ lệ tính theo phiên bản hợp đồng áp dụng tại lần chốt. Nếu thay đổi điều khoản làm quyền lợi mâu thuẫn, đưa sàn rà soát trước khi phát hành bản hợp đồng mới. Không lưu bộ đếm thứ hai trong MVP; tính tổng từ BudgetHold dưới khóa của BrandBenefit.

### 4.6. Voucher – pricing_voucher

| Cột | Kiểu | Quy tắc |
|---|---|---|
| code | varchar(48) | UNIQUE, mã chuẩn viết hoa |
| discount_amount | bigint | Mệnh giá VND dương, chỉ giảm cố định trong MVP |
| min_goods_amount | bigint | Ngưỡng tiền hàng sau giảm hãng, trước phí giao |
| budget_amount | bigint | Ngân sách tài trợ tối đa, dương |
| use_limit | integer | Số lượt tối đa toàn chương trình, dương |
| starts_at, ends_at | timestamptz | Khoảng hiệu lực hữu hạn |
| status | varchar(12) | DRAFT, PUBLISHED, PAUSED, ENDED |

Đề xuất MVP: sàn tài trợ, áp dụng toàn giỏ đủ điều kiện, tối đa một mã mỗi lần chốt, một lần dùng thành công mỗi tài khoản mỗi mã. Không áp dụng cho phí giao. Chỉ nhận khi tổng hàng lớn hơn mệnh giá để chưa phải xử lý thanh toán 0 đồng. Ngân sách còn thiếu thì báo không áp dụng được, không âm thầm giảm mệnh giá.

Bản đầu không cộng voucher sàn với ưu đãi giảm phí của hãng trên cùng lần chốt. Nếu bất kỳ đơn con nào đang hưởng ưu đãi phí, giữ quyền lợi hãng và báo khách mã không áp dụng; khách xác nhận lại giá hoặc thay đổi giỏ. Không âm thầm nâng phí của hãng. Giảm giá công khai do hãng tự chịu vẫn có thể đi với voucher sàn khi điều kiện khác đạt. Đây là lựa chọn đơn giản cho demo, chưa phải quy định thương mại thực.

### 4.7. BudgetHold – pricing_budgethold

| Cột | Kiểu | Quy tắc |
|---|---|---|
| checkout_ref | uuid | Cùng mã với đơn tổng và khoản giữ kho |
| kind | varchar(12) | INTRO_FEE hoặc VOUCHER |
| benefit_id | bigint FK BrandBenefit NULL | Bắt buộc và chỉ có đối với INTRO_FEE |
| voucher_id | bigint FK Voucher NULL | Bắt buộc và chỉ có đối với VOUCHER |
| customer_id | bigint FK User | Khách mua đã đăng nhập |
| amount | bigint | Số tiền thực giữ, lớn hơn 0 |
| status | varchar(12) | HELD, CONSUMED, RELEASED |
| expires_at | timestamptz | Mốc kiểm tra khoản giữ |
| resolved_at | timestamptz NULL | NULL khi HELD; bắt buộc khi kết thúc |
| reason_code | varchar(48) NULL | Lý do tiêu thụ hoặc giải phóng |

Một dòng INTRO_FEE tương ứng một suất của một hãng trong lần chốt, không phải một suất mỗi SKU. Một dòng VOUCHER thuộc đơn tổng, không nhân theo số hãng. Từng dòng đơn giữ phần tiền đã phân bổ riêng ở 04.12.06. Không lưu mã voucher dạng bí mật trong log.

## 5. Tính tiền và xử lý phần đồng lẻ

1. Giá công khai một đơn vị = sale_amount hợp lệ nếu có, nếu không là list_amount. Cơ sở phí dòng G = giá công khai × số lượng. Không trừ khoản giảm của hãng lần hai.
2. Phí chuẩn dòng S = làm tròn nửa lên đến đồng của G × standard_bps / 10.000. Phí ưu đãi lý thuyết I tính tương tự theo intro_bps. Dùng số thập phân chính xác hoặc phép chia nguyên cho số không âm.
3. Nếu đúng thời hạn và còn suất, giảm phí thực tế của đơn con D = min(tổng S − tổng I, hạn mức tiền còn lại). Nếu D = 0, không ghi suất giảm. Chia D theo trọng số S − I từng dòng; phí thực F = S − phần giảm được phân. Không giảm quá chênh lệch của từng dòng.
4. Voucher sàn V chia theo G trên các dòng đủ điều kiện. Với mỗi phân bổ, lấy phần nguyên trước, chia số đồng còn dư theo phần lẻ giảm dần rồi mã dòng ổn định tăng dần. Không chia khi tổng trọng số bằng 0.
5. Tiền hàng khách trả = G − phần V. Khoản phải trả hãng trước điều chỉnh = G − F. Bất biến từng dòng: tiền hàng khách trả + phần V = tiền hãng + F. Với đơn tổng, cộng phí giao khách chịu riêng.
6. Phân bổ voucher và phí xuống từng đơn vị với thứ tự cố định để hoàn từng phần. Lưu kết quả gốc; lần hoàn cuối không được lệch một đồng. Tiền khách đã nhận lại và điều chỉnh khoản phải trả là hai sự kiện khác nhau.
7. Lãi đóng góp = phí thực sau điều chỉnh − voucher thực dùng − phí thanh toán thực chịu − hỗ trợ giao theo kiện − chi phí biến đổi khác. Đây chưa phải lợi nhuận ròng. Không trừ lại D vì F đã phản ánh khoản giảm phí.

### Ca chuẩn – trả toàn bộ đơn con B

Giả định hai hãng dùng phí chuẩn 8%, không có ưu đãi nhập sàn, không tính phí giao và thuế.

| Khoản (VND) | A | B | Cả giỏ | Còn lại sau hoàn B |
|---|---:|---:|---:|---:|
| Giá sau giảm của hãng | 1.200.000 | 800.000 | 2.000.000 | 1.200.000 |
| Voucher sàn phân bổ | 60.000 | 40.000 | 100.000 | 60.000 |
| Khách trả tiền hàng | 1.140.000 | 760.000 | 1.900.000 | 1.140.000 |
| Hoa hồng | 96.000 | 64.000 | 160.000 | 96.000 |
| Hãng nhận dự kiến | 1.104.000 | 736.000 | 1.840.000 | 1.104.000 |

Sau hoàn B, sàn còn 96.000 − 60.000 = 36.000 đồng trước các chi phí khác. Phí thanh toán hoặc chi phí giao đã phát sinh có thể làm kết quả âm. Không coi 1.900.000 đồng khách trả là doanh thu sàn.

### Ca sát trần ưu đãi

Đơn con 200.000 đồng: phí 8% là 16.000, phí 6% là 12.000. Nếu trần tiền giảm còn 1.000, chỉ giảm 1.000, phí thực 15.000, hãng nhận 185.000. Ghi chính xác số tiền giảm, không hiển thị rằng hãng đã hưởng đủ 6%.

## 6. Giao dịch, chỉ mục và tình huống cạnh tranh

- Khi xuất bản giá hoặc lịch giảm, tuần tự hóa trên SKU; khi xuất bản ngưỡng thì khóa nhóm hàng. Kiểm tra các khoảng trùng sau khi khóa. UNIQUE theo ngày bắt đầu không đủ ngăn kỳ chồng lấn. Mọi đường ghi phải đi qua quy tắc này; ghi SQL ngoài dịch vụ có thể vượt kiểm tra.
- Khi chốt, khóa các nguồn hạn mức cùng thứ tự ổn định giữa các luồng. Tính số suất và tiền chưa dùng bằng hạn mức trừ những dòng HELD và CONSUMED. RELEASED không chiếm ngân sách. Giữ kho, ưu đãi, voucher và đơn trong cùng giao dịch. Gọi mô phỏng thu sau khi kết thúc giao dịch dữ liệu.
- UNIQUE có điều kiện: (checkout_ref, benefit_id) khi INTRO_FEE; checkout_ref khi VOUCHER; (voucher_id, customer_id) khi VOUCHER và trạng thái HELD hoặc CONSUMED. CHECK đúng một nguồn theo kind. Quy tắc không cộng dồn giữa hai loại dòng cần kiểm tra dưới khóa lần chốt.
- Đề xuất chỉ mục SKUPrice(sku_id, market_code, starts_at), BrandPromotion(sku_price_id, starts_at), BudgetHold(benefit_id, status) và BudgetHold(voucher_id, status). Đo trước khi thêm chỉ mục khác.
- Hạn giữ không vượt mốc thay đổi giá hoặc ưu đãi đã biết. Nếu điều kiện thay đổi trước lúc bắt đầu thu, không tự nâng giá; giải phóng lần chốt chưa thu và yêu cầu xác nhận lại. Khi chưa rõ kết quả thanh toán, giữ khoản HELD để đối chiếu; không tự nhả chỉ vì quá hạn.
- Thành công hợp lệ: HELD → CONSUMED một lần. Thất bại chắc chắn hoặc hủy trước thu: HELD → RELEASED một lần. Đề xuất không tái cấp lượt voucher hoặc suất giảm phí sau khi hoàn đơn đã thu. Báo cáo phần tài trợ thực dùng sau hoàn riêng với ngân sách đã tiêu thụ của chương trình.

## 7. Dữ liệu cần chuyển sang bước 04.12.06

Đơn tổng cần checkout_ref duy nhất, khách, thị trường, tiền tệ, tổng hàng, voucher, phí giao, tổng khách trả và mốc chốt. Đơn con lưu hãng, hợp đồng và phiên bản phí. Dòng hàng lưu mã dòng ổn định, SKU, số lượng, giá gốc, giá công khai, mã bản giá và đợt giảm, phần voucher, hai mức phí, phí thực, phần ưu đãi và khoản phải trả hãng. Giữ phân bổ từng đơn vị để trả lẻ; không tính lại theo bảng giá mới.

## 8. Ca nghiệm thu dự kiến

| Mã | Tình huống | Kết quả |
|---|---|---|
| PR01 | Giá 499.999, 500.000, 1.999.999, 2.000.000, 9.999.999, 10.000.000 | Lần lượt bình dân, tầm trung, tầm trung, cao cấp, cao cấp, xa xỉ |
| PR02 | Giảm công khai 2.400.000 xuống 1.900.000, sau đó hết hạn | Chuyển tầm trung rồi trở lại cao cấp đúng thời điểm |
| PR03 | Chỉ có voucher cá nhân làm tiền trả còn 1.900.000 | SKU giá 2.400.000 vẫn ở cao cấp |
| PR04 | SKU rẻ nhất hết tồn | Không dùng SKU này làm giá đại diện |
| PR05 | Hai bản giá cùng SKU chồng thời gian | Từ chối công bố bản xung đột |
| PR06 | Một mẫu nhiều SKU hợp lệ trong cùng phân khúc | Một thẻ, chọn đúng SKU đại diện |
| PR07 | Đơn con có ưu đãi phí và khách nhập voucher | Báo không cộng dồn, không tự tăng phí hãng hay thu khác xác nhận |
| PR08 | Hai khách cùng tranh suất thứ 50 | Tối đa một suất cuối được giữ |
| PR09 | Hạn mức còn 1.000 cho đơn 200.000 | Phí thực 15.000, hãng nhận 185.000 |
| PR10 | Voucher 10.000 chia ba đơn vị bằng giá | Phân bổ 3.334, 3.333, 3.333 theo thứ tự đã lưu |
| PR11 | Trả B trong ca chuẩn | Hoàn 760.000; đảo phí 64.000 và phải trả B 736.000; A không đổi |
| PR12 | Gửi lặp thành công hoặc hết hạn khi chưa rõ kết quả | Không trừ ngân sách hai lần, không tự cấp lại suất đang xác minh |
| PR13 | Gia hạn hợp đồng và đổi quản trị viên | Không đặt lại ngày bắt đầu, số suất hoặc trần ưu đãi |
| PR14 | Đổi giá sau khi khách đã trả tiền | Lịch sử và khoản hoàn vẫn dùng phân bổ gốc |

Tất cả ca trên là tiêu chí cần kiểm thử khi lập trình. Chưa có bằng chứng về hiệu quả thương mại thực tế. Trước khi mở rộng, cần xác nhận ngưỡng theo nhóm hàng, nguyên tắc voucher và thời hạn xử lý giao dịch chưa rõ.
