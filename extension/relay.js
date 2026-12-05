// Cầu nối trang TikTok ↔ extension: chuyển dữ liệu video về background, chụp khung hình video thắng (2 ảnh/giây),
// cuộn nhẹ khi đang ở tab quét ngầm, và dừng ngay nếu TikTok hiện CAPTCHA (không bao giờ tự giải).
(() => {
  const send = msg => new Promise(r => { try { chrome.runtime.sendMessage(msg, x => { void chrome.runtime.lastError; r(x); }); } catch { r(null); } });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const doneFrames = new Set();
  let need = new Map();     // id → thời lượng (giây) của video cần khung hình
  let busy = false;

  window.addEventListener('message', e => {
    if (e.source !== window || e.data?.__tnm !== 'items') return;
    const items = e.data.items || [];
    for (const it of items) if (it.video) { delete it.video.playAddr; delete it.video.downloadAddr; }
    send({ type: 'items', items, page: e.data.page, api: e.data.api });
    queueFrames();
  });

  // ---- khung hình: chụp ngay từ video CHÍNH đang phát trên trang /video/<id> (phiên đăng nhập của bạn) ----
  // 2 ảnh / giây (tối đa 80) để dựng lại phân cảnh: động tác tay, góc máy, sản phẩm. Chụp xong trả video về đầu và phát tiếp.
  const STEP = 0.5, MAX = 80, W = 360;
  const pageId = () => location.pathname.match(/\/video\/(\d{10,25})/)?.[1];
  async function mainVideo(dur) {
    const dur0 = dur > 0 && dur < 600 ? dur : 0;   // thời lượng lạ (vd 10006) → bỏ qua, lấy video to nhất
    const t0 = Date.now();
    while (Date.now() - t0 < 25000) {
      const vs = [...document.querySelectorAll('video')].filter(x => x.readyState >= 1 && isFinite(x.duration) && x.duration > 0);
      // khớp thời lượng để không chụp nhầm video quảng cáo / video gợi ý
      const v = vs.filter(x => !dur0 || Math.abs(x.duration - dur0) < 1.5)
        .sort((a, b) => b.getBoundingClientRect().height - a.getBoundingClientRect().height)[0];
      if (v) return v;
      await sleep(500);
    }
    throw new Error('không thấy video chính đúng thời lượng' + (dur0 ? ` (${dur0}s)` : ''));
  }
  async function capture(id) {
    const v = await mainVideo(need.get(id));
    const dur = v.duration;
    v.pause();
    const H = Math.round(W * (v.videoHeight / v.videoWidth || 16 / 9));
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const frames = [], at = [];
    try {
      for (let t = 0.1; t < dur - 0.05 && frames.length < MAX; t += STEP) {
        await new Promise(ok => { const done = () => { v.removeEventListener('seeked', done); ok(); }; v.addEventListener('seeked', done); v.currentTime = t; setTimeout(done, 6000); });
        await sleep(80);
        g.drawImage(v, 0, 0, W, H);
        try { frames.push(c.toDataURL('image/jpeg', 0.7)); } catch { throw new Error('trình duyệt không cho đọc khung hình video này'); }
        at.push(+t.toFixed(1));
      }
    } finally { v.currentTime = 0; v.play().catch(() => {}); }
    return { frames, times: at };
  }
  async function queueFrames() {
    const id = pageId();
    if (busy || !id || !need.has(id) || doneFrames.has(id)) return;
    busy = true; doneFrames.add(id);
    try {
      const { frames, times } = await capture(id);
      if (frames.length) await send({ type: 'frames', id, frames, times });
    } catch (e) { send({ type: 'log', level: 'frames', msg: `${id}: ${e.message}` }); }
    finally { busy = false; }
  }

  // ---- CAPTCHA: báo về và dừng quét ngầm ----
  const captchaSeen = () => !!document.querySelector('#captcha-verify-container, .captcha_verify_container, [class*="captcha-verify"], #tiktok-verify-ele, iframe[src*="captcha"]');
  let reported = false;
  const watchCaptcha = setInterval(() => {
    if (!reported && captchaSeen()) { reported = true; send({ type: 'captcha', page: location.href }); clearInterval(watchCaptcha); }
  }, 2000);

  (async () => {
    const st = await send({ type: 'hello' });
    need = new Map((st?.need || []).map(x => typeof x === 'string' ? [x, 0] : [x.id, x.duration || 0]));
    queueFrames();
    // TikTok đổi trang không tải lại (SPA): theo dõi đường dẫn để chụp khi bạn mở video cần khung hình
    let last = location.pathname;
    setInterval(() => { if (location.pathname !== last) { last = location.pathname; queueFrames(); } }, 1500);
    if (!st?.auto) return;
    // Tab quét ngầm: chờ trang tải, cuộn vài lần để TikTok tải thêm, rồi báo xong
    await sleep(6000);
    for (let i = 0; i < (st.scrolls || 0) && !captchaSeen(); i++) { window.scrollBy(0, innerHeight * 2); await sleep(2500 + Math.random() * 1500); }
    const t0 = Date.now();
    while ((busy || (need.has(pageId()) && !doneFrames.has(pageId()))) && Date.now() - t0 < 65000) { queueFrames(); await sleep(1000); }
    send({ type: 'done', page: location.href });
  })();
})();
