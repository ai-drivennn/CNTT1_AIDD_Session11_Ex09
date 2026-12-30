import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

test('GET /api/bookings?owner=Nam chỉ trả về lịch của Nam', async () => {
  const response = await app.api('/api/bookings?owner=Nam');
  assert.equal(response.status, 200);
  assert.ok(response.body.length > 0);
  assert.ok(response.body.every((item) => item.owner === 'Nam'));
});

test('đặt lặp tuần với skipConflicts: true bỏ qua tuần trùng và chỉ tạo các tuần trống', async () => {
  assert.equal((await app.book({roomId: 2, date: '2099-07-08', title: 'Chặn tuần 2'})).status, 201);
  const response = await app.book({
    roomId: 2,
    date: '2099-07-01',
    title: 'Chuỗi bỏ trùng',
    repeatWeekly: true,
    weeks: 3,
    skipConflicts: true,
  });
  assert.equal(response.status, 201);
  assert.equal(response.body.createdCount, 2);
  assert.deepEqual(response.body.dates, ['2099-07-01', '2099-07-15']);
  assert.ok(response.body.seriesId);

  const saved = (await app.listBookings()).filter((item) => item.title === 'Chuỗi bỏ trùng');
  assert.equal(saved.length, 2);
  assert.ok(saved.every((item) => item.seriesId === response.body.seriesId));
});

test('đặt lặp tuần với số tuần ngoài khoảng 2–12 bị từ chối 400', async () => {
  const tooFew = await app.book({date: '2099-08-01', title: 'Lặp 1 tuần', repeatWeekly: true, weeks: 1});
  assert.equal(tooFew.status, 400);
  assert.equal(tooFew.body.error, 'Số tuần lặp phải là số nguyên từ 2 đến 12');

  const tooMany = await app.book({date: '2099-08-01', title: 'Lặp 13 tuần', repeatWeekly: true, weeks: 13});
  assert.equal(tooMany.status, 400);
});

test('hủy các buổi còn lại (scope: following) chỉ hủy từ buổi được chọn trở đi', async () => {
  const created = await app.book({
    roomId: 3,
    date: '2099-09-01',
    title: 'Chuỗi hủy từ buổi 2',
    repeatWeekly: true,
    weeks: 3,
  });
  assert.equal(created.status, 201);

  const series = (await app.listBookings()).filter((item) => item.title === 'Chuỗi hủy từ buổi 2');
  assert.equal(series.length, 3);

  const response = await app.api(`/api/bookings/${series[1].id}/cancel`, 'PATCH', {scope: 'following'});
  assert.equal(response.status, 200);
  assert.deepEqual(response.body.cancelledIds, [series[1].id, series[2].id]);

  const updated = (await app.listBookings()).filter((item) => item.title === 'Chuỗi hủy từ buổi 2');
  assert.equal(updated.find((item) => item.id === series[0].id).status, 'booked');
  assert.equal(updated.find((item) => item.id === series[1].id).status, 'cancelled');
  assert.equal(updated.find((item) => item.id === series[2].id).status, 'cancelled');
});

test('khung giờ của lịch đã hủy được mở lại để đặt mới', async () => {
  assert.equal((await app.book({roomId: 1, date: '2099-10-01', title: 'Lịch đặt trước'})).status, 201);
  const first = (await app.listBookings()).find((item) => item.title === 'Lịch đặt trước');

  const cancelRes = await app.api(`/api/bookings/${first.id}/cancel`, 'PATCH', {scope: 'single'});
  assert.equal(cancelRes.status, 200);

  const rebookRes = await app.book({roomId: 1, date: '2099-10-01', title: 'Lịch đặt lại'});
  assert.equal(rebookRes.status, 201);
});
