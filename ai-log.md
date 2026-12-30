# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | Liệt kê các hành vi của các đường API trong `server/index.js` mà `tests/booking-basics.test.js` chưa canh, sau đó thử làm hỏng một chỗ để kiểm chứng bộ test gốc vẫn xanh. | Liệt kê 7 hành vi chưa được canh (lọc `owner`, `skipConflicts`, kiểm tra `weeks` 2–12, hủy `following`, đặt lại giờ đã hủy, `rooms?date=...`, chuỗi trùng toàn bộ). Thử bỏ lọc `WHERE b.owner = ?` và chạy `npm test` vẫn 9/9 pass, rồi hoàn tác. | Xác nhận đúng là bộ test gốc bỏ lọt lỗi lọc `owner`. Chốt chuyển sang viết test giữ hành vi trước khi tách tệp. |
| 2 | Viết thêm test giữ hành vi cho ít nhất ba hành vi chưa canh vào tệp test mới trước khi tách, chạy thử và làm hỏng từng chỗ để thấy đỏ, rồi commit riêng tệp test. | Tạo `tests/bookings-characterization.test.js` (5 test mới, tổng 14/14 pass). Thử làm hỏng 3 chỗ (`owner`, `skipConflicts`, `following`) — cả 3 đều làm test tương ứng đỏ (13 pass / 1 fail), sau đó hoàn tác. | Kiểm tra `git status` thấy chỉ thêm tệp test mới, chạy lại `npm test` xanh 14/14. Chốt commit riêng tệp test (`0f1b589`). |
| 3 | Tách phần xử lý lịch đặt từ `server/index.js` sang `server/bookings.js`, không đổi hành vi và không sửa tệp test. | Tạo `server/bookings.js` chứa `handleBookingsRequest` cùng các hàm xử lý `GET/POST /api/bookings` và `PATCH/POST /api/bookings/:id/cancel`; rút gọn `server/index.js` gọi sang `handleBookingsRequest`. | Chạy `npm test` đạt 14/14 pass; xem `git status` chỉ có `server/index.js` và `server/bookings.js`; `git diff --stat -- tests` trống hoàn toàn. Chốt commit (`faf6b98`). |
| 4 | Mở web đi qua cả ba màn hình (`Đặt phòng`, `Phòng họp`, `Lịch của tôi`) và chụp ảnh bằng chứng. | Build giao diện, chạy server với `server/bookings.js` mới tách, đi qua 3 màn hình và chụp 3 ảnh lưu vào `evidence/`. | Mở xem cả 3 ảnh chụp màn hình: giao diện, danh sách phòng và danh sách lịch của Nam hiển thị đầy đủ, không có lỗi. |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Trước khi làm | `npm test` | `tests 9, pass 9, fail 0` | Không có | `4aceda1` |
| Thêm test giữ hành vi | `npm test` | `tests 14, pass 14, fail 0` | Không có (xanh ngay; đã làm hỏng 3 chỗ để xác nhận đỏ) | `0f1b589` |
| Sau khi tách `server/bookings.js` | `npm test` | `tests 14, pass 14, fail 0` | Không có (`git diff --stat -- tests` trống) | `faf6b98` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| (Trước khi thêm test) Bỏ `WHERE b.owner = ?` trong `GET /api/bookings` | **Xanh** (`9 pass, 0 fail`) | Hoàn tác `server/index.js`, xác nhận bộ test gốc có lỗ hổng cần bổ sung test giữ hành vi. |
| (Sau khi thêm test) Bỏ lọc `WHERE b.owner = ?` trong `GET /api/bookings` | **Đỏ** (`13 pass, 1 fail` — test #10 fail) | Hoàn tác `server/index.js`, xác nhận test lọc `owner` hoạt động đúng. |
| (Sau khi thêm test) Bỏ kiểm tra `!skipConflicts` trong `POST /api/bookings` | **Đỏ** (`13 pass, 1 fail` — test #11 fail) | Hoàn tác `server/index.js`, xác nhận test `skipConflicts: true` hoạt động đúng. |
| (Sau khi thêm test) Bỏ lọc `date >= ?` trong `scope: 'following'` | **Đỏ** (`13 pass, 1 fail` — test #13 fail) | Hoàn tác `server/index.js`, xác nhận test hủy `following` hoạt động đúng. |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

Không phát hiện chỗ agent làm lệch hành vi khi tách tệp. Đã kiểm tra trực tiếp các điểm sau:
- Đọc đối chiếu toàn bộ mã trả về (`200`, `201`, `400`, `404`, `409`), thông báo lỗi tiếng Việt, cấu trúc JSON trả về và câu lệnh SQL giữa `server/index.js` cũ và `server/bookings.js` mới: khớp 100%.
- Kiểm tra `git diff --stat -- tests` sau khi tách: trống hoàn toàn, không sửa tệp test.
- Chạy `npm test` (14/14 pass) và kiểm tra thực tế trên web qua đủ 3 màn hình (`Đặt phòng`, `Phòng họp`, `Lịch của tôi`).

## 5. Giải thích bằng lời của mình

- **Test nào canh quy tắc, nó gửi gì và mong gì?**
  - `tests/booking-basics.test.js` (9 test gốc) canh các luồng cơ bản: đặt lịch hợp lệ, giờ kết thúc không sau giờ bắt đầu, trùng giờ, liền kề, lặp tuần có xung đột, lặp 3 tuần, hủy đổi trạng thái, hủy không tồn tại (404), và từ chối hủy lịch đã qua (409).
  - `tests/bookings-characterization.test.js` (5 test bổ sung) canh thêm các hành vi quan trọng của `/api/bookings` trước khi tách:
    - Gửi `GET /api/bookings?owner=Nam` → mong nhận `200` và mọi phần tử trả về đều có `owner === 'Nam'`.
    - Gửi `POST /api/bookings` với `repeatWeekly: true, weeks: 3, skipConflicts: true` khi tuần 2 bị chặn → mong nhận `201`, `createdCount: 2`, chỉ tạo tuần 1 và tuần 3 chung `seriesId`.
    - Gửi `POST /api/bookings` với `weeks: 1` và `weeks: 13` → mong nhận `400` cùng đúng thông báo lỗi.
    - Gửi `PATCH /api/bookings/:id/cancel` với `{scope: 'following'}` từ buổi 2 của chuỗi 3 tuần → mong nhận `200`, chỉ buổi 2 và 3 chuyển `cancelled`, buổi 1 vẫn `booked`.
    - Hủy một lịch rồi gửi `POST /api/bookings` đặt lại đúng phòng, ngày, giờ đó → mong nhận `201`.
- **Bộ test còn chưa canh điều gì?**
  - Chưa có test riêng cho `GET /api/rooms?date=YYYY-MM-DD` (kiểm tra `bookedSlots` chỉ chứa lịch `booked` và ẩn lịch `cancelled`).
  - Chưa có test cho trường hợp `POST /api/bookings` gửi `date` sai định dạng hoặc thiếu trường bắt buộc, và trường hợp tất cả các tuần trong chuỗi lặp đều bị trùng (`409`).
  - Chưa có test cho `POST /api/bookings/:id/cancel` (phương thức `POST` thay vì `PATCH`) hoặc `scope: 'following'` khi mọi buổi còn lại đều đã bắt đầu.
