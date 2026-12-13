# TÀI LIỆU HƯỚNG DẪN SỬ DỤNG HỆ THỐNG
## SMART RESTAURANT POS & KDS (Dành cho Khách hàng F&B)

> **Đối tượng sử dụng:** Chủ nhà hàng / Chủ chuỗi F&B, Quản lý chi nhánh, Nhân viên Thu ngân, Đội ngũ Bếp / Pha chế và Thực khách tại bàn.  
> **Phạm vi tài liệu:** Hướng dẫn vận hành chi tiết từng phân hệ, cơ chế hoạt động thời gian thực của hệ thống, toàn bộ công thức tính toán áp dụng trong phần mềm và bảng tra cứu dữ liệu Đầu vào (Input) – Đầu ra (Output).

---

## MỤC LỤC
1. [Tổng quan hệ thống & Phân quyền vận hành](#1-tổng-quan-hệ-thống--phân-quyền-vận-hành)
2. [Cách hệ thống hoạt động (Luồng nghiệp vụ & Đồng bộ Realtime)](#2-cách-hệ-thống-hoạt-động-luồng-nghiệp-vụ--đồng-bộ-realtime)
3. [Hướng dẫn sử dụng chi tiết theo từng vai trò](#3-hướng-dẫn-sử-dụng-chi-tiết-theo-từng-vai-trò)
4. [Toàn bộ công thức tính toán được sử dụng trong hệ thống](#4-toàn-bộ-công-thức-tính-toán-được-sử-dụng-trong-hệ-thống)
5. [Bảng tra cứu Input – Xử lý – Output theo từng chức năng](#5-bảng-tra-cứu-input--xử-lý--output-theo-từng-chức-năng)
6. [Xử lý sự cố thường gặp & Lưu ý khi bàn giao vận hành thật](#6-xử-lý-sự-cố-thường-gặp--lưu-ý-khi-bàn-giao-vận-hành-thật)

---

## 1. Tổng quan hệ thống & Phân quyền vận hành

**Smart Restaurant POS & KDS** là giải pháp quản trị vận hành nhà hàng F&B khép kín theo thời gian thực (Realtime), kết nối liền mạch **4 điểm chạm**:

1. **Thực khách tại bàn (E-Menu QR):** Quét mã QR riêng của bàn để xem thực đơn, tùy biến món ăn, gửi đơn thẳng xuống bếp, theo dõi tiến độ chế biến và gọi thanh toán.
2. **Khu vực Bếp & Pha chế (KDS – Kitchen Display System):** Tự động phân luồng món về đúng trạm (**Bếp Nóng**, **Bếp Lạnh**, **Quầy Pha Chế**), cảnh báo trễ món theo thời gian chuẩn và tự động trừ kho khi hoàn thành.
3. **Quầy Thu ngân (POS):** Quản lý sơ đồ bàn trực quan, cấp mã QR bàn, thêm món tại quầy, chuyển/gộp/tách bàn, áp dụng chiết khấu, in phiếu tạm tính và thu tiền (Tiền mặt, VietQR động, Thẻ).
4. **Quản trị Kho BOM & Chuỗi chi nhánh (Admin Portal):** Thiết lập công thức định lượng (BOM) cho từng món ăn, kiểm soát giá vốn (COGS), tồn kho chi nhánh, nhật ký trừ kho tự động và xem thống kê toàn chuỗi.

### 1.1. Các màn hình chính & Quyền truy cập (RBAC)

Hệ thống áp dụng phân quyền theo vai trò (**RBAC**) và **khóa phạm vi theo chi nhánh** (nhân viên chi nhánh nào chỉ thao tác dữ liệu tại chi nhánh đó):

| Phân hệ / Đường dẫn | Đối tượng sử dụng | Vai trò được phép truy cập | Chức năng chính |
| :--- | :--- | :--- | :--- |
| **Cổng nhà hàng 3D** (`/`) & **Danh sách bàn** (`/table`) | Mọi người | Công khai | Chọn chi nhánh, xem sơ đồ bàn 3D, vào bàn nhanh hoặc chuyển sang Cổng đăng nhập nội bộ |
| **E-Menu gọi món tại bàn** (`/table/[id]?t=...`) | Thực khách | Công khai (yêu cầu mã QR hợp lệ của bàn) | Xem menu, tùy biến món, đặt nhiều đợt, xem tiến độ nấu, gọi phục vụ / gọi thanh toán |
| **Cổng đăng nhập nội bộ** (`/login`) | Toàn bộ nhân viên | Nhân viên có tài khoản | Đăng nhập bằng Tên đăng nhập hoặc Email; hệ thống tự điều hướng đến đúng màn hình theo vai trò |
| **Quầy Thu ngân POS** (`/pos`) | Thu ngân, Quản lý | `CASHIER`, `ADMIN` *(Backend hỗ trợ thêm `MANAGER`, và `WAITER` cho in tạm tính)* | Sơ đồ bàn, cấp QR bàn, thêm món, đổi/gộp/tách bàn, in tạm tính, chốt thanh toán |
| **Màn hình Bếp KDS** (`/kds`) | Bếp chính, Phụ bếp, Pha chế | `COOK`, `ADMIN` *(Backend hỗ trợ thêm `MANAGER`, `CASHIER`)* | Nhận vé món realtime theo trạm, gộp món cần nấu, đánh dấu Đang nấu / Xong (tự trừ kho BOM) |
| **Quản trị Kho BOM & Chuỗi** (`/admin`) | Chủ quán, Quản lý chi nhánh | `ADMIN`, `MANAGER` | Quản lý công thức BOM, nhập kho, xem nhật ký trừ kho, xem báo cáo chi nhánh & toàn chuỗi (chỉ xem) |

### 1.2. Tài khoản mẫu khi nhận bàn giao (Môi trường cài sẵn 3 chi nhánh)

Khi mới nhận bàn giao hệ thống, dữ liệu mẫu gồm **3 chi nhánh** (TP.HCM – 12 bàn, Hà Nội – 10 bàn, Đà Nẵng – 8 bàn) với mật khẩu khởi tạo mặc định `123456`:

| Chi nhánh | Quản lý / Admin (`/admin`) | Thu ngân (`/pos`) | Bếp KDS (`/kds`) |
| :--- | :--- | :--- | :--- |
| **Chi nhánh 1 – Quận 1 (TP.HCM)** | `admin_hcm` / `admin.hcm@smartpos.vn` | `cashier_hcm` / `cashier.hcm@smartpos.vn` | `kitchen_hcm` / `kitchen.hcm@smartpos.vn` |
| **Chi nhánh 2 – Cầu Giấy (Hà Nội)** | `admin_hn` / `admin.hn@smartpos.vn` | `cashier_hn` / `cashier.hn@smartpos.vn` | `kitchen_hn` / `kitchen.hn@smartpos.vn` |
| **Chi nhánh 3 – Hải Châu (Đà Nẵng)** | `admin_dn` / `admin.dn@smartpos.vn` | `cashier_dn` / `cashier.dn@smartpos.vn` | `kitchen_dn` / `kitchen.dn@smartpos.vn` |

---

## 2. Cách hệ thống hoạt động (Luồng nghiệp vụ & Đồng bộ Realtime)

### 2.1. Vòng đời khép kín của một bàn ăn

```mermaid
flowchart LR
    A["Bàn trống<br/>(AVAILABLE)"] -->|"Thu ngân cấp QR / Khách gửi đơn đầu tiên"| B["Đang có khách<br/>(OCCUPIED / Session OPEN)"]
    B -->|"Gửi đơn vào hệ thống"| C["Phân luồng trạm KDS<br/>(Bếp Nóng / Lạnh / Pha Chế)"]
    C -->|"Bếp bấm Nấu (COOKING)"| D["Đang chế biến"]
    D -->|"Bếp bấm Xong (READY) / Hoàn tất vé"| E["Tự động trừ kho BOM<br/>& Đồng bộ Hết hàng/Còn hàng"]
    E -->|"Khách gọi thêm đợt 2+"| B
    E -->|"Tất cả món đã xong → Khách gọi thanh toán"| F["Chờ thanh toán<br/>(PENDING_PAYMENT)"]
    F -->|"Thu ngân chốt Bill (Tiền mặt / VietQR / Thẻ)"| G["Đóng phiên (CLOSED)<br/>Lưu hóa đơn (PAID)<br/>Thu hồi QR cũ"]
    G --> A
```

### 2.2. Các cơ chế tự động cốt lõi của hệ thống

1. **Đồng bộ thời gian thực (WebSocket / Socket.IO):**
   Hệ thống tự động chia luồng kết nối thành 4 nhóm kênh riêng biệt để đảm bảo tốc độ tức thì và không gửi nhầm dữ liệu giữa các chi nhánh:
   - Kênh toàn chi nhánh (`branch_<branchId>`): cập nhật sơ đồ bàn, cảnh báo tồn kho thấp, khóa/mở món trên thực đơn.
   - Kênh Quầy Thu ngân (`pos_<branchId>`): nhận đơn mới, cập nhật tiến độ món từ bếp, chuông báo khách gọi thanh toán, trạng thái hoàn tất thanh toán.
   - Kênh từng Trạm Bếp (`kitchen_<branchId>_<stationId>`): chỉ bắn đúng món thuộc trạm phụ trách (`hot` – Bếp Nóng, `cold` – Bếp Lạnh, `bar` – Quầy Pha Chế).
   - Kênh từng Bàn ăn (`table_<tableId>`): cập nhật trạng thái món trực tiếp lên điện thoại khách đang ngồi tại bàn và thông báo thanh toán thành công.

2. **Bảo mật Mã QR chống đặt món giả mạo (HMAC-SHA256 & Nonce):**
   - Mỗi mã QR bàn được máy chủ cấp phát theo định dạng `<tableId>.<nonce>.<signature>`, trong đó `signature` được ký bằng thuật toán mật mã `HMAC-SHA256` với khóa bí mật chỉ lưu tại máy chủ.
   - Khi thu ngân bấm **"Đổi mã mới"** hoặc khi bàn hoàn tất thanh toán, `nonce` cũ bị thay đổi/thu hồi ngay lập tức → khách cũ sau khi rời quán không thể dùng lại link QR cũ để đặt món phá rối.

3. **Tự động mở phiên ăn & Gộp nhiều đợt gọi món (Multi-Round Session):**
   - Khách có thể gọi món đợt 1, sau đó gọi thêm đợt 2, đợt 3... Hệ thống tự gắn tất cả các đợt vào cùng một **Phiên ăn (`OrderSession`)** duy nhất của bàn.
   - Nếu khách đã bấm "Yêu cầu thanh toán" nhưng bất ngờ gọi thêm món mới, hệ thống tự động mở lại trạng thái phiên từ `PAYMENT_PENDING` về `OPEN` và cập nhật lại tổng hóa đơn chính xác.

4. **Phân luồng Bếp KDS & Hàng đợi FIFO:**
   - Mỗi món ăn trong thực đơn được gắn sẵn 1 trạm bếp (`Bếp Nóng`, `Bếp Lạnh`, `Quầy Pha Chế`). Một đơn hàng có cả Ramen (Bếp Nóng) và Trà Đào (Quầy Pha Chế) sẽ tự động tách món về đúng 2 màn hình tương ứng.
   - Danh sách vé/món tại bếp luôn sắp xếp theo nguyên tắc **FIFO (First-In, First-Out)** — đơn đặt trước hiện trước.

5. **Động cơ trừ kho định lượng BOM chặt chẽ (Strict Inventory & Row-Level Lock):**
   - Nguyên liệu được trừ kho **đúng thời điểm Bếp xác nhận món đã hoàn thành (`READY`)** hoặc bấm **Hoàn tất toàn bộ vé** (Batch).
   - **Chống trừ trùng (Idempotent):** Hệ thống kiểm tra lịch sử `InventoryAuditLog` trước khi trừ; mỗi món ăn chỉ bị trừ kho đúng **1 lần duy nhất**.
   - **Chống trừ âm & Chống xung đột dữ liệu:** Khi trừ kho, hệ thống thực hiện trong một giao dịch cơ sở dữ liệu có khóa dòng (`SELECT ... FOR UPDATE`) và sắp xếp thứ tự mã nguyên liệu để tránh tắc nghẽn (deadlock) khi nhiều bếp hoàn thành món cùng lúc. Nếu tồn kho hiện tại nhỏ hơn định lượng cần trừ, hệ thống **chặn thao tác và báo rõ nguyên liệu nào đang thiếu**.
   - **Tự động khóa "HẾT HÀNG" & Tự động mở bán lại:** Ngay sau mỗi lần trừ kho hoặc nhập kho, hệ thống tự kiểm tra tất cả món ăn có dùng nguyên liệu đó:
     - Nếu bất kỳ nguyên liệu nào trong BOM còn $\le 0$ hoặc **nhỏ hơn định lượng cần cho 1 suất**, món ăn sẽ tự động chuyển sang trạng thái **HẾT HÀNG** (`isAvailable = false`) và phát tín hiệu khóa nút đặt món trên toàn bộ điện thoại khách ngay lập tức.
     - Ngay khi quản lý nhập kho bổ sung đủ định lượng, món ăn tự động mở bán lại (`isAvailable = true`).

---

## 3. Hướng dẫn sử dụng chi tiết theo từng vai trò

### 3.1. Dành cho Thực khách (E-Menu QR tại bàn)

1. **Mở thực đơn:** Quét mã QR đặt trên bàn (hoặc thu ngân hiển thị mã QR trên màn hình POS). Hệ thống tự xác thực mã bàn và mở giao diện di động cho đúng bàn đó.
2. **Chọn & Tùy biến món:**
   - Dùng thanh tìm kiếm hoặc lọc theo nhóm (**Tất cả**, **Món Nóng**, **Khai Vị**, **Đồ Uống**).
   - Những món đang hết nguyên liệu sẽ hiển thị nhãn **HẾT HÀNG** màu đỏ và không thể chọn.
   - Chạm vào món muốn gọi để mở khung tùy biến: chọn **Kích cỡ** (ví dụ Tô Tiêu chuẩn / Tô Lớn), **Mức cay**, **Topping thêm**, điều chỉnh **Số lượng** và nhập **Ghi chú riêng cho bếp** (ví dụ: *không hành, ít đá*).
   - Bấm **Thêm vào giỏ hàng**.
3. **Gửi đơn vào bếp:**
   - Chạm thanh giỏ hàng nổi ở cuối màn hình → kiểm tra lại danh sách món và số tiền tạm tính (đã gồm VAT 8%) → bấm xác nhận gửi đơn.
   - Đơn lập tức được chuyển đến các trạm bếp liên quan và màn hình chuyển sang tab **Đơn Của Bạn**.
4. **Theo dõi tiến độ & Thanh toán:**
   - Trong tab **Đơn Của Bạn**, khách thấy rõ mã đơn, tổng số đợt gọi món, thanh tiến độ (`X/Y món hoàn thành`) và trạng thái từng món: **Chờ bếp** → **Đang nấu** → **Xong**.
   - Cần hỗ trợ: bấm nút **Gọi Phục Vụ** ở góc trên bên phải.
   - Cần tính tiền: khi toàn bộ món đã hoàn thành, bấm nút **Yêu Cầu Thanh Toán** để phát tín hiệu chuông/thông báo tới quầy Thu ngân.

---

### 3.2. Dành cho Nhân viên Thu ngân (Quầy POS – `/pos`)

1. **Đăng nhập ca làm việc:** Truy cập `/login` → nhập tài khoản Thu ngân của chi nhánh → hệ thống tự đưa vào `/pos` và khóa đúng dữ liệu chi nhánh đó.
2. **Quan sát Sơ đồ bàn (Cột trái):**
   - Lọc bàn theo khu vực: **Tất Cả Khu Vực**, **Tầng Trệt**, **Tầng 2 (VIP)**, **Sân Vườn**.
   - Nhận diện nhanh trạng thái qua màu sắc:
     - **Bàn Trống** (Xám): chưa có khách.
     - **Đang Có Khách** (Xanh dương): đang mở phiên ăn, hiển thị tổng tiền tạm tính và giờ vào bàn.
     - **Chờ Thanh Toán** (Vàng nhấp nháy): khách đã bấm gọi tính tiền; đồng thời thanh thông báo màu vàng xuất hiện ngay trên cùng màn hình — bấm vào thẻ bàn để chuyển nhanh sang bàn đó.
     - **Đã Đặt Trước** (Tím): bàn giữ chỗ.
3. **Cấp Mã QR bàn & Thêm món tại quầy (Cột phải):**
   - Chọn 1 bàn → bấm **Mã QR Bàn** để hiển thị QR cho khách quét, sao chép đường dẫn hoặc bấm **Đổi mã mới** để vô hiệu hóa QR cũ.
   - Trường hợp khách không dùng điện thoại: bấm **+ Thêm Món** → chọn món trực tiếp tại quầy → hệ thống tự tạo/gộp đơn vào phiên bàn và bắn xuống bếp KDS.
4. **Xử lý nghiệp vụ bàn linh hoạt:**
   - **Đổi Bàn:** Chọn bàn đang có khách → bấm **Đổi Bàn** → chọn 1 bàn trống đích → bấm **Xác Nhận**. Toàn bộ đơn, số khách và giờ ngồi được chuyển sang bàn mới; bàn cũ tự trả về Trống.
   - **Gộp Bàn:** Chọn bàn nguồn → bấm **Gộp Bàn** → chọn bàn đích → bấm **Xác Nhận**. Toàn bộ đơn hàng của bàn nguồn được dồn sang bàn đích, tổng số khách được cộng gộp và bàn nguồn được giải phóng. *(Nếu bàn đích đang trống, hệ thống tự xử lý như Đổi bàn).*
   - **Tách Bàn (Tách hóa đơn):** Chọn bàn đang có đơn → bấm **Tách Bàn** → tick chọn những món cần tách → chọn 1 bàn trống đích → bấm **Xác Nhận Tách**. Hệ thống mở một phiên ăn & mã đơn mới (`ORD-SPL-...`) cho bàn đích để thanh toán riêng. *(Nếu tách toàn bộ món, bàn nguồn tự động đóng phiên và chuyển về Trống).*
5. **Chiết khấu, In phiếu tạm tính & Chốt thanh toán:**
   - Chọn mức **Chiết khấu (%)**: `0%`, `5%`, `10% (VIP)`, `15%`, `20%`. Hệ thống tự động tính lại số tiền giảm, thuế VAT 8% và **Tổng thanh toán**.
   - Bấm **In Tạm Tính** để xem và in phiếu tạm tính khổ nhiệt (`window.print()`) đưa khách kiểm tra.
   - Chọn phương thức chốt hóa đơn:
     - **VietQR Động:** Mở cửa sổ mã QR chuẩn Napas 24/7 đã điền sẵn số tiền và nội dung chuyển khoản `THANHTOAN <MãĐơn> <SốBàn>`. Khi tiền vào tài khoản, bấm **Xác Nhận Đã Nhận**.
     - **Thanh Toán Tiền Mặt / Thẻ POS:** Nhập số tiền khách đưa (hoặc chọn nhanh mệnh giá gợi ý `100.000đ`, `200.000đ`, `500.000đ`), kiểm tra **Tiền thừa trả khách**, sau đó bấm **Xác Nhận Thu Tiền**.
   - Sau khi xác nhận, hệ thống đồng thời: **chốt hóa đơn (`PAID`) → đóng phiên ăn (`CLOSED`) → giải phóng bàn về Trống (`AVAILABLE`) → thu hồi mã QR cũ**.

---

### 3.3. Dành cho Đội ngũ Bếp & Pha chế (Màn hình KDS – `/kds`)

1. **Đăng nhập ca bếp:** Truy cập `/login` bằng tài khoản Bếp → hệ thống tự điều hướng đến `/kds`.
2. **Chọn Trạm Bếp & Chế độ hiển thị:**
   - Chọn bộ lọc trạm ở thanh trên cùng: **Tất Cả Trạm**, **Bếp Nóng**, **Bếp Lạnh**, **Quầy Pha Chế**. Số hiển thị trên từng nút là tổng số suất đang chờ chế biến của trạm đó.
   - Bật/tắt **Chuông báo đơn** (biểu tượng loa) để nghe tiếng bíp cảnh báo mỗi khi có vé order mới.
   - Chuyển đổi 2 góc nhìn:
     - **Theo Vé (`Tickets`):** Hiển thị từng thẻ vé theo bàn ăn, đầy đủ số lượng, kích cỡ, mức cay, ghi chú đặc biệt (tô nổi màu đỏ) và đồng hồ đếm thời gian chờ.
     - **Tổng Hợp Món (`Aggregation`):** Gom tổng số lượng từng món đang chờ & đang nấu trên tất cả các bàn (ví dụ: tổng cộng cần làm 6 tô Ramen, 4 ly Trà Đào) để bếp nấu hàng loạt trong giờ cao điểm.
3. **Cập nhật trạng thái món & Trừ kho BOM:**
   - **Thao tác từng món:**
     - Món mới về ở trạng thái chờ → bấm **Nấu** (`COOKING`).
     - Chế biến xong → bấm **Xong** (`READY`). Hệ thống tự động trừ nguyên liệu BOM của món đó khỏi kho chi nhánh và báo xanh trên điện thoại khách + màn hình POS.
   - **Thao tác nhanh cả vé:** Bấm **Hoàn Tất Toàn Bộ Vé (Trừ Kho BOM)** ở đáy thẻ vé để hoàn thành toàn bộ các món chưa xong trong vé (hoặc trong trạm đang lọc) chỉ bằng 1 chạm và trừ kho gộp trong 1 giao dịch an toàn.
4. **Theo dõi đồng hồ cảnh báo SLA (`UrgencyTimer`):**
   - Nền xám: trong thời gian chuẩn.
   - Nền vàng *(Sắp chạm hạn)*: đã đạt từ 70% thời gian chuẩn trở lên.
   - Nền đỏ nhấp nháy *(MÓN ĐANG TRỄ)*: đã đạt hoặc vượt thời gian chuẩn — bếp cần ưu tiên ra món ngay.
   - Khi xong toàn bộ vé: đồng hồ dừng lại và hiển thị nhãn **ĐÃ HOÀN THÀNH** kèm tổng thời gian chế biến thực tế.

---

### 3.4. Dành cho Chủ quán / Quản lý chi nhánh (Admin Portal – `/admin`)

1. **Đăng nhập:** Truy cập `/login` bằng tài khoản Quản lý / Admin → vào `/admin`.
2. **Theo dõi 4 chỉ số tổng quan đầu trang:**
   - **Doanh thu hôm nay** & số hóa đơn đã thanh toán của chi nhánh.
   - **Món ăn có BOM** & tỷ lệ % thực đơn đã liên kết trừ kho tự động.
   - **Cảnh báo tồn kho** (số nguyên liệu đang chạm hoặc dưới ngưỡng an toàn).
   - **Số chi nhánh chuỗi** đang hoạt động đồng bộ.
3. **Tab 1 – Định Lượng Món Ăn (BOM Recipe):**
   - Tìm món theo tên hoặc lọc theo trạm bếp.
   - Trên mỗi thẻ món hiển thị nhanh: danh sách nguyên liệu 1 suất, **Giá vốn ước tính (COGS)**, **Khả năng phục vụ tối đa (~X suất)** và số lượng Topping có BOM.
   - Bấm **Xem & Sửa Công Thức BOM** để xem chi tiết tỷ lệ **Biên lãi gộp (%)**, định lượng từng nguyên liệu, tồn kho khả dụng và BOM của Topping.
   - Bấm **Chỉnh sửa định lượng** để thêm nguyên liệu mới, thay đổi số lượng hoặc xóa nguyên liệu khỏi công thức → bấm **Lưu công thức BOM**. Hệ thống tự động kiểm tra tính hợp lệ, cập nhật thực đơn và đồng bộ lại trạng thái Còn hàng/Hết hàng.
4. **Tab 2 – Kho Nguyên Vật Liệu:**
   - Tìm nguyên liệu, xem đơn vị tính (`g`, `ml`, `quả`, `túi`, `miếng`...), **Tồn kho hiện tại**, **Ngưỡng tối thiểu**, **Giá vốn/đơn vị** và trạng thái (**Đủ Tồn Kho** / **Tồn Kho Thấp**).
   - Khi nhập hàng từ nhà cung cấp: bấm **+ Nhập Kho** → nhập số lượng nhập thêm → bấm **Xác Nhận Nhập**. Hệ thống tự cộng tồn kho, ghi nhật ký nhập kho và tự động mở bán lại các món từng bị khóa hết hàng.
5. **Tab 3 – Nhật Ký Trừ Kho Tự Động (Audit Log):**
   - Tra cứu lịch sử từng lần nguyên liệu biến động: tên món/mã đơn gây trừ kho, lý do, số lượng trừ, tồn kho còn lại ngay sau giao dịch và mốc thời gian chính xác.
6. **Tab 4 – Thống Kê Toàn Hệ Thống (Chỉ Xem / Read-Only):**
   - Chọn khung thời gian lọc: **Hôm nay**, **7 ngày qua**, hoặc **Tất cả** (có nút làm mới số liệu).
   - Xem 4 KPI toàn chuỗi: Tổng doanh thu chuỗi, Tổng hóa đơn đã thu (`PAID`), Giá trị trung bình/hóa đơn (AOV), Tổng suất món đã bán & cảnh báo tồn kho toàn chuỗi.
   - Xem bảng xếp hạng so sánh từng chi nhánh (Top doanh thu, tỷ trọng % chuỗi, số đơn, số suất món, AOV, quy mô bàn & cảnh báo kho).
   - Xem biểu đồ **Cơ cấu phương thức thanh toán toàn chuỗi** (VietQR / Tiền mặt / Thẻ) và **Top 8 món bán chạy nhất toàn hệ thống**.

---

## 4. Toàn bộ công thức tính toán được sử dụng trong hệ thống

Tất cả công thức dưới đây được trích xuất chính xác từ logic xử lý thực tế của hệ thống Smart Restaurant POS & KDS.

### 4.1. Nhóm công thức Giá món & Hóa đơn thanh toán

#### 1) Đơn giá thực tế của 1 suất món (kèm Size & Topping)
$$\text{Đơn giá suất} = \text{Giá gốc món} + \sum \text{Phụ phí kích cỡ / Topping đã chọn}$$

#### 2) Thành tiền từng dòng món
$$\text{Thành tiền món} = \text{Đơn giá suất} \times \text{Số lượng món}$$

#### 3) Tổng tiền hàng trước thuế & chiết khấu (`Subtotal`)
Chỉ cộng các món **không bị hủy** (`status ≠ CANCELLED`), tổng hợp toàn bộ các đợt gọi món (Đợt 1, Đợt 2...) trong cùng một phiên bàn:
$$\text{Subtotal} = \sum_{i:\; \text{status}_i \neq \text{CANCELLED}} \left(\text{Đơn giá suất}_i \times \text{Số lượng}_i\right)$$

#### 4) Tiền chiết khấu (`DiscountAmount`)
Áp dụng theo phần trăm thu ngân chọn (`0%`, `5%`, `10%`, `15%`, `20%`), làm tròn đến đơn vị đồng (`Math.round`):
$$\text{DiscountAmount} = \operatorname{round}\!\left(\text{Subtotal} \times \frac{\text{DiscountPercent}}{100}\right)$$

#### 5) Doanh thu chịu thuế (`TaxableAmount`)
$$\text{TaxableAmount} = \text{Subtotal} - \text{DiscountAmount}$$

#### 6) Thuế giá trị gia tăng (`TaxAmount` – VAT cố định 8%)
$$\text{TaxAmount} = \operatorname{round}\!\left(\text{TaxableAmount} \times 8\%\right)$$

#### 7) Tổng tiền khách cần thanh toán (`FinalAmount`)
$$\text{FinalAmount} = \text{TaxableAmount} + \text{TaxAmount}$$

#### 8) Tiền thừa trả khách (`ChangeDue` – khi thanh toán tiền mặt `CASH`)
Điều kiện bắt buộc: $\text{CashGiven} \ge \text{FinalAmount}$ (nếu nhỏ hơn, hệ thống báo lỗi không đủ tiền thanh toán).
$$\text{ChangeDue} = \text{CashGiven} - \text{FinalAmount}$$

> **Ví dụ minh họa tính hóa đơn:**
> Khách bàn T-01 gọi:
> - 2 tô *Ramen Thịt Heo Chashu* (89.000đ) + chọn *Tô Lớn* (+25.000đ) + *Thêm thịt Chashu* (+30.000đ):  
>   Đơn giá suất = $89.000 + 25.000 + 30.000 = 144.000\text{ đ}$ → Thành tiền = $144.000 \times 2 = 288.000\text{ đ}$.
> - 2 ly *Trà Đào Cam Sả* (49.000đ): Thành tiền = $49.000 \times 2 = 98.000\text{ đ}$.
> - **Cộng tiền món (`Subtotal`):** $288.000 + 98.000 = 386.000\text{ đ}$.
> - Thu ngân áp dụng **Chiết khấu VIP 10%:** $\text{DiscountAmount} = \operatorname{round}(386.000 \times 10\%) = 38.600\text{ đ}$.
> - **Tiền sau chiết khấu (`TaxableAmount`):** $386.000 - 38.600 = 347.400\text{ đ}$.
> - **Thuế VAT 8% (`TaxAmount`):** $\operatorname{round}(347.400 \times 8\%) = 27.792\text{ đ}$.
> - **Tổng thanh toán (`FinalAmount`):** $347.400 + 27.792 = \mathbf{375.192\text{ đ}}$.
> - Khách đưa tiền mặt `500.000đ` → **Tiền thừa trả khách:** $500.000 - 375.192 = \mathbf{124.808\text{ đ}}$.

---

### 4.2. Nhóm công thức Định lượng BOM, Trừ kho & Kiểm soát Giá vốn (COGS)

#### 9) Tổng lượng nguyên liệu cần trừ cho 1 dòng món khi Bếp bấm Xong (`READY`)
Hệ thống tự cộng gộp định lượng của **món chính** và định lượng của **mọi Topping đi kèm** cho từng nguyên liệu $k$:
$$\text{Lượng cần trừ}(k) = \left(\text{Định lượng món}(k) \times Q_{\text{món}}\right) + \sum_{m \in \text{Modifiers}} \left(\text{Định lượng Topping}(m, k) \times Q_m \times Q_{\text{món}}\right)$$

*(Khi Bếp bấm **Hoàn Tất Toàn Bộ Vé**, hệ thống cộng tổng $\text{Lượng cần trừ}(k)$ của tất cả các món chưa hoàn thành trong vé rồi trừ 1 lần duy nhất trong giao dịch cơ sở dữ liệu).*

#### 10) Cập nhật tồn kho khi trừ kho (Xuất bán KDS)
Điều kiện kiểm soát nghiêm ngặt: $\text{Tồn hiện tại}(k) \ge \text{Lượng cần trừ}(k)$.
$$\text{Tồn mới}(k) = \text{Tồn hiện tại}(k) - \text{Lượng cần trừ}(k)$$

#### 11) Cập nhật tồn kho khi nhập kho (Restock)
$$\text{Tồn mới}(k) = \text{Tồn hiện tại}(k) + Q_{\text{nhập}}$$
*(Trong bảng `InventoryAuditLog`, giao dịch nhập kho được lưu với giá trị `amountDeducted` = $-Q_{\text{nhập}}$ để phân biệt với xuất bán mang giá trị dương).*

#### 12) Quy tắc phân loại cảnh báo tồn kho & Tự động Khóa/Mở món trên E-Menu
- **Trạng thái từng nguyên liệu:**
  - **Hết hàng (`OUT_OF_STOCK`):** $\text{Tồn hiện tại} \le 0$
  - **Tồn kho thấp (`LOW_STOCK`):** $0 < \text{Tồn hiện tại} \le \text{Ngưỡng an toàn tối thiểu}$ (`minSafetyStock`)
  - **Đủ tồn kho (`OK`):** $\text{Tồn hiện tại} > \text{Ngưỡng an toàn tối thiểu}$
- **Quy tắc tự động khóa món (`isAvailable = false`):**
  Một món ăn sẽ bị **tự động khóa HẾT HÀNG** nếu tồn tại ít nhất 1 nguyên liệu $k$ trong công thức BOM của món thỏa mãn:
  $$\text{Tồn hiện tại}(k) \le 0 \quad \text{hoặc} \quad \text{Tồn hiện tại}(k) < \text{Định lượng 1 suất}(k)$$
  Ngược lại, khi toàn bộ nguyên liệu trong BOM đều thỏa $\text{Tồn hiện tại}(k) \ge \text{Định lượng 1 suất}(k)$ (ví dụ sau khi nhập kho), món tự động mở bán lại (`isAvailable = true`).

#### 13) Giá vốn ước tính 1 suất món (COGS – Cost of Goods Sold)
$$\text{COGS} = \sum_{k \in \text{BOM}} \left(\text{Định lượng 1 suất}(k) \times \text{Đơn giá vốn}(k)\right)$$

#### 14) Biên lợi nhuận gộp ước tính (Gross Margin %)
$$\text{Biên lãi gộp (\%)} = \begin{cases} \operatorname{round}\!\left(\dfrac{\text{Giá bán} - \text{COGS}}{\text{Giá bán}} \times 100\right) & \text{nếu Giá bán} > 0 \\ 0 & \text{nếu Giá bán} = 0 \end{cases}$$

#### 15) Khả năng phục vụ tối đa của 1 món theo tồn kho hiện tại (`MaxPortions`)
Được xác định bởi nguyên liệu "thắt cổ chai" (ít suất nhất) trong công thức BOM của món:
$$\text{Số suất tối đa} = \min_{k \in \text{BOM}} \left\lfloor \frac{\text{Tồn hiện tại}(k)}{\text{Định lượng 1 suất}(k)} \right\rfloor$$
*(Nếu $\text{Số suất tối đa} \le 5$, giao diện quản trị tô đỏ nổi bật để chủ quán chủ động nhập hàng sớm).*

#### 16) Tỷ lệ phủ BOM của thực đơn
$$\text{Tỷ lệ phủ BOM (\%)} = \operatorname{round}\!\left(\frac{\text{Số món đã có BOM}}{\text{Tổng số món trong thực đơn}} \times 100\right)$$

> **Ví dụ minh họa BOM, COGS & Tự động khóa món:**
> Xét món *Salad Cá Hồi Nauy Sốt Chanh Dây* (Giá bán: `115.000đ`), công thức 1 suất gồm:
> - Cá hồi Na Uy: $80\text{ g} \times 420\text{ đ/g} = 33.600\text{ đ}$ (Tồn kho ban đầu: `130 g`)
> - Rau xà lách Romaine: $120\text{ g} \times 50\text{ đ/g} = 6.000\text{ đ}$ (Tồn kho: `1.800 g`)
> - Sốt chanh dây: $40\text{ ml} \times 70\text{ đ/ml} = 2.800\text{ đ}$ (Tồn kho: `950 ml`)
>
> Kết quả hệ thống tính:
> - **Giá vốn (COGS):** $33.600 + 6.000 + 2.800 = \mathbf{42.400\text{ đ/suất}}$.
> - **Biên lãi gộp:** $\operatorname{round}\!\left(\frac{115.000 - 42.400}{115.000} \times 100\right) = \mathbf{63\%}$.
> - **Khả năng phục vụ tối đa:** $\min(\lfloor 130/80 \rfloor, \lfloor 1800/120 \rfloor, \lfloor 950/40 \rfloor) = \min(1, 15, 23) = \mathbf{1\text{ suất}}$.
> - Khi khách gọi 1 suất Salad + Topping *Thêm 50g cá hồi phi lê* và Bếp bấm **Xong**:  
>   Lượng cá hồi trừ = $80 + 50 = 130\text{ g}$ → Tồn kho Cá hồi về $130 - 130 = 0\text{ g}$ → Hệ thống lập tức phát cảnh báo tồn kho thấp và **tự động khóa HẾT HÀNG** món Salad Cá Hồi trên toàn bộ E-Menu khách hàng!

---

### 4.3. Nhóm công thức Thời gian chế biến KDS & Tiến độ phục vụ

#### 17) Thời gian chờ chế biến (`ElapsedTime`)
Cập nhật mỗi giây khi vé chưa hoàn thành:
$$t_{\text{giây}} = \max\!\left(0,\; \left\lfloor \frac{\text{Thời điểm hiện tại} - \text{Thời điểm tạo đơn}}{1000} \right\rfloor\right), \quad m = \left\lfloor \frac{t_{\text{giây}}}{60} \right\rfloor \text{ (phút)}$$

#### 18) Ngưỡng cảnh báo trễ món SLA trên màn hình KDS
Với thời gian chuẩn $T_{\text{chuẩn}}$ (mặc định hiển thị trên vé KDS là `10 phút`, dữ liệu từng món cho phép cấu hình `standardPrepMinutes` riêng từ 4–15 phút):
- **Bình thường (Xám):** $m < \lfloor 0.7 \times T_{\text{chuẩn}} \rfloor$ *(với $T_{\text{chuẩn}} = 10$ phút là dưới 7 phút)*
- **Sắp chạm hạn (Vàng):** $\lfloor 0.7 \times T_{\text{chuẩn}} \rfloor \le m < T_{\text{chuẩn}}$ *(từ phút thứ 7 đến phút thứ 9)*
- **MÓN ĐANG TRỄ (Đỏ nhấp nháy):** $m \ge T_{\text{chuẩn}}$ *(từ phút thứ 10 trở đi)*

#### 19) Thời gian hoàn thành thực tế của vé KDS
Khi toàn bộ món trong vé đã ở trạng thái `READY` hoặc `SERVED`:
$$T_{\text{thực tế}} = \max_{i \in \text{vé}}(\text{completedAt}_i) - \text{createdAt}_{\text{vé}}$$

#### 20) Thanh tiến độ hoàn thành đơn hàng trên E-Menu khách
$$\text{Tiến độ (\%)} = \frac{\text{Số dòng món có trạng thái READY hoặc SERVED}}{\text{Tổng số dòng món trong phiên bàn}} \times 100\%$$
*(Nút **Yêu Cầu Thanh Toán** của khách chỉ mở khóa khi đạt đúng $100\%$ — toàn bộ món đã hoàn thành).*

---

### 4.4. Nhóm công thức Báo cáo Doanh thu & Thống kê Chuỗi

Chỉ tổng hợp các hóa đơn đã hoàn tất thu tiền (`paymentStatus = PAID`) trong khung thời gian được chọn:
- **`today` (Hôm nay):** từ `00:00:00.000` đến `23:59:59.999` của ngày báo cáo.
- **`7d` (7 ngày qua):** từ `00:00:00.000` của ngày $(T - 6)$ đến `23:59:59.999` hôm nay.
- **`all` (Tất cả):** toàn bộ lịch sử hóa đơn đã thanh toán.

#### 21) Tổng doanh thu (`TotalRevenue`)
$$\text{TotalRevenue} = \sum_{h \in \text{Hóa đơn PAID}} \text{FinalAmount}_h$$

#### 22) Giá trị trung bình mỗi hóa đơn (AOV – Average Order Value)
$$\text{AOV} = \begin{cases} \operatorname{round}\!\left(\dfrac{\text{TotalRevenue}}{\text{Tổng số hóa đơn PAID}}\right) & \text{nếu số hóa đơn} > 0 \\ 0 & \text{nếu số hóa đơn} = 0 \end{cases}$$

#### 23) Tỷ trọng doanh thu từng chi nhánh & Cơ cấu phương thức thanh toán (làm tròn 1 số thập phân)
$$\text{Tỷ trọng (\%)} = \frac{\operatorname{round}\!\left(\dfrac{\text{Doanh thu thành phần}}{\text{Tổng doanh thu chuỗi}} \times 1000\right)}{10}$$

#### 24) Xếp hạng Top món bán chạy (Top 10 tại chi nhánh / Top 8 toàn chuỗi)
- Tổng hợp theo từng món ăn (`productId`) từ tất cả hóa đơn `PAID`:
  $$\text{Tổng suất bán}(p) = \sum Q_{p}, \qquad \text{Doanh thu món}(p) = \sum \left(\text{Giá gốc}_{p} \times Q_{p}\right)$$
- Sắp xếp giảm dần theo **Tổng suất bán**.

#### 25) Quy tắc sinh mã định danh & Nội dung chuyển khoản VietQR
- **Mã đơn hàng gọi món:** `ORD-<3 chữ số ngẫu nhiên 100–999>`
- **Mã đơn hàng tách bàn:** `ORD-SPL-<3 chữ số ngẫu nhiên 100–999>`
- **Mã hóa đơn:** `INV-<Năm hiện tại>-<3 chữ số ngẫu nhiên 100–999>`
- **Nội dung chuyển khoản VietQR động:** `THANHTOAN <MãĐơn> <SốBàn>` *(tự động nhúng vào URL ảnh QR chuẩn `img.vietqr.io` kèm số tiền làm tròn nguyên đồng)*.

---

## 5. Bảng tra cứu Input – Xử lý – Output theo từng chức năng

Bảng dưới đây giúp chủ quán và đội ngũ vận hành nắm rõ **cần nhập dữ liệu gì (Input)** và **hệ thống trả ra kết quả / thay đổi gì (Output)** ở mọi nghiệp vụ:

| STT | Chức năng / Nghiệp vụ | Người thực hiện | Đầu vào (Input) | Xử lý chính của hệ thống | Đầu ra (Output) |
| :-: | :--- | :--- | :--- | :--- | :--- |
| **1** | **Đăng nhập phân quyền** | Quản lý, Thu ngân, Bếp | - Tên đăng nhập hoặc Email<br>- Mật khẩu | - Xác thực tài khoản & so khớp mật khẩu băm (`bcrypt`)<br>- Cấp token phiên làm việc (`JWT`) gắn `role` và `branchId` | - Phiên đăng nhập hợp lệ<br>- Tự động chuyển đúng màn hình (`/admin`, `/pos`, `/kds`) và khóa đúng chi nhánh |
| **2** | **Cấp / Đổi mã QR bàn** | Thu ngân, Quản lý | - `tableId` (Bàn được chọn)<br>- Tùy chọn `rotate` (giữ mã cũ hoặc tạo mã mới) | - Tạo chuỗi `nonce` ngẫu nhiên lưu DB<br>- Ký chữ ký số `HMAC-SHA256` | - Ảnh mã QR & đường dẫn `/table/<tableId>?t=<token>`<br>- Nếu đổi mã mới: vô hiệu hóa lập tức QR cũ |
| **3** | **Đặt món tại bàn (QR) / Thêm món tại quầy** | Thực khách / Thu ngân | - `tableId`, số khách (`guestCount`)<br>- Mã QR bàn (`tableToken` nếu là khách)<br>- Danh sách món: `productId`, `quantity`, `modifierIds` (Size/Cay/Topping), `note` | - Kiểm tra chi nhánh hoạt động & món còn bán (`isAvailable`)<br>- Tự mở phiên ăn mới nếu bàn đang trống (hoặc gộp đợt mới vào phiên đang mở)<br>- Tạo đơn hàng & phân loại theo trạm bếp | - Mã đơn mới (`ORD-...`)<br>- Bàn chuyển sang `OCCUPIED`<br>- Đẩy realtime tới **POS**, **điện thoại khách**, và **đúng Trạm Bếp KDS** |
| **4** | **Bếp cập nhật trạng thái món / Hoàn tất cả vé** | Nhân viên Bếp | - `itemId` + trạng thái mới (`COOKING` / `READY` / `SERVED` / `CANCELLED`)<br>- Hoặc `orderId` (+ `stationId`) khi hoàn tất cả vé | - Ghi nhận mốc thời gian (`startedAt`, `completedAt`, `servedAt`)<br>- Nếu chuyển sang `READY`: kích hoạt **Trừ kho BOM** (`SELECT FOR UPDATE`), kiểm tra tồn kho không âm, ghi Audit Log & kiểm tra tự khóa món | - Cập nhật trạng thái món realtime trên **KDS**, **POS**, **E-Menu khách**<br>- Giảm tồn kho chi nhánh & sinh bản ghi **Nhật ký trừ kho**<br>- Phát cảnh báo **Tồn kho thấp** & tự động khóa **HẾT HÀNG** nếu hết nguyên liệu |
| **5** | **Đổi bàn (`Transfer`)** | Thu ngân, Quản lý | - Bàn nguồn đang có khách (`fromTableId`)<br>- Bàn đích đang trống (`toTableId`) | - Kiểm tra cùng chi nhánh & bàn đích đang trống<br>- Chuyển `OrderSession` sang bàn đích trong 1 transaction | - Bàn nguồn → `AVAILABLE` (Trống)<br>- Bàn đích → `OCCUPIED` / `PENDING_PAYMENT` giữ nguyên đơn & giờ vào<br>- Đồng bộ realtime toàn chi nhánh |
| **6** | **Gộp bàn (`Merge`)** | Thu ngân, Quản lý | - Bàn nguồn đang có khách (`fromTableId`)<br>- Bàn đích (`toTableId`) | - Chuyển toàn bộ `Order` từ phiên bàn nguồn sang phiên bàn đích<br>- Cộng dồn `guestCount`, đóng phiên bàn nguồn | - Bàn đích chứa gộp toàn bộ món & tổng khách của 2 bàn<br>- Bàn nguồn → `AVAILABLE` (Trống)<br>- Đồng bộ realtime sơ đồ bàn |
| **7** | **Tách bàn / Tách hóa đơn (`Split`)** | Thu ngân, Quản lý | - Bàn nguồn (`fromTableId`)<br>- Bàn đích đang trống (`toTableId`)<br>- Danh sách các món cần tách (`orderItemIds`) | - Mở phiên ăn mới & đơn tách (`ORD-SPL-...`) tại bàn đích<br>- Chuyển các món được chọn sang đơn mới<br>- Nếu bàn nguồn hết món → đóng phiên & giải phóng bàn nguồn | - Bàn đích → `OCCUPIED` kèm các món vừa tách để thu tiền riêng<br>- Bàn nguồn chỉ còn lại các món chưa tách (hoặc về `AVAILABLE` nếu đã tách hết) |
| **8** | **Khách gọi thanh toán** | Thực khách (hoặc Thu ngân) | - `tableId` (với điều kiện toàn bộ món đã `READY`/`SERVED` trên giao diện khách) | - Chuyển trạng thái phiên sang `PAYMENT_PENDING`, bàn sang `PENDING_PAYMENT`, lưu `paymentRequestedAt` | - Bàn nhấp nháy màu vàng trên **POS**<br>- Hiện thanh thông báo *"Bàn X đang cần thanh toán"* ngay trên màn hình thu ngân |
| **9** | **In phiếu tạm tính** | Thu ngân, Phục vụ, Quản lý | - `tableId`<br>- Phần trăm chiết khấu `discountPercent` (0–20%) | - Cộng tổng mọi món chưa hủy trong phiên<br>- Tính `discountAmount`, `taxAmount` (8% VAT), `finalAmount`<br>- Tạo hoặc cập nhật bản ghi `Invoice` (`PENDING`), tăng số lần in (`printCount`) | - Phiếu tạm tính chi tiết (Tên chi nhánh, bàn, mã hóa đơn `INV-...`, từng món theo đợt, chiết khấu, VAT 8%, tổng tiền)<br>- Giao diện in máy in nhiệt |
| **10** | **Chốt thanh toán hóa đơn (`Settle`)** | Thu ngân, Quản lý | - `invoiceId`<br>- Phương thức: `CASH` / `VIETQR` / `CARD`<br>- Số tiền khách đưa `cashGiven` (nếu là `CASH`) | - Nếu `CASH`: kiểm tra `cashGiven ≥ finalAmount` và tính `changeDue`<br>- Transaction đồng thời: chốt hóa đơn `PAID` + đóng phiên `CLOSED` + trả bàn về `AVAILABLE` + xóa `qrToken` cũ | - Hóa đơn chính thức trạng thái `PAID` (ghi nhận doanh thu)<br>- Số tiền thừa trả khách (nếu tiền mặt)<br>- Bàn trống sẵn sàng đón khách mới, điện thoại khách hiện *"Thanh toán thành công"* |
| **11** | **Thiết lập / Sửa công thức BOM** | Quản lý, Admin | - `productId` (hoặc `modifierId`)<br>- Danh sách định lượng: `[{ ingredientId, amountNeeded > 0 }]` | - Kiểm tra không trùng nguyên liệu, số lượng > 0<br>- Thay thế công thức nguyên tử, xóa cache thực đơn<br>- Chạy nền đồng bộ lại trạng thái Còn/Hết hàng của món | - Công thức BOM mới được lưu<br>- Cập nhật tức thì **Giá vốn COGS**, **Biên lãi gộp (%)**, **Số suất tối đa** và trạng thái bán trên E-Menu |
| **12** | **Nhập kho nguyên liệu (`Restock`)** | Quản lý, Admin, Thu ngân | - `branchId`<br>- Danh sách nhập: `ingredientId`, `quantity > 0`, `costPrice` (tùy chọn), `note` | - Cộng dồn vào `currentStock`, cập nhật giá vốn & thời điểm nhập<br>- Ghi Audit Log (`amountDeducted = -quantity`)<br>- Kiểm tra tự động mở bán lại các món từng bị khóa Hết hàng | - Tồn kho mới của nguyên liệu<br>- Bản ghi lịch sử nhập kho<br>- Các món đã đủ định lượng tự động hiện **Còn hàng** trở lại trên E-Menu |
| **13** | **Báo cáo chi nhánh & Thống kê chuỗi** | Quản lý, Admin *(Thu ngân xem được báo cáo ngày chi nhánh)* | - `branchId` (báo cáo chi nhánh)<br>- Khung thời gian `range`: `today` / `7d` / `all` (và `date` nếu xem ngày cụ thể) | - Lọc toàn bộ hóa đơn `PAID` trong khoảng thời gian<br>- Tính tổng doanh thu, AOV, tỷ trọng từng chi nhánh, cơ cấu thanh toán, top món bán chạy và đếm cảnh báo tồn kho | - Bảng KPI doanh thu, số đơn, AOV, số suất bán<br>- Bảng so sánh xếp hạng các chi nhánh<br>- Biểu đồ cơ cấu thanh toán (`VIETQR`, `CASH`, `CARD`) & Top món bán chạy |

---

## 6. Xử lý sự cố thường gặp & Lưu ý khi bàn giao vận hành thật

### 6.1. Các tình huống thường gặp khi vận hành

| Tình huống / Thông báo lỗi | Nguyên nhân | Cách xử lý nhanh |
| :--- | :--- | :--- |
| **Bếp bấm "Xong" bị báo lỗi:** *"Kho không đủ nguyên liệu X để hoàn thành món!"* | Tồn kho thực tế của nguyên liệu `X` trong hệ thống đang nhỏ hơn định lượng BOM cần trừ (hệ thống chặn trừ âm để tránh sai lệch sổ kho). | Quản lý hoặc Thu ngân vào **Admin → Kho Nguyên Vật Liệu** → bấm **+ Nhập Kho** bổ sung đúng lượng thực tế đang có ở bếp → sau đó Bếp bấm **Xong** lại. |
| **Khách quét QR báo:** *"Mã QR không hợp lệ"* | Khách mở lại đường link QR cũ từ bữa ăn trước (đã bị tự động thu hồi sau khi thanh toán) hoặc Thu ngân vừa bấm **Đổi mã mới**. | Thu ngân mở bàn trên **POS** → bấm **Mã QR Bàn** để khách quét lại mã QR mới nhất. |
| **Khách không bấm được nút "Yêu Cầu Thanh Toán"** (nút bị mờ, hiện *"Chờ món hoàn tất"*) | Trong bàn vẫn còn ít nhất 1 món đang ở trạng thái *Chờ bếp* hoặc *Đang nấu*. | Đợi Bếp hoàn tất các món còn lại trên KDS; hoặc nếu khách muốn hủy món chưa ra và tính tiền ngay, Thu ngân có thể chốt thanh toán trực tiếp trên màn hình **POS**. |
| **Món ăn bất ngờ hiện "HẾT HÀNG" trên điện thoại khách** | Một trong các nguyên liệu thuộc công thức BOM của món vừa giảm xuống dưới mức đủ làm 1 suất sau lượt trừ kho gần nhất. | Kiểm tra **Admin → Kho Nguyên Vật Liệu** (hoặc **BOM** của món) để xem nguyên liệu nào chạm ngưỡng 0 và tiến hành **+ Nhập Kho**; món sẽ tự mở bán lại ngay lập tức. |
| **Màn hình POS / KDS hiện trạng thái "ĐANG NỐI LẠI..."** | Đường truyền Wi-Fi / Internet tại quầy hoặc khu vực bếp bị gián đoạn tạm thời. | Kiểm tra kết nối mạng; ngay khi có mạng trở lại, hệ thống tự kết nối lại WebSocket (chuyển về **LIVE / REALTIME**) và đồng bộ lại toàn bộ trạng thái mới nhất. |

### 6.2. Danh sách việc cần cấu hình trước khi khai trương vận hành thật

1. **Đổi mật khẩu tài khoản mặc định:** Thay đổi mật khẩu `123456` của toàn bộ tài khoản Quản lý, Thu ngân và Bếp trước khi sử dụng chính thức.
2. **Cập nhật thông tin tài khoản ngân hàng VietQR:** Cấu hình đúng mã ngân hàng (`bankId`), số tài khoản (`accountNumber`) và tên chủ tài khoản (`accountHolder`) của quán trong cấu hình thanh toán VietQR thay cho tài khoản mẫu ban đầu.
3. **Rà soát thực đơn, giá bán & công thức BOM:** Nhập đầy đủ danh sách món ăn, giá bán, trạm bếp phụ trách, định lượng nguyên liệu (cả món chính và Topping), giá vốn nhập hàng (`costPrice`) và ngưỡng tồn kho an toàn (`minSafetyStock`) cho từng chi nhánh.
4. **Kiểm tra thông tin in hóa đơn & thuế suất:** Cập nhật đúng Tên chi nhánh, Địa chỉ, Hotline, thông tin Wi-Fi in trên chân hóa đơn và kiểm tra thuế suất VAT hiện hành (hiện hệ thống áp dụng mặc định **VAT 8%** theo chính sách ngành F&B).
