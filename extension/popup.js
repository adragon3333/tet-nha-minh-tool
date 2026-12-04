const $ = s => document.querySelector(s);
const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'vừa xong' : m < 60 ? m + ' phút trước' : Math.round(m / 60) + ' giờ trước'; };
async function load() {
  const d = await chrome.storage.local.get(['stat', 'last', 'settings', 'pausedUntil', 'lastTarget']);
  const st = d.stat?.day === new Date().toLocaleDateString('sv') ? d.stat : {};
  $('#sSent').textContent = st.sent || 0; $('#sPages').textContent = st.pages || 0; $('#sFrames').textContent = st.frames || 0;
  const s = { auto: true, everyMin: 20, ...d.settings };
  $('#auto').checked = s.auto; $('#every').value = String(s.everyMin);
  $('#pause').textContent = d.pausedUntil > Date.now() ? `Đang tạm dừng (gặp CAPTCHA) tới ${new Date(d.pausedUntil).toLocaleTimeString('vi')}` : '';
  $('#lastT').textContent = d.lastTarget ? 'Lần quét gần nhất: ' + decodeURIComponent(d.lastTarget.replace('https://www.tiktok.com', '')) : '';
  try {
    const r = await fetch('http://127.0.0.1:4527/api/status');
    const j = await r.json();
    $('#conn').innerHTML = `<small>Kết nối dashboard</small><span class="ok">● Đã kết nối</span> · nhận lần cuối ${j.lastIngest ? ago(j.lastIngest) : 'chưa có'}`;
  } catch { $('#conn').innerHTML = '<small>Kết nối dashboard</small><span class="loi">● Chưa chạy</span> — mở terminal trong thư mục tool, chạy <b>node serve.js</b>'; }
  if (d.last && !d.last.ok) $('#conn').innerHTML += `<div class="loi" style="font-size:11.5px">${d.last.error}</div>`;
}
const save = () => chrome.runtime.sendMessage({ type: 'settings', settings: { auto: $('#auto').checked, everyMin: +$('#every').value } });
$('#auto').onchange = save; $('#every').onchange = save;
$('#run').onclick = () => { chrome.runtime.sendMessage({ type: 'runNow' }); $('#run').textContent = 'Đang quét…'; };
$('#dash').onclick = () => chrome.tabs.create({ url: 'http://localhost:4527' });
$('#resume').onclick = async () => { await chrome.storage.local.set({ pausedUntil: 0 }); load(); };
load();
