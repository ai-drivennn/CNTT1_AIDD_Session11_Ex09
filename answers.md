# Trả lời yêu cầu Bài tập Ex09 — Dọn máy chủ mà không đổi hành vi

## 1. Liệt kê hành vi các đường API mà bộ test gốc chưa canh

Bộ test gốc (`tests/booking-basics.test.js`, 9 test) chưa canh các hành vi sau của `server/index.js`:

| STT | Đường API | Hành vi hiện tại chưa có test canh |
|---|---|---|
| 1 | `GET /api/bookings?owner=<name>` | Lọc danh sách lịch đặt theo đúng `owner` (chỉ trả về lịch của người đó, sắp xếp tăng dần theo `date`, `startTime`, `id`). |
| 2 | `POST /api/bookings` (`repeatWeekly: true, skipConflicts: true`) | Bỏ qua các tuần trùng giờ và chỉ tạo các tuần còn trống (`201`, trả `createdCount`, `seriesId`, `dates`). |
| 3 | `POST /api/bookings` (`repeatWeekly: true`, `weeks` ngoài 2–12) | Từ chối với mã `400` và thông báo `"Số tuần lặp phải là số nguyên từ 2 đến 12"`. |
| 4 | `POST /api/bookings` (`repeatWeekly: true`, tất cả tuần đều trùng) | Từ chối với mã `409` và thông báo `"Tất cả các tuần được chọn đều đã có lịch đặt"`. |
| 5 | `PATCH /api/bookings/:id/cancel` (`scope: 'following'`) | Hủy các buổi từ `existing.date` trở đi mà chưa bắt đầu, giữ nguyên các buổi trước đó và các buổi đã bắt đầu, trả về `cancelledIds`. |
| 6 | `POST /api/bookings` sau khi hủy lịch | Khung giờ của lịch đã `cancelled` được mở lại để đặt mới (`201`). |
| 7 | `GET /api/rooms?date=YYYY-MM-DD` | Trả danh sách phòng kèm `bookedSlots` chỉ gồm các lịch có `status = 'booked'`. |

**Kiểm chứng lỗ hổng trước khi viết test:**
- Thử làm hỏng hành vi #1 (bỏ điều kiện `WHERE b.owner = ?` trong `GET /api/bookings` ở `server/index.js`).
- Chạy `npm test` → kết quả vẫn **xanh toàn bộ (`tests 9, pass 9, fail 0`)**, chứng minh bộ test gốc không phát hiện được lỗi này. Sau đó hoàn tác `server/index.js`.

## 2. Bổ sung test giữ hành vi & làm hỏng từng chỗ để thấy đỏ

Đã thêm tệp [tests/bookings-characterization.test.js](tests/bookings-characterization.test.js) (commit `0f1b589`) với 5 test giữ hành vi (14/14 pass ngay lập tức). Kiểm chứng bằng cách làm hỏng từng chỗ trong `server/index.js` (xem chi tiết tại `evidence/02-mutation-checks.txt`):

| Chỗ làm hỏng trong `server/index.js` | Kết quả `npm test` | Test báo đỏ |
|---|---|---|
| Bỏ lọc `WHERE b.owner = ?` trong `GET /api/bookings` | **Đỏ** (`13 pass, 1 fail`) | `GET /api/bookings?owner=Nam chỉ trả về lịch của Nam` |
| Bỏ kiểm tra `!skipConflicts` khi có `conflictDates` | **Đỏ** (`13 pass, 1 fail`) | `đặt lặp tuần với skipConflicts: true bỏ qua tuần trùng và chỉ tạo các tuần trống` |
| Bỏ lọc `date >= ?` khi hủy `scope: 'following'` | **Đỏ** (`13 pass, 1 fail`) | `hủy các buổi còn lại (scope: following) chỉ hủy từ buổi được chọn trở đi` |

Mỗi lần làm hỏng đều được hoàn tác ngay bằng `git checkout -- server/index.js` trước khi commit riêng tệp test (`0f1b589`).

## 3. Tách `server/bookings.js` mà không đổi hành vi

Commit `faf6b98`: tách toàn bộ logic xử lý `/api/bookings` và `/api/bookings/:id/cancel` (gồm `getCurrentLocalDateTime`, `isBookingNotStarted`, `handleListBookings`, `handleCreateBooking`, `handleCancelBooking`, `handleBookingsRequest`) từ `server/index.js` sang `server/bookings.js`.

- `npm test`: **14 tests, 14 pass, 0 fail** (xem `evidence/03-after-extract-test.txt`).
- `git status` trước khi commit: chỉ có `modified: server/index.js` và `untracked: server/bookings.js`.
- `git diff --stat -- tests`: **trống** (không sửa bất kỳ tệp test nào trong lúc tách).

## 4. Kiểm tra trên Web (3 màn hình)

Đã mở ứng dụng web sau khi tách `server/bookings.js` và đi qua đủ 3 màn hình:
- `evidence/04-screen-dat-phong.png` — Màn hình **Đặt phòng**
- `evidence/05-screen-phong-hop.png` — Màn hình **Phòng họp**
- `evidence/06-screen-lich-cua-toi.png` — Màn hình **Lịch của tôi**
