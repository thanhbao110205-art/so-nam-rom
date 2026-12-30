# Sổ nấm rơm: cách đăng lên mạng và gom số liệu về một chỗ

Phần mềm là một trang web tĩnh, không cần máy chủ và không tốn tiền. Có hai việc, làm một lần:

1. Đăng trang web lên GitHub Pages để điện thoại nào cũng mở được.
2. Nối với Google Sheet để số liệu của mọi máy chảy về một nơi.

Chưa làm việc 2 thì trang vẫn dùng được, chỉ là số liệu nằm riêng trong từng điện thoại.

## Việc 1: đăng lên GitHub Pages

1. Tạo một kho mới trên GitHub, ví dụ `so-nam-rom`. Tài khoản miễn phí cần để kho ở chế độ **Public** thì Pages mới chạy.
2. Đưa toàn bộ tệp trong thư mục này vào kho.
3. Vào **Settings**, chọn **Pages**. Ở mục **Branch** chọn `main`, thư mục `/ (root)`, rồi bấm **Save**.
4. Chờ vài phút, địa chỉ có dạng `https://ten-cua-ban.github.io/so-nam-rom/`.

Kho công khai chỉ chứa phần mềm. Số liệu, ảnh, mã nhà và vị trí nền nấm **không** nằm trong kho.

## Việc 2: nối với Google Sheet

1. Mở Google Sheets, tạo một trang tính trống, đặt tên ví dụ "Sổ nấm rơm".
2. Trong trang tính đó, chọn **Tiện ích mở rộng**, rồi **Apps Script**.
3. Xóa hết chữ có sẵn, dán toàn bộ nội dung tệp `google/Code.gs` vào.
4. Tìm dòng `const MA_NHA = 'DOI-MA-NAY';` và đổi thành mã riêng, ít nhất 10 ký tự. Đừng dùng lại mật khẩu nào đang có. Bấm **Lưu**.
5. Bấm **Triển khai**, chọn **Tùy chọn triển khai mới**, loại **Ứng dụng web**:
   - Thực thi bằng tên: **Tôi**
   - Người có quyền truy cập: **Bất kỳ ai**
6. Bấm **Triển khai**. Google hỏi quyền ghi Trang tính và Drive của bạn; đọc kỹ rồi cho phép. Vì đây là mã tự viết nên Google có thể hiện cảnh báo "chưa xác minh".
7. Chép địa chỉ ứng dụng web (kết thúc bằng `/exec`).
8. Mở trang Sổ nấm rơm trên máy bạn, vào **Cài đặt**, bấm **Nối với Google Sheet**, dán địa chỉ và mã nhà.

"Bất kỳ ai" nghĩa là ai biết địa chỉ cũng gọi được, nhưng không có mã nhà thì không đọc hay ghi được gì. Lỡ lộ mã thì đổi `MA_NHA`, triển khai lại bản mới rồi gửi link cài sẵn mới.

## Cài cho điện thoại cha mẹ

1. Trên máy bạn, vào **Cài đặt**, bấm **Tạo link cài sẵn cho máy khác**.
2. Gửi link đó qua Zalo. Link có chứa mã nhà nên chỉ gửi người trong nhà.
3. Mở link bằng **Chrome** (Android) hoặc **Safari** (iPhone), không mở ngay trong Zalo, vì trình duyệt trong Zalo có thể chặn micro và không giữ số liệu.
4. Bấm **Nối máy này**, rồi chọn người ghi trong **Cài đặt**.
5. Trong menu trình duyệt chọn **Thêm vào màn hình chính**.

Trên iPhone, ứng dụng ở màn hình chính có bộ nhớ riêng với Safari. Vì vậy sau khi thêm vào màn hình chính, mở nó rồi nối lại bằng tay ở **Cài đặt**.

## Chỉ cho cha mẹ dùng hằng ngày

1. Bấm **Nói để ghi** rồi kể như thường ngày: "Mô sáng 33, tưới 2 thùng, dòng 3 mô 41, dòng 5 hái 7 ký". Ngừng nghĩ vài giây vẫn được.
2. Nói xong thì bấm **Nói xong**, xem các món máy hiểu, sửa bằng nút cộng trừ, món nào sai hẳn thì bấm **Bỏ**.
3. Kể việc đã làm cũng được: "Hôm nay ủ rơm", "Bữa qua xuống meo", "Mua 200 cuộn rơm hết 6 triệu rưỡi". Máy hiện một thẻ vàng ghi rõ mục nào, ngày nào. Đúng thì bấm **OK**, sai thì chọn lại ở ô **Đổi mục khác**. Chưa bấm OK thì chưa ghi gì.
4. Bấm nút **OK** ở cuối để lưu. Máy hiện lại những món đã lưu. Lỡ lưu sai thì bấm **Lưu nhầm, lấy lại** ngay ở đó.
5. Thấy gì lạ thì bấm **Chụp ảnh**. Chụp xong là ảnh đã vào sổ, phần mô tả bỏ trống cũng được.

Lần đầu điện thoại sẽ hỏi quyền dùng micro, chọn **Cho phép**.

### Đã cho phép mà vẫn không nói được

Trên Android phải cho dùng micro ở **ba chỗ**: trang web, ứng dụng **Chrome**, và ứng dụng giọng nói của Google, tên tiếng Anh là **Speech Services by Google** (máy Android 11 trở xuống là ứng dụng **Google**). Chrome nhờ ứng dụng đó nghe hộ. Bấm **Bấm để nói**, máy sẽ tự dò và chỉ chỗ còn thiếu. Vào **Cài đặt** của điện thoại, **Ứng dụng**, chọn từng ứng dụng, **Quyền**, **Micro**, **Cho phép**.

### Điện thoại không có Google thì nói bằng bộ nghe riêng

Có máy, nhất là máy nội địa Trung Quốc, nghe được tiếng mà Google không trả chữ về. Vào **Cài đặt**, mục **Cách nghe giọng nói**, bấm **Tải bộ nghe riêng** (khoảng 35 MB, một lần, nên dùng wifi). Tải xong thì nói được cả khi mất mạng, tiếng nói không gửi đi đâu. Khác với Google: nói hết câu, im 2 giây thì chữ mới hiện. Bộ nghe nằm trong thư mục `nghe/`, giấy phép ghi ở `nghe/GIAY-PHEP.txt` (chỉ dùng phi thương mại).

### Nhật ký nói và tập cho máy nghe

Nút **Nhật ký** cạnh **Hôm nay** ghi lại từng câu đã lưu, theo ngày: câu máy nghe và những gì đã ghi vào sổ.

Dạy máy quen giọng nhà:
1. Vào **Nhật ký**, mục **Tập cho máy nghe**. Thêm câu cha mẹ hay nói.
2. Bấm vào câu đó, để cha mẹ đọc.
3. Máy nghe sai thì bấm **Dạy máy**, rồi đọc lại. Máy còn nghe kiểu khác thì dạy tiếp, vài lần là quen.
4. Câu trong nhật ký bị nghe sai thì bấm **Máy nghe sai câu này**, sửa lại cho đúng.

Máy không học lại giọng nói. Máy chỉ nhớ "nghe thế này thì hiểu là thế kia", và không bao giờ tự đổi con số. Nhật ký và những gì đã dạy nằm trong máy đó, không theo tệp sao lưu sang máy khác.

### Số liệu được lưu thế nào

- Bấm **Lưu** (hoặc **OK**) là số vào bộ nhớ điện thoại ngay, mất mạng vẫn lưu được. Máy chỉ báo "Đã lưu" khi số đã cất xong.
- Đang nhập mà điện thoại tắt trang, trang **Hôm nay** sẽ hiện **Có số nhập dở, chưa lưu**. Bấm **Nhập tiếp** để lấy lại. Bản nhập dở giữ 3 ngày.
- Bấm dòng **Đã lưu trong máy** ở góc trên để xem số đang nằm ở những đâu.
- Ghi xong 3 phút, hoặc vừa cất ứng dụng, máy **tự sao một bản trong máy**, giữ 7 bản gần nhất, không gồm ảnh. Lỡ xóa hết thì bấm **Lấy lại**.
- Chưa nối Google Sheet thì máy nhắc gửi những mục mới cho người nhà. Bấm **Gửi qua Zalo**, chọn Zalo, chọn người nhận. Trang web không được phép tự gửi Zalo, nên người dùng phải chọn người nhận.
- Trong **Cài đặt**, mục **Sao lưu**, ghi số Zalo người nhận một lần. Máy nào không mở thẳng Zalo được thì sẽ có nút mở đúng Zalo người đó để đính kèm tệp.
- Đổi máy thì tải tệp từ Zalo về, vào **Cài đặt**, bấm **Nhập tệp từ máy khác**.

### Dạy máy một từ

Máy biết sẵn nhiều chữ hay bị nghe sai theo giọng miền Nam: gom là rơm, mail là meo, gạ là rạ, chấu là trấu, vòng 3 là dòng 3. Gặp chữ khác thì có hai cách:

- Sửa chữ đó ngay trong ô nghe được rồi lưu. Máy tự nhớ, lần sau tự hiểu.
- Vào **Cài đặt**, mục **Từ máy hay nghe sai**, bấm **Dạy máy một từ**. Bỏ một từ cũng ở đây.

Từ đã dạy nằm riêng trong từng điện thoại.

### Đo thêm ngoài trời

Trong **Ghi số**, mở phần **Đo thêm** để ghi nhiệt độ và độ ẩm ngoài trời, nhiệt giữa đống ủ, pH và độ mặn nước. Có dụng cụ gì thì ghi cái đó. Đặt nhiệt kế trong bóng mát, cao ngang ngực, đo cùng lúc với đo mô. Có từ 8 lần đo cùng buổi trở lên thì mục **Tổng kết** mới tính được trời nóng thêm 1 độ thì mô nóng thêm bao nhiêu.

### Làm thử hai cách

Mở **Vụ này**, phần **Làm thử hai cách**, bấm **Bắt đầu làm thử**. Chọn điều muốn thử, máy ghép các dòng nằm cạnh nhau thành từng cặp rồi chọn ngẫu nhiên dòng nào làm cách mới. Mọi thứ khác giữ giống nhau, và mỗi lần hái phải cân riêng từng dòng. Có từ 5 cặp thì kết quả mới đáng tin.

### Tài liệu

Có bốn ngăn: **Kinh nghiệm** theo từng bước, **Ảnh thật**, **Nghiên cứu**, **Tin và giá**. Ô tìm sẽ tìm trong cả bốn ngăn. Tin và giá không tự cập nhật, có ghi ngày xem.

### Album ảnh nhà mình

Mở **Vụ này**, phần **Ảnh**, bấm **Mở album**. Ảnh tự nằm vào 9 ngăn theo lứa: rơm ủ, nền, meo, nụ, búp tròn, sắp nở, đã xòe, mốc và khác. Dưới mỗi ngăn có ảnh mẫu để nhìn cho dễ.

- Bấm vào một ảnh để đặt cạnh ảnh mẫu. Vụ khác có ảnh cùng lứa thì máy đem ra so luôn, bấm **So với ảnh khác** để đổi.
- Ảnh chưa có lứa nằm ở ô vàng trên cùng. Bấm vào, mỗi ảnh chọn một hình là xong. Máy có đoán theo ngày, đoán sai thì chọn lại.
- Ảnh lấy từ máy sẽ mang đúng ngày chụp nếu tệp ảnh còn giữ ngày. Ảnh gửi qua Zalo thường mất ngày, phải chọn lại.
- Ảnh gốc nằm trên máy đã chụp. Máy khác chỉ thấy ô trống có ngày, muốn xem thì mở trên Google Drive sau khi đã nối.

## Xem và phân tích số liệu

- Mỗi loại số liệu là một trang trong Google Sheet: `vu`, `rom`, `dong`, `nhatky`, `hai`, `chi`, `anh`. Lọc, vẽ biểu đồ, tải Excel như bình thường.
- Ảnh nằm trong thư mục Drive tên `Anh nam rom`.
- Muốn sửa số thì sửa trong ứng dụng. Sửa thẳng trên Sheet thì điện thoại không nhận, vì phần mềm đọc từ cột cuối `duLieu`.

## Khi sửa phần mềm

- Ngưỡng cảnh báo và phép tính: `js/phan-tich.js`
- Cách hiểu câu nói: `js/loi-noi.js`
- Bảng từ hay nghe sai theo giọng miền Nam: `js/tu-mien-nam.js`
- Tài liệu: nghiên cứu ở `js/thu-vien.js`; kinh nghiệm, tin, giá và lời chú ảnh ở `js/vung.js`
- Ảnh thật: thư mục `anh/`, lấy từ Wikimedia Commons và đã thu nhỏ. Tên người chụp, giấy phép, đường dẫn bản gốc ghi trong `js/vung.js`. Thêm ảnh thì thêm cả tên vào dòng `ANH` trong `sw.js`.
- Album: các lứa, ảnh mẫu và cách đoán lứa ở `js/album.js`
- Màu và cỡ chữ: `css/giao-dien.css`
- Hình icon: `js/hinh-mau.js`, mỗi hình một dòng, vẽ trong khung 48 x 48
- Sửa xong nhớ tăng số ở dòng `BAN` trong `sw.js` **và** dòng `PHIENBAN` trong `js/app.js` cho trùng nhau, nếu không điện thoại vẫn mở bản cũ. Số này hiện ở đầu trang **Cài đặt**.
- Trước khi đưa lên, chạy kiểm tra trên máy tính có cài Node.js: `node --test kiem-tra/tinh-toan.test.js kiem-tra/noi-nhieu-dong.test.js kiem-tra/tu-mien-nam.test.js kiem-tra/cach-noi.test.js`. Có dòng `not ok` thì chưa đưa lên. Tệp `kiem-tra/thao-tac.test.js` kiểm tra thao tác bấm, cần cài thêm Playwright.

## Giới hạn cần biết

- Nghe giọng nói cần có mạng. Máy không hỗ trợ thì dùng micro trên bàn phím.
- Dự báo thời tiết của Open-Meteo miễn phí cho mục đích phi thương mại, và hay sót mưa rào nhỏ. Số "lúc này" cập nhật 15 phút một lần khi đang mở trang, do mô hình tính cho cả vùng chứ không đo tại nền nấm.
- Trình duyệt có thể tự xóa số liệu của trang lâu ngày không mở, nên hãy nối Google Sheet hoặc gửi tệp sao lưu mỗi tuần.
- Phần mềm chỉ nhắc và so sánh. Người trồng quyết định.
