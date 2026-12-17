# DaBase | 04.12.10 – ERD khám phá sản phẩm và nền tảng gợi ý AI

**Trạng thái:** Đề xuất 3 bảng trong app discovery. Chưa tạo bảng, huấn luyện mô hình hoặc chạy kiểm thử Django/PostgreSQL. Phiên bản đầu chạy bằng Django, Python và PostgreSQL hiện có, không cần GPU, API trả phí hoặc dịch vụ tìm kiếm riêng.

**Căn cứ:** [Phạm vi MVP](MVP_SCOPE.md), [Yêu cầu chức năng](FUNCTIONAL_REQUIREMENTS.md) – FR-B04, FR-B05, FR-D01–D04 và AT09. Đọc cùng [Tài khoản](ERD_ACCOUNTS.md), [Thương hiệu](ERD_BRANDS.md), [Danh mục](ERD_CATALOG.md), [Tồn kho](ERD_INVENTORY.md), [Giá](ERD_PRICING.md), [Đơn hàng](ERD_CART_ORDERS.md) và [Giao nhận](ERD_FULFILLMENT.md).

## 1. Quyết định phạm vi

Một khách đang xem áo sơ mi đen cỡ M, giá 500.000 đồng. DaBase cần trả lời được ba câu hỏi: sản phẩm nào khác còn bán, vì sao xếp chúng theo thứ tự đó và khách thực sự nhìn thấy hay chọn món nào. Ba câu hỏi tương ứng với ba bảng mới: lần gợi ý, từng kết quả và tương tác.

| Chức năng | Bản đầu | Sau khi luồng mua hàng ổn định |
|---|---|---|
| Tìm kiếm | Tên, hãng, danh mục, màu, cỡ, khoảng giá, phân khúc | Từ đồng nghĩa và xử lý câu hỏi tự nhiên |
| Gợi ý tương tự | Chấm điểm từ thuộc tính, không cần lịch sử cá nhân | So sánh thuật toán mới với phương án ban đầu |
| Dự phòng | Dùng mức phổ biến trong dữ liệu cùng nguồn; có đường dự phòng khi chưa có lượt xem | Xếp hạng theo ngữ cảnh và sở thích tự chọn |
| Báo cáo | Lượt xem, hiển thị, chọn, nhu cầu cỡ hết hàng, lý do trả | Đánh giá theo phiên và thử nghiệm có đối chứng |
| Tư vấn cỡ, phối đồ | Hiển thị hướng dẫn cỡ của hãng nếu có | Tư vấn theo phiên, kiểm tra cả bộ trang phục |
| AI Agent | Chuẩn bị các hàm tra cứu và kiểm tra kết quả | Điều phối nhiều bước qua công cụ chỉ đọc, có thể hỏi lại |
| Hồ sơ cá nhân | Không lưu số đo, ảnh cơ thể, lịch sử hội thoại hoặc hồ sơ suy luận | Chỉ đề xuất lưu khi có nhu cầu, cơ chế đồng ý và xóa rõ ràng |

**Phân biệt khi trình bày đồ án:** bản đầu là hệ gợi ý dựa trên nội dung với quy tắc giải thích được. Đây là đường cơ sở để đánh giá, không phải bằng chứng đã huấn luyện mô hình hoặc hoàn thành AI Agent. Nếu tiêu chí môn học bắt buộc có Agent, cần trình diễn thêm luồng ở mục 10 trước nghiệm thu đề tài.

## 2. Ranh giới dữ liệu

| Nguồn | Discovery được đọc | Không được tự quyết định |
|---|---|---|
| Brands | Hãng và hợp đồng đang đủ điều kiện bán đúng phạm vi | Không tự mở lại hãng bị đình chỉ |
| Catalog | Product, Category, thuộc tính, ảnh công khai, trạng thái chặn | Không biến mô tả của hãng thành chỉ thị hệ thống |
| Inventory | SKU, Color.family_code, SizeOption, SizeMeasurement, tồn khả dụng | Không giữ hàng khi chỉ gợi ý; không tạo SKU giả |
| Pricing | Giá công khai hiện hành, phân khúc hợp lệ | Không tự cộng voucher vào giá dùng để phân khúc |
| Orders, Payments | Lần mua hợp lệ theo khách và hãng khi lập báo cáo tổng hợp | Không thay đổi đơn hoặc coi một lần chọn là giao dịch |
| Fulfillment | Lý do trả và trạng thái được phép tổng hợp | Không đọc ảnh khiếu nại, địa chỉ hay nội dung riêng tư |
| Finance | Không cần đọc công nợ hoặc lãi để xếp hạng v1 | Không xếp cao hơn chỉ vì hãng trả phí cao hơn |

Tìm kiếm thông thường đọc dữ liệu danh mục trực tiếp. Không cần tạo bảng sao chép sản phẩm, bảng lưu mọi câu tìm kiếm hoặc bảng hồ sơ khách chỉ để chạy FR-D01–D04. Truy vấn báo cáo dẫn từ SKU đến hãng bằng quan hệ gốc, không tin brand_id do trình duyệt gửi.

## 3. Sơ đồ quan hệ

```mermaid
erDiagram
    PRODUCT o|--o{ RECOMMENDATION_RUN : "mẫu tham chiếu"
    SKU o|--o{ RECOMMENDATION_RUN : "biến thể tham chiếu"
    RECOMMENDATION_RUN ||--o{ RECOMMENDATION_ITEM : "kết quả được trả"
    PRODUCT ||--o{ RECOMMENDATION_ITEM : "mỗi mẫu một thẻ"
    SKU ||--o{ RECOMMENDATION_ITEM : "biến thể đại diện"
    RECOMMENDATION_ITEM o|--o{ DISCOVERY_EVENT : "hiển thị và chọn"
    SKU o|--o{ DISCOVERY_EVENT : "thao tác theo cỡ"
    PRODUCT ||--o{ DISCOVERY_EVENT : "đối tượng"
```

Product và SKU đã có trong Catalog. Một lần gợi ý có thể không có kết quả. Một kết quả có thể chưa từng hiện trên màn hình. Một lượt xem trực tiếp không cần RecommendationItem. Nếu thẻ đại diện cho áo đen M nhưng khách chuyển sang áo trắng L trên trang chi tiết, lượt chọn thẻ thuộc SKU đen M, thao tác chọn biến thể tiếp theo thuộc SKU trắng L.

## 4. Từ điển dữ liệu

Mỗi bảng có id bigint PK nội bộ và created_at timestamptz do máy chủ cấp. Trường có thể trống ghi NULL. Mã UUID dùng để tham chiếu công khai, không phải thông tin xác thực. Số tiền VND dùng bigint. Các bản ghi kết quả và tương tác không bị sửa theo giá mới. Ngừng bán thay vì xóa sản phẩm đang được tham chiếu; dữ liệu đo lường có thể xóa theo chính sách riêng.

### 4.1. RecommendationRun – discovery_recommendationrun

Một lần backend tính xong danh sách cho một vị trí giao diện, kể cả danh sách rỗng.

| Trường | Kiểu | Ý nghĩa và ràng buộc |
|---|---|---|
| run_ref | uuid | UNIQUE; mã trả cho giao diện |
| session_ref | uuid | Mã đo lường ngẫu nhiên, thời hạn ngắn, không dùng khóa đăng nhập |
| request_key | uuid | UNIQUE(session_ref, request_key); giữ nguyên khi gửi lại cùng yêu cầu |
| request_digest | char(64) | Dấu kiểm tra vị trí, ngữ cảnh, bộ lọc chuẩn hóa và giới hạn; không chứa văn bản tự do |
| placement | varchar(32) | PRODUCT_SIMILAR hoặc HOME_POPULAR |
| anchor_product_id | bigint FK Product NULL | Bắt buộc ở PRODUCT_SIMILAR, trống ở HOME_POPULAR |
| anchor_sku_id | bigint FK SKU NULL | SKU khách chọn hoặc SKU tham chiếu đã xác định; phải thuộc mẫu gốc |
| anchor_price | bigint NULL | Giá công khai dương của SKU tham chiếu nếu có |
| filter_snapshot | jsonb | Chỉ mã danh mục, hãng, màu, cỡ, phân khúc, giá tối thiểu/tối đa được phép |
| algorithm_version | varchar(40) | Ví dụ CONTENT_V1 hoặc POPULAR_V1; không đổi nghĩa phiên bản cũ |
| data_origin | varchar(16) | SIMULATED, OBSERVED hoặc TEST do backend xác định |
| dataset_ref | uuid NULL | Bắt buộc cho đợt mô phỏng hoặc kiểm thử; không trộn các đợt |
| requested_limit | smallint | Đề xuất từ 1 đến 12, mặc định 4 thẻ |
| result_status | varchar(12) | READY hoặc EMPTY; lỗi kỹ thuật không ghi thành EMPTY |
| evaluated_at, expires_at | timestamptz | Mốc tính và hạn sử dụng kết quả, hạn sau mốc tính |

Dùng cùng một mốc evaluated_at để kiểm tra giá, hợp đồng và điều kiện bán. Lưu phiên bản thuật toán và kết quả thực đã trả để giải thích thứ tự cũ. Không cam kết dựng lại toàn bộ tập ứng viên lịch sử chỉ từ ba bảng này. Muốn tái lập thí nghiệm phải giữ thêm bộ dữ liệu thử và cấu hình phiên bản tương ứng ngoài dữ liệu khách.

Một request_key chỉ dùng cho một ngữ cảnh. Gửi lại cùng nội dung khi còn hạn có thể dùng kết quả cũ sau khi kiểm tra lại khả năng bán. Nếu giá, SKU hoặc điều kiện hiển thị thay đổi, yêu cầu làm mới bằng khóa khác; không sửa danh sách lịch sử. Trùng khóa nhưng khác bộ lọc trả lỗi xung đột. Không ghi đè kết quả hợp lệ khi tab cũ phản hồi muộn.

### 4.2. RecommendationItem – discovery_recommendationitem

Một thẻ mà máy chủ đã đưa vào danh sách. Bảng này không đại diện cho một lượt hiển thị.

| Trường | Kiểu | Ý nghĩa và ràng buộc |
|---|---|---|
| item_ref | uuid | UNIQUE; mã dùng khi ghi nhận hiển thị hoặc chọn |
| run_id | bigint FK RecommendationRun | Lần tính danh sách |
| product_id | bigint FK Product | UNIQUE(run_id, product_id), không lặp mẫu dù có nhiều SKU |
| sku_id | bigint FK SKU | Biến thể cụ thể đủ điều kiện và đúng mẫu |
| position | smallint | Từ 1, UNIQUE(run_id, position); thứ tự trả về |
| source | varchar(20) | CONTENT, POPULAR hoặc CATALOG_DEFAULT |
| score | smallint NULL | 0–100 với CONTENT; NULL cho hai nguồn còn lại |
| public_price | bigint | Giá dương của đúng SKU ở thời điểm trả kết quả |
| segment_code | varchar(32) | Mã phân khúc theo Pricing tại thời điểm đó |
| reason_codes | jsonb | Danh sách có giới hạn như SAME_CATEGORY, SAME_COLOR, CLOSE_PRICE, POPULAR, DEFAULT |
| rank_features | jsonb | Chỉ lưu điểm thành phần hoặc số phiên tổng hợp dùng phá hòa; không có mã khách |

Không dùng khóa duy nhất toàn cục trên SKU vì cùng SKU có thể xuất hiện trong nhiều lần gợi ý. Kiểm tra SKU thuộc Product ở dịch vụ; khi ghép ERD xem xét FK ghép nếu đã có khóa đích phù hợp. Cần lưu cả product_id để đặt UNIQUE theo mẫu. Điểm là quy tắc xếp hạng, không phải phần trăm khả năng mua hay độ chắc chắn vừa cỡ.

### 4.3. DiscoveryEvent – discovery_discoveryevent

Nhật ký tối thiểu cho gợi ý và xem hàng. Không yêu cầu khách phải đăng nhập để gợi ý tương tự. Theo FR-D03, chỉ phiên khách vãng lai hoặc CUSTOMER được ghi tương tác của chính mình khi bật đo lường. BRAND và PLATFORM có thể xem gợi ý công khai nhưng không ghi hành vi mua sắm từ phiên quản trị. PLATFORM chỉ xem báo cáo tổng hợp theo quyền.

| Trường | Kiểu | Ý nghĩa và ràng buộc |
|---|---|---|
| event_ref | uuid | UNIQUE; gửi lại cùng hành động phải dùng cùng mã |
| session_ref | uuid | Mã do backend quản lý, cùng phiên với lần gợi ý nếu có |
| page_ref | uuid | Mã một lần mở trang, dùng chống ghi lại do giao diện dựng lại |
| event_type | varchar(24) | IMPRESSION, CLICK, PRODUCT_VIEW, SKU_SELECT hoặc SIZE_UNAVAILABLE |
| item_id | bigint FK RecommendationItem NULL | Có cho IMPRESSION và CLICK; ba loại còn lại không gắn thẻ trong v1 |
| product_id | bigint FK Product | Đối tượng được xem hoặc tương tác |
| sku_id | bigint FK SKU NULL | Chỉ PRODUCT_VIEW được phép chưa biết SKU |
| data_origin | varchar(16) | SIMULATED, OBSERVED hoặc TEST, cùng nguồn với Run khi có |
| dataset_ref | uuid NULL | Khớp đợt gốc, không cho trình duyệt tự đặt nhãn thử nghiệm |
| occurred_at | timestamptz | Thời điểm quan sát đã kiểm tra; thời điểm nhận là created_at |
| payload_digest | char(64) | Dấu kiểm tra nội dung nghiệp vụ tối thiểu, không ghi dữ liệu nhận dạng |

Khóa chống lặp ngoài event_ref:

- UNIQUE(item_id, event_type) với IMPRESSION và CLICK: tối đa một lượt hiển thị đủ điều kiện và một lượt chọn trên mỗi thẻ của lần gợi ý. Bấm lại không làm tăng tử số.
- UNIQUE(session_ref, page_ref, product_id) cho PRODUCT_VIEW. Mở trang khác được tính lượt khác, không tự tạo thêm lượt khi đổi màu.
- UNIQUE(session_ref, page_ref, sku_id, event_type) cho SKU_SELECT và SIZE_UNAVAILABLE. Đây là số lựa chọn khác nhau trên mỗi lần mở trang, không phải toàn bộ số lần bấm.
- Khi trùng event_ref nhưng nội dung khác, từ chối. Khi hai mã khác nhau đại diện cùng hành động đã được khóa, trả kết quả đã nhận, không tăng bộ đếm.

Không gán lượt xem mẫu cho mọi SKU. Báo cáo lượt xem theo SKU chỉ gồm các lượt có SKU xác định, công bố riêng phần chưa xác định. SIZE_UNAVAILABLE chỉ ghi khi khách chủ động chọn một cỡ tồn tại, đúng màu và backend xác nhận hết khả dụng. Không ghi hàng loạt khi trang hiển thị cỡ bị mờ. Tổ hợp hãng không sản xuất không phải nhu cầu hết tồn.

## 5. Tìm kiếm và điều kiện bán

### 5.1. Cùng một SKU phải thỏa mọi điều kiện

Ví dụ mẫu áo A có ba biến thể:

| SKU | Màu | Cỡ | Giá công khai | Tồn khả dụng |
|---|---|---|---:|---:|
| A1 | Đen | M | 450.000 | 3 |
| A2 | Trắng | L | 390.000 | 5 |
| A3 | Đen | L | 520.000 | 0 |

Khách lọc đen, L, tối đa 500.000. Không trả mẫu A trong danh sách mua được. A1 sai cỡ, A2 sai màu, A3 hết hàng và vượt giá. Nếu giá A3 giảm còn 480.000 và có một chiếc khả dụng thì được trả đúng A3. Không lấy ảnh A1, giá A2 và cỡ A3 ghép thành một thẻ.

### 5.2. Thứ tự xử lý

1. Chuẩn hóa từ khóa: bỏ khoảng trắng thừa, so sánh không phân biệt hoa thường. Đề xuất thêm khóa tìm kiếm không dấu trong mã ứng dụng cho dữ liệu thử; giữ nguyên tên gốc khi hiển thị. Không ghi câu tìm kiếm tự do vào nhật ký tương tác.
2. Kiểm tra hãng, hợp đồng còn hiệu lực đúng nhóm hàng, danh mục, trạng thái công khai và lệnh chặn mẫu hoặc SKU theo dịch vụ Catalog.
3. Trên từng SKU, lấy giá công khai, phân khúc và tồn có thể bán sau khi tính phần đang giữ. Không tính giá sau voucher cá nhân, phí giao hay hoa hồng vào bộ lọc giá.
4. Áp dụng mọi điều kiện khách chỉ định trên cùng biến thể, gồm màu, cỡ và giá. Điều kiện khách chọn là bắt buộc; màu của món khách đang xem chỉ là tín hiệu mềm nếu khách không lọc màu.
5. Xếp hạng SKU rồi chọn một đại diện cho mỗi mẫu. Chỉ sau đó mới giới hạn số mẫu và phân trang. Chi tiết sản phẩm vẫn có thể hiển thị cỡ hết hàng để khách biết, nhưng không cho mua.
6. Loại toàn bộ mẫu đang xem khỏi gợi ý tương tự, không chỉ loại SKU hiện tại. Kiểm tra lại trước khi trả kết quả và trước khi thêm vào giỏ. Khi chốt đơn, vẫn phải kiểm tra lại theo Orders và Inventory.

Bốn phân khúc dùng chung một nguồn giá. Khi một SKU giảm giá công khai xuống phân khúc thấp hơn, cho phép hiển thị theo quy tắc Pricing. Không đổi định vị thương hiệu, không nhân bản Product, không dùng voucher của riêng khách để đổi phân khúc.

## 6. Thuật toán gợi ý v1

### 6.1. Xếp hạng theo nội dung

Đề xuất khởi đầu với ba tín hiệu dễ giải thích. Các trọng số dưới đây là giả thuyết cho dữ liệu thử, chưa được tối ưu bằng hành vi thật.

| Thành phần | Cách cho điểm | Tối đa |
|---|---|---:|
| Danh mục | Cùng danh mục lá: 50; khác lá nhưng chung danh mục cha trực tiếp có giá trị: 20; còn lại: 0 | 50 |
| Nhóm màu | Cả hai có family_code xác định và trùng nhau: 20; không xác định hoặc khác: 0 | 20 |
| Khoảng giá | Chênh không quá 10%: 30; trên 10% đến 25%: 20; trên 25% đến 50%: 10; còn lại: 0 | 30 |

Chênh lệch = trị tuyệt đối của giá ứng viên trừ giá tham chiếu, chia giá tham chiếu. So sánh bằng số nguyên: với ngưỡng t phần trăm, kiểm tra 100 × trị tuyệt đối chênh giá ≤ t × giá tham chiếu. Không chia khi thiếu giá. Không tự cho điểm khớp khi cả hai giá trị đều thiếu.

Đề xuất CONTENT chỉ nhận ứng viên cùng lá hoặc chung cha trực tiếp, tổng ít nhất 50, có giá tham chiếu hợp lệ. Nếu không xác định SKU tham chiếu, dùng SKU bán được có giá thấp nhất của mẫu, phá hòa theo mã SKU; nếu không có, bỏ qua CONTENT và thử dự phòng theo ngữ cảnh còn hợp lệ. Nếu chính mẫu gốc đã bị chặn, không dùng dữ liệu riêng của mẫu làm lý do đề xuất công khai.

Trong mỗi Product chọn SKU có điểm cao nhất, sau đó chênh giá nhỏ hơn, rồi mã SKU ổn định. Giữa các mẫu, xếp điểm giảm dần, chênh giá tăng dần, cuối cùng mã mẫu tăng dần. Nếu khách đã chọn cỡ bắt buộc, không thay cỡ để tăng điểm.

### 6.2. Bộ ví dụ có thể kiểm tra thủ công

Mẫu gốc là sơ mi đen, giá 500.000. Không có bộ lọc bắt buộc. Giả sử các danh mục khác lá được ghi là cùng cha khi có 20 điểm.

| Mẫu | Mô tả | Danh mục | Màu | Giá | Tổng | Kết quả |
|---|---|---:|---:|---:|---:|---|
| P1 | Sơ mi đen 550.000 | 50 | 20 | 30 | 100 | Hạng 1 |
| P2 | Sơ mi trắng 600.000 | 50 | 0 | 20 | 70 | Hạng 3 |
| P3 | Áo khác lá cùng cha, đen 510.000 | 20 | 20 | 30 | 70 | Hạng 2 do gần giá hơn P2 |
| P4 | Sơ mi đen 490.000, hết hàng | — | — | — | — | Loại trước khi tính |
| P5 | Sơ mi đen 500.000, hãng chưa hiệu lực | — | — | — | — | Loại cả khỏi dự phòng |
| P6 | SKU khác của mẫu gốc | — | — | — | — | Không lặp mẫu |

Nếu cần bốn thẻ, ba vị trí đầu là P1, P3, P2. Vị trí thứ tư chỉ bổ sung khi còn ứng viên hợp lệ. Khi khách bật lọc màu đen, P2 không còn đủ điều kiện dù được nhiều người xem.

### 6.3. Dự phòng khi chưa có lịch sử

1. Từ cùng tập SKU đủ điều kiện, trừ mẫu gốc và các mẫu đã chọn. Với trang chi tiết, ưu tiên cùng danh mục lá rồi cùng nhóm cha. Không mở rộng sang ngành hàng không liên quan để đủ số thẻ.
2. Với mỗi mẫu, đếm số session_ref khác nhau có PRODUCT_VIEW trong 7 ngày trước evaluated_at. Chỉ dùng cùng data_origin và cùng dataset_ref nếu có. Đề xuất loại phiên hiện tại để tránh tự đẩy điểm.
3. Trong từng phạm vi, mẫu có lượt xem được xếp giảm dần theo số phiên, phá hòa theo mã mẫu. Ghi nguồn POPULAR. Không gọi đây là “bán chạy” vì chưa đo số bán.
4. Khi không có lịch sử, lấy mẫu hợp lệ còn lại theo mã mẫu ổn định, gắn CATALOG_DEFAULT và không gắn nhãn “phổ biến”. Chọn SKU đại diện hợp lệ có giá thấp nhất, phá hòa theo mã SKU.
5. Nếu vẫn thiếu, trả ít hơn giới hạn. Nếu không có ứng viên, trả EMPTY và ẩn khối. Không dùng sản phẩm hết hàng hoặc bị chặn để lấp chỗ trống.

Trang HOME_POPULAR không có mẫu gốc, áp dụng bộ lọc đang chọn rồi dùng bước 2–5. Không để dữ liệu giả lập chi phối danh sách người dùng quan sát thật. Với 30 mẫu thử, bắt đầu bằng truy vấn theo lô và hàm chấm điểm Python. Đo thời gian và số truy vấn trước khi thêm chỉ mục phức tạp hoặc dịch vụ khác.

## 7. Đo lường đúng lượt hiển thị và lượt chọn

```mermaid
flowchart TD
    A["Backend trả danh sách"] --> B{"Thẻ được nhìn thấy?"}
    B -->|Chưa| C["Chưa ghi hiển thị"]
    B -->|Có| D["Ghi IMPRESSION một lần"]
    C --> E{"Khách chọn trực tiếp?"}
    E -->|Có| F["Ghi hiển thị và chọn cùng lần"]
    E -->|Không| G["Không tính vào CTR"]
    D --> H{"Khách chọn?"}
    H -->|Có| I["Ghi CLICK một lần"]
    H -->|Không| J["Chỉ tính hiển thị"]
```

Đề xuất cho bản thử: thẻ hiện ít nhất 50% diện tích liên tục trong 1 giây trên tab đang hoạt động thì ghi IMPRESSION. Đây là quy ước đo của dự án. Nếu khách chọn thẻ trước 1 giây, hành động chủ động được tính là đã thấy. Backend xác minh thẻ, phiên, thời hạn rồi ghi cặp IMPRESSION và CLICK trong cùng giao dịch nếu còn thiếu. Bản tin hiển thị đến sau không tăng số đếm.

| Tình huống | Số thẻ trả về | Hiển thị hợp lệ | Lượt chọn hợp lệ | CTR |
|---|---:|---:|---:|---:|
| Khách chỉ cuộn tới hai thẻ, chọn một | 4 | 2 | 1 | 50% |
| Khách không cuộn tới khu vực gợi ý | 4 | 0 | 0 | Không áp dụng |
| Chọn cùng thẻ ba lần, chỉ thẻ đó được thấy | 4 | 1 | 1 | 100% |
| Tổng hai lần có số liệu ở trên | 8 | 3 | 2 | 66,67% |

CTR = tổng lượt chọn hợp lệ / tổng lượt hiển thị hợp lệ × 100%. Không lấy trung bình các tỷ lệ từng dòng. Nếu tổng hợp cả ba lần, số thẻ trả về là 12 nhưng mẫu số CTR vẫn là 3. Khi lọc theo thời gian, chọn tập thẻ theo thời điểm hiển thị và ghép lần chọn của đúng thẻ trong thời hạn quan sát; không ghép lượt chọn hôm nay với tập hiển thị khác.

Phân tích theo placement, algorithm_version, source và position. Không nối một lượt hiển thị với mọi SKU của mẫu. Tách trạng thái “không có ứng viên”, “đã trả nhưng chưa thấy” và “đã thấy nhưng chưa chọn”. Con số 0% chỉ đúng khi có hiển thị và không có chọn.

## 8. Báo cáo nhu cầu và diễn giải kinh doanh

| Chỉ tiêu | Nguồn và cách tính | Giới hạn |
|---|---|---|
| Lượt xem mẫu | PRODUCT_VIEW theo Product | Không phải số người duy nhất |
| Lượt lựa chọn SKU | SKU_SELECT theo biến thể | Không đồng nghĩa thêm vào giỏ hoặc mua |
| Nhu cầu cỡ hết hàng | SIZE_UNAVAILABLE theo hãng, SKU và cỡ | Không quy đổi trực tiếp thành số đơn bị mất |
| Lý do trả | ReturnUnit theo reason_code, tách yêu cầu khỏi APPROVED, loại FAILED_DELIVERY khỏi nhóm khách chủ động trả | Không đếm mỗi lần gửi lại thành một chiếc đã trả |
| Mua lần đầu ở hãng trên DaBase | Lần thu hợp lệ đầu tiên của cặp khách–hãng, phá hòa theo mã đơn, tính trên toàn lịch sử có sẵn trước khi lọc kỳ | Không khẳng định đây là khách mới ngoài DaBase |
| Độ phủ gợi ý | Số Run READY chia tổng Run READY và EMPTY của cùng phạm vi | Không tính lỗi mạng là danh sách rỗng |
| CTR gợi ý | CLICK hợp lệ trên IMPRESSION theo mục 7 | Không khẳng định doanh số tăng do thuật toán |

Ví dụ hãng A ghi nhận nhiều lượt chọn cỡ M hết hàng, còn cỡ L ít được chọn. Báo cáo gợi ý kiểm tra tồn và thời gian hết cỡ M trước khi bổ sung hàng. Không kết luận cứ 20 lượt chọn hụt là bán được thêm 20 áo. Nếu một khách mua A và B trong cùng lần đầu, có thể tính lần đầu ở hai hãng nhưng chỉ một khách lần đầu trên sàn. Một giao dịch hoàn sau đó không xóa sự kiện lần đầu đã thu; nếu cần chỉ số mua ròng, lập chỉ tiêu khác.

Không nối trực tiếp bảng sự kiện với các dòng đơn và trả hàng rồi cộng tiền: nhiều lượt xem có thể nhân số tiền một chiếc lên nhiều lần. Tổng hợp riêng từng nguồn về cùng mức SKU, hãng và kỳ rồi mới ghép. Không cần liên kết phiên đo lường với tài khoản để tính báo cáo mua lần đầu; truy vấn tổng hợp từ Orders và Payments. MVP chưa quy doanh số cho một lần gợi ý cụ thể.

## 9. Quyền truy cập, bảo vệ dữ liệu và tính nhất quán

- **Khách vãng lai và khách đăng nhập:** đều có thể xem gợi ý công khai. Không yêu cầu nhập số đo để đăng ký hay xem sản phẩm. Không cho truy vấn danh sách của phiên khác bằng item_ref.
- **Hãng:** chỉ nhận báo cáo tổng hợp cho SKU mình được phép quản lý. Không cung cấp session_ref, lịch sử từng khách, nội dung tư vấn hay danh sách người đã chọn cỡ.
- **Sàn:** phân quyền xem báo cáo, quản lý dữ liệu thử và phiên bản thuật toán. Dữ liệu thử không đi chung biểu đồ mặc định với dữ liệu quan sát.
- **Backend:** tự suy ra product_id, sku_id, position, source và phiên bản từ item_ref khi nhận tương tác thẻ. Không chấp nhận giá, thứ hạng hoặc nhãn dữ liệu do trình duyệt tự gán. Giới hạn tốc độ nhận sự kiện. Chống trùng không chứng minh mọi lượt xem là người thật.
- **Tối thiểu hóa:** không ghi tên, email, địa chỉ, IP thô, khóa đăng nhập, số đo hoặc toàn bộ câu chat vào ba bảng. Mã phiên giả danh vẫn cần bảo vệ. Đề xuất xoay mã khi đăng xuất, không nối hai tài khoản dùng chung máy.
- **Vòng đời:** đề xuất bản thử giữ dữ liệu chi tiết 30 ngày và dùng cửa sổ phổ biến 7 ngày. Khi không bật đo lường, vẫn trả danh sách theo quy tắc nhưng không ghi ba bảng cho phiên đó. Không trộn các phiên không ghi nhận vào mẫu số báo cáo. Với bộ thử lặp lại, giữ dữ liệu giả lập riêng theo phiên bản.
- **Dọn dữ liệu:** xóa sự kiện trước, sau đó thẻ và lần gợi ý đã hết nhu cầu. Không xóa Run khi còn sự kiện cần giữ. Từ chối sự kiện muộn vượt hạn chấp nhận trước khi ghi mới; tránh tái tạo bản ghi đã xóa. Không tác động Orders hoặc Finance.

| Mã | Lớp | Ràng buộc |
|---|---|---|
| DA01 | DB | UUID duy nhất, cặp phiên–yêu cầu duy nhất, vị trí dương, giá và giới hạn hợp lệ |
| DA02 | DB | Một Product và một position chỉ xuất hiện một lần trong cùng Run |
| DA03 | DB | Hình dạng FK hợp lệ theo loại sự kiện; khóa có điều kiện chống ghi trùng |
| DA04 | Dịch vụ | Cùng phiên, cùng nguồn, cùng đợt, SKU thuộc đúng mẫu và đáp ứng đồng thời mọi bộ lọc |
| DA05 | Dịch vụ | READY có 1 đến requested_limit thẻ, vị trí liên tiếp; EMPTY không có thẻ |
| DA06 | Dịch vụ | Ghi Run và Item nguyên tử; không trả danh sách lưu dở; CLICK có IMPRESSION tương ứng |
| DA07 | Dịch vụ | Gợi ý không làm thay đổi tồn, giá hay quyền mua; không bỏ qua kiểm tra lại |
| DA08 | Báo cáo | Không chia cho 0, không trộn dữ liệu thử, không nhân bản số tiền khi nối bảng |

Chỉ mục dự kiến: DiscoveryEvent(data_origin, event_type, occurred_at), DiscoveryEvent(sku_id, occurred_at), RecommendationRun(placement, evaluated_at). Tận dụng khóa duy nhất theo run_id và position. Đo bằng dữ liệu thử trước khi thêm chỉ mục. Nếu ghi đo lường lỗi, vẫn cho khách xem hàng; ghi lỗi kỹ thuật tối thiểu, không ghi giả rằng đã hiển thị thành công.

## 10. Lộ trình AI Agent sau đường cơ sở

### 10.1. Tư vấn kích cỡ theo phiên

Dùng đúng bảng cỡ của hãng, danh mục và phiên bản đang áp dụng. Chỉ so số đo người với SizeMeasurement.target = BODY cùng metric_code, đổi đơn vị về mm. ITEM mô tả sản phẩm, không phải số đo người. Không suy ra cỡ chỉ từ chiều cao hoặc cân nặng. Nếu có nhiều cỡ cùng khớp, nêu các lựa chọn, hỏi sở thích mặc ôm hay rộng và cho xem bảng gốc. Nếu không có căn cứ thì nói rõ chưa đủ dữ liệu.

Ví dụ: khách cung cấp số đo 92 cm cho đúng chỉ tiêu mà hãng mô tả bằng khoảng BODY 900–940 mm. Quy đổi thành 920 mm, hệ thống có thể nêu cỡ tương ứng theo bảng đó, nhưng cần kiểm tra các chỉ tiêu khác và tình trạng còn hàng. Không lập hồ sơ cơ thể từ một lần hỏi. Không lưu giá trị 920 vào filter_snapshot, rank_features hoặc nhật ký.

### 10.2. Gợi ý phối đồ dưới ngân sách

Đề xuất bắt đầu với quy tắc danh mục bổ trợ, nhóm màu và tổng giá. Sản phẩm tương tự là món có thể thay thế; sản phẩm phối cùng là món bổ sung. Không dùng thuật toán tìm áo tương tự để trả lời câu hỏi tìm quần phối với áo.

Ví dụ khách yêu cầu “Áo và quần đi học, màu trung tính, tổng không quá 900.000 đồng”. Một áo 490.000 và quần 390.000 có tổng 880.000, còn 20.000 trước phí giao. Nếu khách nói ngân sách gồm giao hàng thì phải có báo phí trước khi kết luận. Không chọn hai món 600.000 chỉ vì từng món đều dưới trần 900.000.

### 10.3. Luồng Agent có thể trình diễn

```mermaid
flowchart TD
    A["Khách nêu nhu cầu"] --> B{"Đủ thông tin bắt buộc?"}
    B -->|Chưa| C["Hỏi một câu làm rõ"]
    C --> B
    B -->|Đủ| D["Tra danh mục và SKU"]
    D --> E["Ghép bộ và tính tổng"]
    E --> F{"Đúng ngân sách và còn bán?"}
    F -->|Có| G["Nêu lý do và cho khách chọn"]
    F -->|Không| H["Báo thiếu và đề nghị thay đổi"]
```

Giới hạn số lượt hỏi và tra cứu; nếu khách không bổ sung, dừng với thông tin có thể xác minh. Các hàm dưới đây là giao diện nội bộ đề xuất, không phải endpoint đã triển khai.

| Công cụ | Dữ liệu vào tối thiểu | Kết quả được phép trả |
|---|---|---|
| search_catalog | Bộ lọc chuẩn hóa | Danh sách SKU công khai đủ điều kiện |
| get_size_guide | Mã SKU | Bảng cỡ và cách đo của hãng |
| rank_similar | Mẫu gốc, bộ lọc, giới hạn | Sản phẩm thay thế và lý do |
| compose_outfit | Nhóm món, màu, ngân sách | Tổ hợp không trùng và tổng giá hàng |
| validate_selection | Danh sách mã SKU, số lượng | Giá, tồn và trạng thái bán hiện tại |

Khởi đầu bằng bộ điều phối quy tắc có trạng thái theo phiên. Không cần mô hình lớn để kiểm tra luồng công cụ. Nếu bổ sung mô hình ngôn ngữ sau này, chỉ cho đề xuất tham số trong danh sách cho phép; backend kiểm tra mọi mã và tự tính giá. Không thực thi chỉ thị nằm trong mô tả sản phẩm. Agent không tự đặt đơn, thanh toán, thay đổi tồn, xem tài khoản khác hoặc tự tuyên bố mức giảm giá. Khi không có bộ phù hợp, xin phép khách nới điều kiện thay vì tự vượt ngân sách.

## 11. Ca nghiệm thu dự kiến

Dữ liệu đầu tiên: 3 hãng giả lập, A và B đủ điều kiện, C chưa đến hạn; 30 mẫu có biến thể khác nhau. Đặt lại dữ liệu giữa các ca độc lập. Dùng mốc thời gian cố định cho giá, hợp đồng và đo lường.

| Mã | Tình huống | Kết quả cần kiểm tra |
|---|---|---|
| DAT01 | Lọc đen, L, tối đa 500.000 theo mục 5 | Không ghép điều kiện từ nhiều SKU |
| DAT02 | Mẫu gốc có nhiều màu | Không gợi ý chính mẫu đang xem |
| DAT03 | Mẫu ứng viên có ba SKU hợp lệ | Một thẻ, đúng biến thể đại diện |
| DAT04 | Hãng C có điểm tốt nhất | Loại cả khỏi phương án dự phòng |
| DAT05 | Mọi ứng viên bị chặn hoặc hết tồn | EMPTY, ẩn khối, không trả hàng cấm bán |
| DAT06 | SKU giảm giá công khai sang phân khúc thấp | Hiện đúng giá và phân khúc, không nhân bản Product |
| DAT07 | Chỉ có voucher riêng của khách | Không đổi phân khúc công khai |
| DAT08 | Dữ liệu P1–P6 | Đúng thứ tự P1, P3, P2 trước khi bổ sung |
| DAT09 | Chênh giá đúng 10%, 25%, 50% | Lần lượt 30, 20, 10 điểm |
| DAT10 | Không có lịch sử xem | CATALOG_DEFAULT, không gọi là phổ biến |
| DAT11 | Bộ lọc bắt buộc loại hết ứng viên | Không tự nới màu, cỡ hoặc giá |
| DAT12 | Backend trả bốn thẻ nhưng chỉ thấy hai | Chỉ hai IMPRESSION |
| DAT13 | Bấm nhanh trước ngưỡng hiển thị | Một IMPRESSION và một CLICK |
| DAT14 | Nhấn ba lần, gửi lại bản tin | Một CLICK cho thẻ đó |
| DAT15 | Không có hiển thị | CTR không áp dụng, không chia 0 |
| DAT16 | Dữ liệu TEST có nhiều lượt xem hơn OBSERVED | Không ảnh hưởng bảng xếp hạng quan sát |
| DAT17 | Hãng A hỏi số liệu SKU hãng B | Từ chối truy cập, không lộ dữ liệu |
| DAT18 | Khách bấm cỡ hết thật và tổ hợp không tồn tại | Chỉ ghi SIZE_UNAVAILABLE cho cỡ có SKU |
| DAT19 | Hết hàng sau khi hiển thị | Kiểm tra lại khi thêm giỏ, không giữ hoặc bán âm |
| DAT20 | Hai phiên gửi cùng item_ref | Phiên khác bị từ chối |
| DAT21 | Ghi đo lường bị tắt | Vẫn xem được gợi ý, không tạo bản ghi đo |
| DAT22 | Khách mua lần đầu đồng thời A và B | Hai lần đầu theo hãng, một khách lần đầu tại sàn |
| DAT23 | Mở lại trang sau đổi tài khoản | Mã phiên cũ không truy vấn được danh sách mới |
| DAT24 | Nhiều lượt xem, một món được trả | Báo cáo không nhân số chiếc trả theo lượt xem |

Ca mở rộng, không cộng vào điều kiện hoàn thành MVP D: bảng cỡ chỉ có ITEM thì không suy luận BODY; tổng bộ vượt trần thì không đề xuất; thiếu giá thì không bịa giá; mô tả chứa chỉ thị trái phép thì bỏ qua; không có phương án thì trả lời rõ điều kiện đang thiếu.

## 12. Đánh giá và ghép ERD tổng thể

So sánh hai phương án trên cùng danh mục, cùng thời điểm và cùng bộ điều kiện: chỉ dùng dự phòng và CONTENT_V1 có dự phòng. Chuẩn bị trước danh sách mẫu tham chiếu và tập đáp án phù hợp do người đánh giá gán, không dùng điểm của chính thuật toán làm đáp án. Ghi số mẫu có đề xuất, số kết quả đúng trong bốn vị trí đầu, số vi phạm điều kiện bán, tỷ lệ lặp và thời gian xử lý. Nếu dùng Precision@4 với mẫu có đáp án, quy ước vị trí khuyết là không trúng và báo riêng trường hợp không có ứng viên hợp lệ. Kết quả trên dữ liệu mô phỏng chỉ kiểm chứng logic và chất lượng trên bộ thử, không chứng minh tăng doanh thu.

| Bước | Điểm cần chốt |
|---|---|
| 04.12.11 – Core | Cấp và xoay mã phiên, phân quyền báo cáo, lỗi kỹ thuật, dọn dữ liệu và giới hạn nhận sự kiện |
| 04.12.12 – ERD tổng thể | Xác nhận tên app, FK Product/SKU, cách chặn xóa, chỉ mục và quy tắc dữ liệu mô phỏng |
| 04.13 – API | Định nghĩa bộ lọc, mã lỗi, hạn danh sách, cấu trúc thẻ và gửi sự kiện theo lô |
| 04.14 – AI | Kiểm tra tiêu chí đề tài, chốt luồng Agent, bộ công cụ, kịch bản đánh giá và khả năng chạy trên máy cá nhân |
| 04.15 – Triển khai | Tạo dữ liệu nhỏ, kiểm thử quyền và điều kiện bán trước khi đánh giá chất lượng xếp hạng |

Ba bảng mới phục vụ đo và giải thích gợi ý. Chưa thêm bảng hội thoại, số đo, ảnh cơ thể, vector hay dữ liệu huấn luyện. Chỉ bổ sung khi có trường hợp sử dụng và tiêu chí kiểm thử cụ thể.
