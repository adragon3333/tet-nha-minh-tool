// Hai đoạn chạy trong trình duyệt tích hợp (javascript_tool), trên tab www.tiktok.com.
// (Trang TikTok chặn gửi dữ liệu ra localhost, nên link được dồn vào sessionStorage của tab.)

// ĐOẠN 1 — chạy sau khi mở MỖI trang nguồn (tìm kiếm / hashtag / hồ sơ kênh).
// Sửa SRC (vd '?hộp quà tết', '#tet2027', '@tetnayconseve2026'); SCROLL = 0 cho trang hồ sơ kênh (cuộn sẽ bị đá về trang chủ).
await (async (SRC = '#tet2027', N = 25, SCROLL = 4, MAX_DAYS = 45) => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  await wait(3000);
  for (let i = 0; i < SCROLL; i++) { window.scrollBy(0, 2500); await wait(1500); }
  const store = JSON.parse(sessionStorage.getItem('tnm') || '{}');
  let added = 0, old = 0;
  const links = [...new Set([...document.querySelectorAll('a[href*="/video/"]')].map(a => a.href.split('?')[0]))].slice(0, N);
  for (const l of links) {
    const m = l.match(/@([^/]+)\/video\/(\d+)/); if (!m) continue;
    const ageDays = (Date.now() / 1000 - Number(BigInt(m[2]) >> 32n)) / 86400;
    if (!SRC.startsWith('@') && ageDays > MAX_DAYS) { old++; continue; }
    if (store[m[2]]) { if (!store[m[2]][1].includes(SRC)) store[m[2]][1] += ',' + SRC; }
    else { store[m[2]] = [m[1], SRC]; added++; }
  }
  sessionStorage.setItem('tnm', JSON.stringify(store));
  return `${SRC}: +${added} mới, ${old} cũ bỏ qua, tổng ${Object.keys(store).length}`;
})()

// ĐOẠN 2 — chạy MỘT lần ở cuối: xuất danh sách để ghi vào data/inbox/<ngày>.txt, rồi xoá bộ nhớ tạm.
(() => {
  const s = JSON.parse(sessionStorage.getItem('tnm') || '{}');
  sessionStorage.removeItem('tnm');
  return Object.entries(s).map(([id, [u, src]]) => `https://www.tiktok.com/@${u}/video/${id}\t${src}`).join('\n');
})()
