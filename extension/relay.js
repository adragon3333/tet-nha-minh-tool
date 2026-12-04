// Cầu nối trang TikTok ↔ extension: chuyển dữ liệu video về background, trích khung hình video thắng,
// cuộn nhẹ khi đang ở tab quét ngầm, và dừng ngay nếu TikTok hiện CAPTCHA (không bao giờ tự giải).
(() => {
  const send = msg => new Promise(r => { try { chrome.runtime.sendMessage(msg, x => { void chrome.runtime.lastError; r(x); }); } catch { r(null); } });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const play = {};          // id → { url, duration }
  const doneFrames = new Set();
  let need = new Set();
  let busy = false;

  window.addEventListener('message', e => {
    if (e.source !== window || e.data?.__tnm !== 'items') return;
    const items = e.data.items || [];
    for (const it of items) {
      const u = it.video?.playAddr || it.video?.downloadAddr;
      if (u) play[it.id] = { url: u, duration: it.video.duration };
      if (it.video) { delete it.video.playAddr; delete it.video.downloadAddr; }
    }
    send({ type: 'items', items, page: e.data.page, api: e.data.api });
    queueFrames();
  });

  // ---- khung hình: tải video (bằng phiên đăng nhập của trang) vào thẻ <video> ẩn, chụp 8 khung ----
  async function capture(id) {
    const info = play[id];
    const r = await fetch(info.url, { credentials: 'include' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const blob = await r.blob();
    if (blob.size < 20000) throw new Error('video rỗng');
    const v = document.createElement('video');
    v.muted = true; v.preload = 'auto'; v.playsInline = true;
    v.style.cssText = 'position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:0';
    document.documentElement.appendChild(v);
    const src = URL.createObjectURL(blob);
    try {
      v.src = src;
      await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('không giải mã được')); setTimeout(() => no(new Error('quá giờ tải')), 20000); });
      const dur = v.duration || info.duration || 10;
      const times = [0.3, 1.2, 2.5];
      for (let i = 0; i < 5; i++) times.push(4 + i * Math.max(dur - 4.5, 0.5) / 4);
      const W = 480, H = Math.round(W * (v.videoHeight / v.videoWidth || 16 / 9));
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d');
      const frames = [], at = [];
      for (const t of times.filter(t => t < dur)) {
        await new Promise(ok => { v.onseeked = ok; v.currentTime = t; setTimeout(ok, 5000); });
        await sleep(120);
        g.drawImage(v, 0, 0, W, H);
        frames.push(c.toDataURL('image/jpeg', 0.72)); at.push(+t.toFixed(1));
      }
      return { frames, times: at };
    } finally { URL.revokeObjectURL(src); v.remove(); }
  }
  async function queueFrames() {
    if (busy) return;
    busy = true;
    try {
      for (const id of Object.keys(play)) {
        if (!need.has(id) || doneFrames.has(id)) continue;
        doneFrames.add(id);
        try {
          const { frames, times } = await capture(id);
          if (frames.length) await send({ type: 'frames', id, frames, times });
        } catch (e) { send({ type: 'log', level: 'frames', msg: `${id}: ${e.message}` }); }
        await sleep(1500);
      }
    } finally { busy = false; }
  }

  // ---- CAPTCHA: báo về và dừng quét ngầm ----
  const captchaSeen = () => !!document.querySelector('#captcha-verify-container, .captcha_verify_container, [class*="captcha-verify"], #tiktok-verify-ele, iframe[src*="captcha"]');
  let reported = false;
  const watchCaptcha = setInterval(() => {
    if (!reported && captchaSeen()) { reported = true; send({ type: 'captcha', page: location.href }); clearInterval(watchCaptcha); }
  }, 2000);

  (async () => {
    const st = await send({ type: 'hello' });
    need = new Set(st?.need || []);
    queueFrames();
    if (!st?.auto) return;
    // Tab quét ngầm: chờ trang tải, cuộn vài lần để TikTok tải thêm, rồi báo xong
    await sleep(6000);
    for (let i = 0; i < (st.scrolls || 0) && !captchaSeen(); i++) { window.scrollBy(0, innerHeight * 2); await sleep(2500 + Math.random() * 1500); }
    const t0 = Date.now();
    while ((busy || Object.keys(play).some(id => need.has(id) && !doneFrames.has(id))) && Date.now() - t0 < 60000) { queueFrames(); await sleep(1000); }
    send({ type: 'done', page: location.href });
  })();
})();
