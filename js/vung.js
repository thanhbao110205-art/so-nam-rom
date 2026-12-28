/* VÙNG MÌNH: kinh nghiệm nhà nông quanh Hậu Giang, Cần Thơ, tin và giá, ảnh thật.
   Kinh nghiệm là lời kể trên báo hoặc diễn đàn, chưa phải thí nghiệm có đối chứng.
   Muốn thêm: chép một khối { ... } rồi sửa. Ảnh chỉ lấy loại được phép dùng lại, giữ tên người chụp. */
'use strict';
const VungMinh = (() => {
  const CT1 = ['Báo Cần Thơ, 15/4/2020', 'https://baocantho.com.vn/nam-rom-de-trong-loi-nhuan-cao-a120315.html'];
  const CT2 = ['Báo Cần Thơ, 16/9/2013', 'https://baocantho.com.vn/lang-diu-phong-trao-trong-nam-rom-mua-lu-a23503.html'];
  const CT3 = ['Báo Cần Thơ, 27/11/2026', 'https://baocantho.com.vn/tan-dung-rom-ra-trong-nam-huong-di-tuan-hoan-nang-cao-thu-nhap-cho-nha-nong-a222479.html'];
  const TN = ['VUSTA, 03/12/2010', 'https://vusta.vn/trong-nam-rom-o-dong-bang-song-cuu-long-p71430.html'];
  const VL = ['VUSTA, dẫn bản tin Vĩnh Long 6/2003', 'https://vusta.vn/nhung-kinh-nghiem-moi-trong-ky-thuat-trong-nam-rom-bang-cach-khong-day-p79930.html'];
  const VL2 = ['Báo Vĩnh Long, 19/01/2025', 'https://baovinhlong.com.vn/tin-moi/202501/hieu-qua-kinh-te-kha-tu-trong-nam-rom-4b54c4e/'];
  const BT = ['Vĩnh Long Online, 17/9/2020', 'https://baovinhlong.com.vn/nhip-song-dong-bang/202009/mo-hinh-trong-nam-rom-chuyen-nghiep-3022407/'];
  const HG = ['Nông nghiệp và Môi trường, 10/9/2009', 'https://nongnghiepmoitruong.vn/nhon-nhip-nghe-trong-nam-dbscl-d39321.html'];
  const LM = ['VOV, 23/3/2015', 'https://vov.vn/kinh-te/nong-dan-dbscl-thu-nhap-cao-tu-nam-rom-vu-dong-xuan-389980.vov'];
  const VX = ['VnExpress, 20/8/2023', 'https://vnexpress.net/vo-chong-mien-tay-thu-gan-nua-ty-dong-moi-nam-tu-nam-rom-4643216.html'];
  const DD = ['Diễn đàn Agriviet, 01/9/2012', 'https://agriviet.com/threads/nhung-that-bai-trong-nghe-trong-nam-rom.107337/'];
  const TH = ['Vietlinh tổng hợp, 13/9/2025', 'https://vietlinh.net/ky-thuat-va-kinh-nghiem-trong-nam-rom/'];
  const TX = ['Báo Tin tức, 30/8/2026', 'https://baotintuc.vn/rom-ra-hoi-sinh-giup-nong-dan-can-tho-lam-giau-post990360.html'];
  const LD = ['Lao Động, 04/7/2026', 'https://news.laodong.vn/thi-truong/nam-rom-80000-dongkg-nong-dan-van-tran-tro-1729633.ldo'];
  const DT = ['Võ Thành Danh và cộng sự, Tạp chí KH ĐH Đồng Tháp, 2021', 'https://dthujs.vn/index.php/dthujs/article/download/399/352/679'];
  const CAM = ['Phụ lục thuốc cấm, Bộ Nông nghiệp và Môi trường (dự thảo 10/2026)', 'https://datafiles.chinhphu.vn/cpp/files/duthaovbpl/2026/Thang10/4.2.-phu-luc-2-danh-muc-cam-su-dung.pdf'];

  /* m: 'nhieu' nhiều nơi nói giống nhau, 'khac' mỗi nơi một kiểu, 'thu' nên thử nhỏ, 'dung' đừng làm theo, '' lời kể một nơi.
     thu: mã của bài thử gợi ý trong app.js */
  const y = (noi, chu, nguon, m = '', thu = '') => ({ noi, chu, s: nguon[0], u: nguon[1], m, thu });
  const buoc = [
    { k: 'nen', ten: 'Chọn nền', hinh: 'nen', rut: 'Các nơi hay chọn nền cao, thoát nước, gần nước ngọt. Trồng mãi một chỗ thì dễ dính bệnh của vụ trước.', lam: 'Ghi ô “Vụ trước trồng gì” khi mở vụ, sau này so được nền mới với nền cũ.', y: [
      y('Thốt Nốt, Cần Thơ', 'Chọn đất cao, dễ thoát nước, gần sông.', TN, 'nhieu'),
      y('Bình Thủy, Cần Thơ', 'Trồng trên ruộng giữa hai vụ lúa, lúc ruộng khô và ít mưa thì nấm ra tốt nhất.', BT),
      y('Vĩnh Long', 'Nền vừa trồng xong nên nghỉ khoảng 6 tháng rồi mới trồng lại.', VL),
      y('Cờ Đỏ, Cần Thơ', 'Tránh chỗ gió lùa mạnh, có bạt che. Mưa thì xẻ rãnh cho nước rút.', CT1),
      y('Diễn đàn nhà nông', 'Có người hư vụ vì nền từng là trại gà, có người vì đất sét đọng nước.', DD),
    ] },
    { k: 'rom', ten: 'Mua rơm', hinh: 'cuon', anh: 'meoRom', rut: 'Rơm là chỗ nhà nông nói nhiều nhất. Rơm dính thuốc cỏ, rơm không rõ nơi lấy là lý do hư vụ hay gặp.', lam: 'Trước khi mua hỏi ruộng đó đã xịt thuốc cỏ gì, bao lâu rồi. Ghi nơi mua cho từng lô rơm.', y: [
      y('Cờ Đỏ, Cần Thơ', 'Người có 15 năm nghề cho rằng rơm quyết định khoảng 70 % chuyện được mất, nên chỉ mua rơm ruộng ít phun thuốc.', CT1, 'nhieu', 'rom'),
      y('Thốt Nốt, Cần Thơ', 'Chọn rơm khô đều, vàng. Rơm của ruộng đã xịt thuốc cỏ 2,4-D thì nấm không ra.', TN, 'nhieu'),
      y('Cần Thơ', 'Từ khi dùng rơm cắt máy, không rõ nguồn, 25–26 tấn rơm chỉ còn 200–400 kg nấm, trước đó được 500–700 kg. Nhiều hộ bỏ nghề.', CT2),
      y('Viện Lúa ĐBSCL', 'Phơi rơm ngoài ruộng khoảng 2 ngày cho khô rồi mới cuộn đem cất.', CT3),
    ] },
    { k: 'u', ten: 'Ủ rơm', hinh: 'u', rut: 'Nơi nào cũng đảo rơm, đa số có dùng nước vôi, nhưng số ngày ủ mỗi nơi mỗi khác.', lam: 'Lấy độ nóng làm chuẩn thay cho đếm ngày: đống ủ nên lên khoảng 60–70 °C. Đo rồi ghi vào ô Nhiệt đống ủ.', y: [
      y('Viện Lúa ĐBSCL', 'Ngâm rơm nước vôi 3–4 kg cho 100 lít nước, ủ 5–6 ngày, có đảo, đống ủ cần nóng khoảng 60–70 °C.', CT3, 'nhieu'),
      y('Vĩnh Long', 'Đống ủ rộng 2 m, cao 1,5 m, đảo sau khoảng 7 ngày.', VL, 'khac'),
      y('Thốt Nốt, Cần Thơ', 'Đảo sau 4–5 ngày. Đưa tay vào giữa đống thấy nóng rát là được. Đống nhỏ quá thì không đủ nóng.', TN, 'khac'),
      y('Châu Thành, Hậu Giang', 'Kê rơm trên vỉ tre, lót vôi bên dưới, có đảo. Cán bộ khuyến nông nói năng suất gần gấp đôi cách cũ.', HG, 'thu'),
    ] },
    { k: 'meo', ten: 'Chọn meo', hinh: 'meo', anh: 'meo', rut: 'Meo tốt là tơ trắng đều, dày, không đốm màu lạ, không ướt và không có mùi chua.', lam: 'Chụp ảnh bịch meo trước khi rải. Vụ nào hư còn có ảnh để xem lại.', y: [
      y('Vĩnh Long', 'Chọn bịch tơ trắng, dày, sợi thẳng. Bỏ bịch có đốm xanh, đen, cam, hoặc ướt và chua. Một bịch rải cho 3–4 m dòng.', VL, 'nhieu'),
      y('Thốt Nốt, Cần Thơ', 'Bỏ bịch có đốm đen hoặc vàng.', TN, 'nhieu'),
      y('Long Mỹ, Hậu Giang', 'Một chai meo thường cho khoảng 3–3,5 kg nấm.', LM),
      y('Diễn đàn nhà nông', 'Có người hư vụ vì dùng meo để quá 12 ngày.', DD),
    ] },
    { k: 'chat', ten: 'Chất dòng', hinh: 'dong', anh: 'meoRom', rut: 'Dòng của các nơi rộng khoảng nửa mét, cao 35–40 cm. Rơm vừa đủ thoáng thì tơ dễ ăn.', lam: 'Nhà mình rải meo giữa dòng, nơi khác rải hai mép. Thử 5 cặp dòng là biết cách nào hợp với nền nhà.', y: [
      y('Thốt Nốt, Cần Thơ', 'Dòng rộng khoảng 50 cm, cao 35–40 cm, rải meo dọc hai mép rồi phủ thêm rơm. Sau 3–4 ngày phủ một lớp rơm khô mỏng.', TN, 'khac', 'vitri'),
      y('Vĩnh Long', 'Chất dòng xuôi theo hướng gió. Mùa mưa thì dựng đứng cuộn rơm.', VL),
      y('Long Hồ, Vĩnh Long', 'Để nguyên cuộn rơm trên trụ xoay, tưới sương, nghỉ 3 đêm, lật lại rồi cấy meo. Khoảng 10 ngày có nấm, mỗi cuộn 0,8–1 kg, bớt nửa công.', VL2, 'thu'),
      y('Tân Hồng, Đồng Tháp', 'Chuột đào rơm mà chỗ đó lại nhiều nấm, nên chủ nhà lấy cây khều nhẹ cho rơm thoáng. Đây là nhà trồng trong phòng kín.', VX, 'thu', 'xop'),
    ] },
    { k: 'tuoi', ten: 'Tưới và coi trời', hinh: 'tuoi', anh: 'nu', rut: 'Số lần tưới mỗi nơi mỗi khác. Điểm giống nhau là tưới lúc trời mát và không để nước đọng trên mô.', lam: 'Bóp rơm trước khi tưới. Phần Hôm nay nhắc khi sắp mưa hoặc trưa nóng.', y: [
      y('Thốt Nốt, Cần Thơ', 'Tuần đầu trời nắng tưới mỗi ngày một lần, vào chiều mát. Tưới sáng làm mô nguội, tưới trưa thì nước bốc hơi hết.', TN, 'khac', 'tuoi'),
      y('Cờ Đỏ, Cần Thơ', 'Ngày nắng tưới 2–3 lần.', CT1, 'khac'),
      y('Miền Tây', 'Tưới giữa trưa dễ bị nấm dộp. Nước phèn, nước mặn làm hại tơ.', TH),
      y('Phước Thới, Cần Thơ', 'Ngày đêm chênh nhiệt nhiều hoặc mưa kéo dài là dễ mất công. Người trồng ở đây nói 5 năm nay năng suất giảm 30–40 % vì thời tiết.', LD),
      y('Cần Thơ', 'Tháng 5 đến tháng 10 âm lịch là lúc dễ trồng nhất.', TX, 'khac'),
      y('Thốt Nốt, Cần Thơ', 'Nên trồng ngay sau lúa Đông Xuân và từ đầu tới giữa mùa mưa. Lúc khô hạn kéo dài hay mưa dầm thì khó.', TN, 'khac'),
    ] },
    { k: 'benh', ten: 'Sâu bệnh', hinh: 'mocxanh', anh: 'moc', rut: 'Phòng từ khâu nền, rơm, meo là chính. Từ lúc ra nụ tới lúc hái thì không dùng thuốc.', lam: 'Thấy đốm lạ thì chụp ảnh, ghi vào Dấu hiệu lạ rồi so với phần Ảnh thật.', y: [
      y('Bài hướng dẫn cũ', 'Bài năm 2010 khuyên rải Furadan để trị kiến, mạt. Đừng làm theo: Furadan chứa carbofuran, chất rất độc và có tên trong phụ lục thuốc cấm. Nấm hái là ăn liền, thuốc gì cũng còn dính lại.', CAM, 'dung'),
      y('Cờ Đỏ, Cần Thơ', 'Không xịt thuốc từ lúc ra đinh ghim tới lúc hái.', CT1, 'nhieu'),
      y('Cần Thơ và Đồng Tháp', 'Khảo sát người trồng: chỉ khoảng 19 % có dùng thuốc.', DT),
      y('Diễn đàn nhà nông', 'Bỏ nhiều urê thì mọc nấm dại. Hồ nước mới xây chưa rửa kỹ và dụng cụ không khử vôi cũng làm hư vụ.', DD),
    ] },
    { k: 'hai', ten: 'Hái và bán', hinh: 'hai', anh: 'bup', rut: 'Hái lúc còn búp, hái hai lần một ngày. Giờ hái và ngày rằm ảnh hưởng nhiều tới giá.', lam: 'Ghi giá mỗi lần bán. Vài vụ là biết nên canh xuống meo để hái trúng rằm hay không.', y: [
      y('Vĩnh Long', 'Bắt đầu hái từ ngày 10–13, mỗi ngày hái 2 lần.', VL, 'nhieu'),
      y('Thốt Nốt, Cần Thơ', 'Ngày 12–13 bắt đầu xem. Hái tai lớn, chừa tai nhỏ, đậy rơm lại rồi tưới tiếp cho đợt sau.', TN, 'nhieu'),
      y('Long Mỹ, Hậu Giang', 'Hái đêm bán cho thương lái được 40.000–43.000 đồng, hái sáng bán chợ chỉ 27.000–30.000 đồng một kg (giá năm 2015).', LM),
      y('Bình Thủy, Cần Thơ', 'Rằm và Tết giá lên 70.000–80.000 đồng một kg (năm 2020).', BT),
    ] },
  ];
  const MUC = { nhieu: 'Nhiều nơi nói giống nhau', khac: 'Mỗi nơi một kiểu', thu: 'Nên thử nhỏ trước', dung: 'Đừng làm theo' };

  const tin = [
    { ngay: '22/12/2026', t: 'Thương lái ở An Giang mua gần 70.000 đồng một kg', y: 'Giá thu mua nấm rơm tại An Giang, sát lễ Giáng sinh.', s: 'Tuổi Trẻ', u: 'https://tuoitre.vn/gia-ca-dau-ngay-man-an-phuoc-giam-gia-sau-tiec-giang-sinh-o-tphcm-gia-hang-trieu-dong-100261222094518379.htm' },
    { ngay: '19/12/2026', t: 'Nấm rơm ở chợ TP.HCM giảm hơn 40 % so với tháng trước', y: 'Còn khoảng 80.000 đồng một kg, tháng trước có lúc 140.000 đồng. Tháng 11 mưa nhiều nên ít nấm, tháng 12 trời thuận hơn nên hàng về nhiều.', s: 'Tuổi Trẻ', u: 'https://tuoitre.vn/gia-ca-dau-ngay-trung-ga-nam-rom-gia-mem-hoa-tet-bat-dau-vao-vu-100261219095736844.htm' },
    { ngay: '27/11/2026', t: 'Viện Lúa ĐBSCL ở Cần Thơ giới thiệu cách trồng nấm từ rơm', y: 'Mỗi mét dòng được trung bình khoảng 1,5 kg nấm tươi, hái từ ngày 10–14. Đây là chỗ gần nhà để hỏi kỹ thuật.', s: 'Báo Cần Thơ', u: CT3[1] },
    { ngay: '30/8/2026', t: 'Cần Thơ có hơn 1.000 ha nấm rơm', y: 'Mỗi năm hơn 10.000 tấn. Một hộ ở Thới An Đông trồng 800–900 cuộn, có lúc hái khoảng 200 kg một ngày. Báo Lao Động tháng 7 lại ghi hơn 2.500 ha, nên hai số này chưa khớp.', s: 'Báo Tin tức', u: TX[1] },
    { ngay: '04/7/2026', t: 'Giá cao nhưng người trồng ở Phước Thới vẫn lo', y: 'Loại 1 khoảng 80.000 đồng một kg. Năng suất giảm vì thời tiết, rơm có lúc khan và mắc.', s: 'Lao Động', u: LD[1] },
    { ngay: '23/9/2025', t: 'Ngày hội nông dân trồng nấm rơm ở HTX Tiến Thuận', y: 'IRRI và ngành nông nghiệp Cần Thơ làm mẫu trồng trong nhà và ngoài trời, khoảng 300 người dự. HTX này được 750–900 kg nấm từ 500–600 cuộn rơm.', s: 'IRRI', u: 'https://www.irri.org/news-and-events/news/waste-wealth-vietnams-circular-economy-turns-rice-straw-farmer-income-boost' },
    { ngay: '17/3/2025', t: 'Rơm ở Hậu Giang khoảng 13.000 đồng một cuộn', y: 'Cuộn 18–20 kg, sau vụ lúa Đông Xuân. Mỗi công ruộng được khoảng 14–15 cuộn. Giá này là tại ruộng, chưa tính chở.', s: 'Nhân Dân', u: 'https://nhandan.vn/hieu-qua-kinh-te-tu-tan-dung-rom-ra-post865566.html' },
    { ngay: '02/10/2023', t: 'Phim: nông dân Long Mỹ trồng nấm rơm rồi ủ rơm làm phân', y: 'Có hình ảnh thật ở Long Mỹ. Hậu Giang từng hỗ trợ một nửa vốn ban đầu cho 16 hộ trong năm 2022.', s: 'Nông nghiệp và Môi trường', u: 'https://nongnghiepmoitruong.vn/video/mo-hinh-nong-nghiep-tuan-hoan-chi-phi-thap-loi-nhuan-cao-tv362352.html' },
  ];
  /* Giá báo ghi, nghìn đồng một kg. cho: giá ngoài chợ, còn lại là giá thu mua tại vùng trồng */
  const gia = [
    { t: '3/2015', noi: 'Long Mỹ', a: 27, b: 43 }, { t: '9/2017', noi: 'Lai Vung', a: 33, b: 35 }, { t: '1/2022', noi: 'Miền Tây', a: 45, b: 50 },
    { t: '11/2025', noi: 'Cần Thơ, búp', a: 60, b: 75 }, { t: '4/2026', noi: 'Đồng Tháp, loại 1', a: 80, b: 85 }, { t: '8/2026', noi: 'Cần Thơ, búp', a: 60, b: 70 },
    { t: '11/2026', noi: 'Chợ TP.HCM', a: 90, b: 110, cho: true }, { t: '19/12/2026', noi: 'Chợ TP.HCM', a: 80, b: 80, cho: true }, { t: '22/12/2026', noi: 'An Giang', a: 70, b: 70 },
  ];

  /* ẢNH THẬT: lấy từ Wikimedia Commons, bản thu nhỏ nằm trong thư mục anh/, tên tệp là mã k. p: đường dẫn bản gốc, g: giấy phép */
  const A = (k, nhom, p, ten, chu, tg, g, noi, them = {}) => ({ k, nhom, p, ten, chu, tg, g, noi, ...them });
  const anh = [
    A('nu', 0, '0/0c/Volv_volvacea_yogya_DSC_0969.jpg', 'Từ nụ tới nấm dù trên cùng một mô', 'Chấm trắng li ti là đinh ghim. Tai xám đen, tròn, còn kín là búp. Ba tai lớn phía trên đã xòe thành nấm dù, bán không được giá.', 'Kembangraps', 'CC BY-SA 4.0', 'Yogyakarta, Indonesia'),
    A('nuRom', 0, '5/51/Pala_chhatu.JPG', 'Búp mọc trên rơm đã mục', 'Búp thường mọc theo cụm 2–3 tai. Đầu búp xám, phần dưới trắng.', 'Swetapadma07', 'CC BY-SA 3.0', 'Ấn Độ'),
    A('bup', 0, '1/14/Straw_mushrooms.jpg', 'Búp tròn, còn kín', 'Lứa đẹp để bán: tròn, chắc, vỏ bao chưa nứt.', 'Fumikas Sagisavas', 'CC0', 'Ngoài chợ'),
    A('trung', 0, 'd/d9/Mini_straw_mushrooms.jpg', 'Búp nhỏ, nhiều tai đã thuôn dài', 'Tai thuôn như quả trứng là sắp nứt bao. Gốc còn dính rơm, cần gọt sạch trước khi cân.', 'Fumikas Sagisavas', 'CC0', 'Ngoài chợ'),
    A('nut', 0, 'f/fc/StrawMushroom.jpg', 'Nhiều tai đã rách bao', 'Chỗ trắng lộ ra là vỏ bao đã rách hoặc tróc. Hái trễ là dễ ra như vậy.', 'Chong Fat', 'Phạm vi công cộng', 'Ngoài chợ', { lon: 'goc' }),
    A('cho', 0, '4/4a/Het_fang.jpg', 'Nấm búp chia phần ngoài chợ', 'Búp cỡ đều, gốc đã gọt, xếp từng phần trên lá.', 'Mattes', 'Phạm vi công cộng', 'Thái Lan, 2007'),
    A('gia', 0, '7/73/Volvariella_volvacea_%28Bul.%29_Singer_%281951%29_%2816265718515%29.jpg', 'Nấm già đã xòe hết', 'Phiến bên dưới chuyển nâu hồng, gốc còn bao. Tới lúc này thì không bán được.', 'Len Worthington', 'CC BY-SA 2.0', 'Chaiyaphum, Thái Lan'),
    A('meo', 1, '7/72/Volvariella_volvacea_paddy_straw_mushroom_spawn.jpg', 'Bịch meo giống nấm rơm', 'Tơ trắng mờ phủ đều quanh từng mảnh, không thấy đốm xanh, đen hay cam. Nhãn bịch này in chữ Việt.', 'Zenyrgarden', 'CC BY-SA 4.0', 'Chụp năm 2021'),
    A('meoRom', 1, '2/29/Volvariella_volvacea_mushroom_spawn_on_straw.jpg', 'Meo rải trên rơm', 'Meo đã bẻ tơi, rải lên lớp rơm ẩm. Đây là rổ trồng thử nhỏ, không phải dòng ngoài trời.', 'Zenyrgarden', 'CC BY-SA 4.0', 'Trồng thử trong rổ'),
    A('muc', 2, 'c/c0/Unid_Mushrooms_CB001.JPG', 'Nấm mực', 'Mũ mỏng, xám trắng, mép tưa rồi chảy nước đen như mực. Thấy thì nhổ sớm, nó giành ăn với nấm rơm.', 'Donkey shot', 'CC BY-SA 4.0', 'Đống phân ủ ở Đức'),
    A('moc', 2, '7/73/Trichoderma_viride_101528625.jpg', 'Mốc xanh (Trichoderma)', 'Lúc đầu là đốm trắng, sau hóa xanh đậm ở giữa. Ảnh chụp trên gỗ, trên rơm nhìn cũng tương tự.', 'Eileen Laidlaw', 'CC0', 'Trên gỗ mục'),
    A('doc', 2, '4/4a/2011-10-26_Amanita_phalloides_%28Fr.%29_Link_177883.jpg', 'Nấm tử thần, lúc non rất giống nấm rơm', 'Một loài nấm cực độc, xếp từ non tới già, cùng họ với nấm độc tán trắng ở Việt Nam. Mấy tai non bên trái cũng tròn trắng, có bao ở gốc. Nhìn mắt không chắc được, nên chỉ hái nấm mọc trên dòng nhà mình đã cấy.', 'Justin Pierce', 'CC BY-SA 3.0', 'California, Mỹ', { gap: true }),
    A('baotu', 2, '8/85/Spore_print.jpg', 'Bột bào tử nấm rơm màu nâu hồng', 'Úp mũ nấm già lên giấy trắng một đêm thì ra bột này. Nấm tử thần cho bột trắng. Cách này chỉ để học, đừng dùng để quyết định ăn hay không.', 'Eric Guinther', 'CC BY-SA 3.0', 'Hawaii, Mỹ', { goc: true }),
    A('trong', 2, 'b/b4/Strawmushroomsphoto.jpg', 'Bên trong một búp nấm', 'Tai bên phải bổ ra thấy cái mũ nhỏ nằm trong vỏ bao. Đây là nấm đông lạnh trồng ở Việt Nam, bán qua Mỹ.', 'Badagnani', 'CC BY 3.0', 'Nấm Việt Nam'),
  ];
  const NHOMANH = ['Nấm rơm qua từng lứa', 'Meo và rơm', 'Nhận biết, đừng nhầm'];
  const GP = { 'CC BY-SA 4.0': 'by-sa/4.0', 'CC BY-SA 3.0': 'by-sa/3.0', 'CC BY-SA 2.0': 'by-sa/2.0', 'CC BY 3.0': 'by/3.0', CC0: 'zero' };
  const ten = a => a.p.split('/').pop();
  const src = a => `anh/${a.k}.jpg`;
  const trang = a => 'https://commons.wikimedia.org/wiki/File:' + ten(a);
  const giayPhep = a => GP[a.g] === 'zero' ? 'https://creativecommons.org/publicdomain/zero/1.0/' : GP[a.g] ? `https://creativecommons.org/licenses/${GP[a.g]}/` : trang(a);
  /* Số và đơn vị luôn đứng chung một hàng */
  const dinh = t => t.replace(/(\d) (°C|%|m|kg|tấn|cm|ngày|bịch)(?![\p{L}\d])/gu, '$1\u00a0$2');
  for (const o of [...buoc, ...buoc.flatMap(b => b.y), ...tin, ...anh]) for (const k of ['chu', 'rut', 'lam', 't', 'y']) if (typeof o[k] === 'string') o[k] = dinh(o[k]);
  return { buoc, MUC, tin, gia, anh, NHOMANH, src, trang, giayPhep };
})();
if (typeof module !== 'undefined') module.exports = VungMinh;
