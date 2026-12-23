# NhânSự Pro: Website quản lý nhân sự (Nhóm 5)

Website quản lý nhân viên, chấm công, nghỉ phép, bảng lương, tuyển dụng và đánh giá, có hai khu vực riêng cho **Quản trị / Nhân sự** và **Nhân viên**.

| Phần | Công nghệ |
|---|---|
| Frontend | HTML, CSS, JavaScript thuần (không dùng framework) |
| Backend | Node.js, Express.js |
| Lưu trữ | File JSON trong thư mục `backend/data/` |
| Bảo mật | bcryptjs (băm mật khẩu), JSON Web Token (JWT) |

**Mục lục:** [1. Cài đặt và chạy](#1-cài-đặt-và-chạy) · [2. Tài khoản](#2-tài-khoản-dùng-thử) · [3. Kịch bản demo](#3-kịch-bản-demo-khoảng-10-phút) · [4. Ảnh giao diện](#4-ảnh-giao-diện) · [5. Chức năng](#5-chức-năng) · [6. Thư mục](#6-cấu-trúc-thư-mục) · [7. Dữ liệu](#7-dữ-liệu) · [8. API](#8-api) · [9. Bảo mật](#9-bảo-mật-đã-áp-dụng) · [10. Vấn đáp](#10-câu-hỏi-vấn-đáp-thường-gặp) · [11. Lỗi thường gặp](#11-lỗi-thường-gặp) · [12. Giới hạn](#12-giới-hạn)

> Trong VS Code, mở file này rồi nhấn `Ctrl + Shift + V` để xem dạng trình bày đẹp, có ảnh.

---

## 1. Cài đặt và chạy

### Cần có trước

- **Node.js bản LTS** (từ 18 trở lên): https://nodejs.org
- **VS Code**: https://code.visualstudio.com
- Có mạng ở lần cài thư viện đầu tiên.

Kiểm tra đã có Node.js chưa: mở Terminal gõ `node -v`, thấy số phiên bản là được.

### Các bước

1. **Giải nén** file `Nhom5.zip` (chuột phải → *Extract All*). Đặt ở đâu cũng được, ví dụ `D:\Nhom5`.
2. Mở VS Code → **File → Open Folder** → chọn thư mục `Nhom5` (thư mục **có file `package.json`**). Nếu VS Code hỏi, chọn *Yes, I trust the authors*.
3. Mở **Terminal → New Terminal**, cài thư viện (chỉ làm **một lần**):

   ```
   npm install
   ```

4. Chạy website:

   ```
   npm start
   ```

   Hoặc nhấn **F5** (tự mở trình duyệt, dừng bằng **Shift + F5**).
5. Mở trình duyệt vào **http://localhost:3000**.
6. Dừng server: bấm vào Terminal rồi nhấn `Ctrl + C`.

> **Windows báo "running scripts is disabled on this system"?** Gõ `npm.cmd install`, `npm.cmd start`, `npm.cmd run seed` thay cho `npm ...`.

Lần chạy đầu tiên, chương trình tự tạo dữ liệu mẫu: 24 nhân viên, 6 phòng ban, chấm công và bảng lương 6 tháng gần nhất.

### Các lệnh

| Lệnh | Tác dụng |
|---|---|
| `npm install` | Tải thư viện (lần đầu) |
| `npm start` | Chạy website |
| `npm run seed` | **Xoá toàn bộ dữ liệu đang có** và tạo lại dữ liệu mẫu theo ngày hôm nay |

---

## 2. Tài khoản dùng thử

| Vai trò | Tài khoản | Mật khẩu | Ghi chú |
|---|---|---|---|
| Quản trị / Nhân sự | `admin` | `admin123` | Nên đổi ở mục **Cài đặt** |
| Nhân viên | `NV001` đến `NV024` | `123456` | **Bắt buộc đổi** ở lần đăng nhập đầu |

- Mật khẩu mới cần từ 8 ký tự. Khi demo có thể dùng `NhanVien@2026`.
- Nhân viên cũng đăng nhập được bằng email, ví dụ `minhanh.nguyen@abc.example`.
- Nhân viên mới thêm có tài khoản là mã nhân viên, mật khẩu `123456`.
- Quên mật khẩu nhân viên: quản trị vào **Nhân viên → Xem → Đặt lại mật khẩu**.
- Quên mật khẩu `admin`: chạy `npm run seed` (dữ liệu sẽ về mẫu).

---

## 3. Kịch bản demo (khoảng 10 phút)

### Chuẩn bị (làm trong ngày demo)

1. Dừng server nếu đang chạy.
2. Chạy `npm run seed`, rồi `npm start`.
   Dữ liệu mẫu được tạo tính đến ngày chạy lệnh. Để lâu không tạo lại, biểu đồ chuyên cần sẽ hiện nhiều người "Vắng".
3. Mở **cửa sổ thường** cho quản trị và **cửa sổ ẩn danh** (`Ctrl + Shift + N`) cho nhân viên, để đăng nhập hai vai trò cùng lúc. Không tích *Ghi nhớ đăng nhập*.

### Phần A: Quản trị (`admin` / `admin123`)

| Bước | Thao tác | Điểm cần nói |
|---|---|---|
| A1 | Xem **Tổng quan** | 4 thẻ số liệu hôm nay và 3 biểu đồ |
| A2 | Rê chuột lên một cột chuyên cần, bấm **Xem số liệu dạng bảng** | Biểu đồ tự vẽ, không dùng thư viện ngoài |
| A3 | Vào **Nhân viên**, bấm tiêu đề cột **Họ tên** hai lần | Sắp theo **tên** đúng thứ tự tiếng Việt, tăng rồi giảm |
| A4 | Chuyển trang, đổi **Số dòng** thành 20 | Phân trang |
| A5 | Gõ `nguyen` vào ô tìm kiếm | Tìm không cần gõ dấu |
| A6 | **+ Thêm nhân viên**: Họ tên `Trần Thị Demo`, Email `demo.tran@abc.example`, Chức danh `Thực tập sinh` | Thông báo hiện tài khoản mới (`NV025`) |

### Phần B: Nhân viên mới (cửa sổ ẩn danh)

| Bước | Thao tác | Điểm cần nói |
|---|---|---|
| B1 | Đăng nhập `NV025` / `123456` | Bị chuyển ngay sang trang **Đổi mật khẩu** |
| B2 | Thử gõ `localhost:3000/client/` lên thanh địa chỉ | Vẫn bị giữ lại: máy chủ chặn mọi API cho đến khi đổi |
| B3 | Đổi mật khẩu thành `NhanVien@2026` | Vào được khu vực nhân viên |
| B4 | Bấm **Chấm công vào** | Giờ lấy theo máy chủ |
| B5 | Vào **Nghỉ phép → + Tạo đơn**, chọn một ngày thứ 2 đến thứ 6 tuần sau | Số ngày phép còn lại được kiểm tra |

### Phần C: Quản trị xử lý

| Bước | Thao tác | Điểm cần nói |
|---|---|---|
| C1 | Nhấn `F5`, vào **Nghỉ phép**, bấm **Duyệt** đơn của `Trần Thị Demo` | Số đơn chờ cạnh menu giảm đi |
| C2 | Vào **Bảng lương** (tháng trước đang là *Bản nháp*), bấm **Sửa** dòng `NV001`, nhập Thưởng `1000000` | Thực nhận tự tính lại |
| C3 | Bấm **Phiếu** ở dòng `NV001` | Phiếu ghi *BẢN TẠM TÍNH* |
| C4 | Đóng phiếu, bấm **Chốt và chi trả** | Đã chốt thì không sửa được nữa |

### Phần D: Nhân viên xem phiếu lương (cửa sổ ẩn danh)

| Bước | Thao tác | Điểm cần nói |
|---|---|---|
| D1 | Đăng xuất, đăng nhập `NV001` / `123456`, đổi mật khẩu | |
| D2 | **Bảng lương → Xem và in phiếu lương** | Nhân viên chỉ thấy phiếu của mình, chỉ tháng đã chi trả |
| D3 | **In / Lưu PDF** → chọn *Save as PDF* | Bỏ tích *Headers and footers* để bản in gọn |

### Phần E: Tuyển dụng, đánh giá, nhật ký (quản trị)

| Bước | Thao tác | Điểm cần nói |
|---|---|---|
| E1 | **Tuyển dụng**: đổi ô giai đoạn trên thẻ một ứng viên | Thẻ nhảy sang cột mới |
| E2 | **Đánh giá → + Thêm đánh giá** | Nhân viên xem được đánh giá của mình |
| E3 | **Nhật ký** → lọc theo mục *Bảng lương* | Mọi thao tác vừa làm đều được ghi: ai, lúc nào, làm gì |

### Phần F: Bảo mật

| Bước | Thao tác | Kết quả mong đợi |
|---|---|---|
| F1 | Đăng nhập `NV002` với mật khẩu sai 5 lần, rồi thử lần 6 | Bị tạm khoá 10 phút (khởi động lại server để mở ngay) |
| F2 | Đang là nhân viên, gõ `localhost:3000/admin/` | Bị đưa về `/client/` |
| F3 | Mở `localhost:3000/api/employees` trên thanh địa chỉ | `Bạn chưa đăng nhập` |
| F4 | Mở file `backend/data/users.json` trong VS Code | Chỉ có chuỗi băm, không có mật khẩu |

---

## 4. Ảnh giao diện

**Đăng nhập**

![Trang đăng nhập](docs/anh/1-dang-nhap.png)

**Tổng quan (quản trị)**

![Tổng quan quản trị](docs/anh/2-tong-quan.png)

**Nhân viên: sắp xếp và phân trang**

![Danh sách nhân viên](docs/anh/3-nhan-vien.png)

**Đổi mật khẩu ở lần đăng nhập đầu**

![Đổi mật khẩu](docs/anh/4-doi-mat-khau.png)

**Bảng lương (quản trị)**

![Bảng lương](docs/anh/5-bang-luong.png)

**Phiếu lương để in**

![Phiếu lương](docs/anh/6-phieu-luong.png)

**Khu vực nhân viên**

![Tổng quan nhân viên](docs/anh/7-trang-nhan-vien.png)

**Nhật ký hoạt động**

![Nhật ký hoạt động](docs/anh/8-nhat-ky.png)

---

## 5. Chức năng

| Mục | Quản trị | Nhân viên |
|---|---|---|
| Tổng quan | Số liệu hôm nay, biểu đồ chuyên cần / quỹ lương / nghỉ phép, duyệt đơn nhanh | Chấm công, ngày phép, lương gần nhất |
| Nhân viên | Thêm, xem, sửa, xoá, tìm, lọc, **sắp xếp, phân trang**, xuất CSV, đặt lại mật khẩu | Không có |
| Chấm công | Xem theo ngày, sửa công | Chấm vào/ra, bảng công tháng |
| Nghỉ phép | Duyệt, từ chối, tạo hộ, xoá | Xin nghỉ, huỷ đơn đang chờ, xem ngày phép còn lại |
| Bảng lương | Tính, điều chỉnh, chốt chi trả, xuất CSV, **in phiếu lương** | Xem và **in phiếu lương** của mình |
| Tuyển dụng | Vị trí tuyển, ứng viên theo giai đoạn | Không có |
| Đánh giá | Thêm, sửa, xoá | Xem đánh giá của mình |
| Nhật ký | **Xem, tìm, lọc nhật ký hoạt động** | Không có |
| Cài đặt | Công ty, giờ làm, phòng ban, đổi mật khẩu | Hồ sơ, đổi mật khẩu |

### Cách tính

- **Ngày công chuẩn:** số ngày thứ 2 đến thứ 6 trong tháng (chưa trừ ngày lễ).
- **Ngày được trả lương:** ngày có chấm công, hoặc có đơn *Phép năm* / *Làm từ xa* đã duyệt.
- **Thực nhận** = lương cơ bản × ngày được trả / ngày chuẩn + phụ cấp + thưởng − bảo hiểm − khấu trừ.
- **Bảo hiểm** = lương cơ bản × tỷ lệ trong Cài đặt (mặc định 10,5%).
- **Đi muộn:** giờ vào sau mốc trong Cài đặt (mặc định 08:15).

---

## 6. Cấu trúc thư mục

```
Nhom5/
├── backend/                  BACKEND: máy chủ (Node.js + Express)
│   ├── server.js               Khởi động máy chủ, gắn các API
│   ├── config.js               Cổng, khoá JWT, thời hạn đăng nhập
│   ├── routes/                 API theo chức năng (auth, employees, payroll, activity...)
│   ├── middleware/
│   │   ├── auth.js               Kiểm tra JWT, phân quyền, bắt đổi mật khẩu
│   │   └── security.js           Tiêu đề bảo mật, chống dò mật khẩu
│   ├── utils/
│   │   ├── db.js                 Đọc / ghi file JSON
│   │   ├── hr.js                 Nghiệp vụ: ngày phép, tính lương
│   │   ├── charts.js             Số liệu cho biểu đồ
│   │   ├── activity.js           Ghi nhật ký hoạt động
│   │   ├── dates.js, validate.js
│   │   └── seed.js               Tạo dữ liệu mẫu
│   └── data/                   File JSON (tự tạo ở lần chạy đầu)
├── frontend/                 FRONTEND: giao diện
│   ├── index.html              Địa chỉ gốc, chuyển tới đúng khu vực
│   ├── login.html              Đăng nhập
│   ├── change-password.html    Bắt buộc đổi mật khẩu
│   ├── admin/                  ADMIN: giao diện Quản trị (pages/ có 9 trang)
│   ├── client/                 CLIENT: giao diện Nhân viên (pages/ có 6 trang)
│   └── shared/                 Dùng chung
│       ├── css/style.css         Toàn bộ giao diện, kể cả kiểu in
│       └── js/                   api.js, shell.js, ui.js, charts.js, payslip.js...
├── docs/anh/                 Ảnh dùng trong README
├── package.json              Danh sách thư viện và lệnh chạy
└── .vscode/launch.json       Cấu hình nhấn F5
```

| Địa chỉ | Dành cho |
|---|---|
| http://localhost:3000/login.html | Đăng nhập |
| http://localhost:3000/admin/ | Quản trị / Nhân sự |
| http://localhost:3000/client/ | Nhân viên |

**Đường đi của một thao tác** (ví dụ duyệt đơn): `admin/pages/leaves.js` → `shared/js/api.js` (gắn JWT) → `middleware/auth.js` (kiểm tra) → `routes/leaves.js` (xử lý) → `utils/db.js` (ghi `leaves.json`) → `utils/activity.js` (ghi nhật ký).

---

## 7. Dữ liệu

Mỗi file JSON trong `backend/data/` đóng vai trò một bảng.

| File | Nội dung chính | Liên kết |
|---|---|---|
| `users.json` | Tài khoản, mật khẩu đã băm, vai trò, cờ phải đổi mật khẩu | `employeeId` → employees |
| `employees.json` | Hồ sơ, lương cơ bản, phụ cấp | `departmentId` → departments |
| `departments.json` | Phòng ban | |
| `attendance.json` | Ngày, giờ vào, giờ ra | `employeeId` → employees |
| `leaves.json` | Đơn nghỉ: loại, từ ngày, đến ngày, trạng thái | `employeeId` → employees |
| `payrolls.json` | Bảng lương từng tháng và các dòng lương | `items[].employeeId` |
| `jobs.json` | Vị trí tuyển dụng | `departmentId` → departments |
| `candidates.json` | Ứng viên và giai đoạn | `jobId` → jobs |
| `reviews.json` | Đánh giá | `employeeId` → employees |
| `activity.json` | Nhật ký hoạt động (giữ 2000 dòng mới nhất) | |
| `settings.json` | Thiết lập công ty | |
| `jwt-secret.txt` | Khoá bí mật ký JWT (tự sinh) | |

- **Sao lưu:** chép thư mục `backend/data/` sang nơi khác.
- **Gửi cho người khác:** không gửi `node_modules/` và các file dữ liệu. Mỗi máy tự tạo dữ liệu riêng, **không đồng bộ với nhau**.

---

## 8. API

Mọi API (trừ đăng nhập) cần header `Authorization: Bearer <token>`.

| Phương thức và đường dẫn | Chức năng | Quyền |
|---|---|---|
| `POST /api/auth/login` | Đăng nhập, trả về JWT | Công khai |
| `GET /api/auth/me` | Thông tin tài khoản | Đã đăng nhập |
| `POST /api/auth/change-password` | Đổi mật khẩu | Đã đăng nhập |
| `GET /api/dashboard` | Tổng quan (quản trị có thêm số liệu biểu đồ) | Theo vai trò |
| `GET/POST /api/employees`, `PUT/DELETE /api/employees/:id` | Nhân viên | Quản trị |
| `POST /api/employees/:id/reset-password` | Đặt lại mật khẩu | Quản trị |
| `GET /api/employees/me` | Hồ sơ của tôi | Nhân viên |
| `/api/departments` | Phòng ban | Xem: tất cả; sửa: quản trị |
| `GET/PUT /api/attendance` | Bảng công công ty, sửa công | Quản trị |
| `GET /api/attendance/me`, `POST /check-in`, `/check-out` | Chấm công cá nhân | Nhân viên |
| `GET/POST /api/leaves`, `DELETE /api/leaves/:id` | Đơn nghỉ | Nhân viên chỉ đơn của mình |
| `PUT /api/leaves/:id/decision` | Duyệt / từ chối | Quản trị |
| `GET /api/payroll`, `POST /generate`, `PUT /:month/items/:employeeId`, `POST /:month/pay` | Bảng lương | Quản trị |
| `GET /api/payroll/me` | Phiếu lương của tôi | Nhân viên |
| `/api/recruitment` | Tuyển dụng | Quản trị |
| `/api/reviews` | Đánh giá | Xem: theo vai trò; sửa: quản trị |
| `GET /api/activity` | Nhật ký hoạt động | Quản trị |
| `/api/settings` | Thiết lập | Xem: tất cả; sửa: quản trị |

---

## 9. Bảo mật đã áp dụng

- Mật khẩu được băm bằng bcryptjs, không lưu dạng đọc được.
- Tài khoản còn dùng mật khẩu mặc định bị **máy chủ chặn** cho đến khi đổi.
- JWT hết hạn sau 8 giờ (7 ngày nếu chọn *Ghi nhớ đăng nhập*). Đổi hoặc đặt lại mật khẩu sẽ vô hiệu phiên cũ.
- Phân quyền được kiểm tra ở máy chủ, không chỉ ẩn nút trên giao diện.
- Đăng nhập sai 5 lần bị tạm khoá 10 phút.
- Nhật ký hoạt động ghi cả đăng nhập thất bại, không ghi mật khẩu.
- Dữ liệu hiển thị được mã hoá để chống XSS, kèm tiêu đề Content-Security-Policy.
- Xuất CSV chặn công thức độc hại khi mở bằng Excel.
- Server chỉ nhận kết nối từ chính máy đang chạy.

---

## 10. Câu hỏi vấn đáp thường gặp

**1. Đăng nhập bằng JWT hoạt động thế nào?**
Đăng nhập đúng thì máy chủ ký một token chứa mã tài khoản và mã phiên (`signToken` trong `middleware/auth.js`). Trình duyệt lưu token và gửi kèm mỗi lần gọi API (`shared/js/api.js`). `requireAuth` kiểm tra chữ ký, hạn dùng, rồi đọc lại tài khoản xem còn hoạt động không.

**2. Vì sao dùng bcrypt mà không lưu mật khẩu thẳng?**
bcrypt băm một chiều và tự thêm "muối", nên hai người cùng mật khẩu vẫn ra hai chuỗi khác nhau. Lộ file `users.json` cũng không đọc ngược ra mật khẩu. Số vòng băm đặt ở `config.js`.

**3. Phân quyền kiểm tra ở đâu? Ẩn menu có đủ không?**
Không đủ. `requireAdmin` (`middleware/auth.js`) chặn ở máy chủ. Nhân viên gọi thẳng API quản trị sẽ nhận lỗi 403. Dữ liệu cá nhân được lọc theo `req.user.employeeId`, không tin mã do trình duyệt gửi lên.

**4. Bắt đổi mật khẩu làm thế nào?**
Khi đăng nhập bằng `123456`, tài khoản được đánh dấu `mustChangePassword` (`routes/auth.js`). `requirePasswordChanged` trả lỗi 403 cho mọi API khác đến khi đổi xong.

**5. Nhật ký hoạt động ghi bằng cách nào?**
Sau mỗi thao tác thay đổi dữ liệu thành công, route gọi `logActivity` (`utils/activity.js`). Không có API sửa hay xoá nhật ký. Lưu ý: người có quyền vào máy chủ vẫn sửa được file.

**6. Biểu đồ vẽ bằng gì?**
Máy chủ tính số liệu (`utils/charts.js`), trình duyệt vẽ bằng HTML và CSS (`shared/js/charts.js`). Không dùng thư viện ngoài.

**7. Lưu bằng file JSON có nhược điểm gì?**
Mỗi lần ghi phải ghi lại cả file, không có giao dịch cho nhiều file cùng lúc, chỉ hợp quy mô nhỏ chạy một server. Để giảm rủi ro hỏng file, `utils/db.js` ghi ra file tạm rồi mới đổi tên. Dùng thật nên chuyển sang MySQL hoặc MongoDB.

**8. Nếu có 1.000 nhân viên thì sao?**
Hiện phân trang và sắp xếp làm ở trình duyệt, máy chủ vẫn gửi toàn bộ danh sách. Dữ liệu lớn thì nên phân trang ngay ở máy chủ (nhận tham số `page`, `pageSize`, `sort`) và dùng cơ sở dữ liệu thật.

**9. Chống XSS thế nào?**
Mọi giá trị chèn vào giao diện qua `html` trong `shared/js/ui.js` đều được mã hoá. Thêm nhân viên tên `<img src=x>` thì chỉ hiện ra chữ.

---

## 11. Lỗi thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| `Cannot find module 'express'` | Chưa chạy `npm install` |
| `'npm' is not recognized` | Chưa cài Node.js, hoặc cần mở lại VS Code |
| `running scripts is disabled` | Dùng `npm.cmd` thay cho `npm` |
| `Cổng 3000 đang được dùng` | Tắt cửa sổ server cũ, hoặc đổi số cổng trong `backend/config.js` |
| Vừa sửa code backend mà không thấy đổi | Dừng server rồi chạy lại |
| Đăng nhập nhân viên bị chuyển sang trang đổi mật khẩu | Đúng thiết kế, đặt mật khẩu mới là vào được |
| Bị báo sai quá nhiều lần | Đợi 10 phút hoặc khởi động lại server |
| Biểu đồ quỹ lương chỉ có 1 cột | Dữ liệu tạo từ bản cũ, chạy `npm run seed` (mất dữ liệu đang có) |
| Biểu đồ chuyên cần toàn "Vắng" | Dữ liệu mẫu đã cũ, chạy `npm run seed` |

---

## 12. Giới hạn

Đây là đồ án chạy trên một máy.

- Bảng lương tính đơn giản: chưa có thuế thu nhập cá nhân, ngày lễ, tăng ca, mức trần bảo hiểm.
- Tài khoản `admin` không bị bắt đổi mật khẩu mặc định, để tiện chạy thử.
- Phân trang làm ở trình duyệt.
- Muốn đưa lên Internet cần HTTPS, cơ sở dữ liệu thật và đổi toàn bộ mật khẩu mẫu.
