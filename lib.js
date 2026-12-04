// Hàm dùng chung: đọc/ghi dữ liệu, phân loại tuyến nội dung, gắn tag THẮNG/THUA.
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const DATA = path.join(ROOT, 'data');
const cfg = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'config.json'), 'utf8'));

function readJSON(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}
function writeJSON(file, obj) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(obj, null, 2), 'utf8');
}
function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function norm(s) {
  return (s || '').toLowerCase().normalize('NFC');
}

// Tuyến nội dung: khớp từ khoá trên tên sản phẩm + caption.
function classifyLine(text, config) {
  const t = norm(text);
  let best = null, bestHits = 0;
  for (const line of config.tuyen_noi_dung) {
    const hits = line.tu_khoa.filter(k => t.includes(norm(k))).length;
    if (hits > bestHits) { best = line.id; bestHits = hits; }
  }
  return best || 'cam-xuc';
}

function median(arr) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

// Tag góc thẻ: THẮNG / THUA / CHỜ 48H / ĐANG NỔ
function tagVideos(videos, config) {
  const rule = config.luat_thang_thua;
  const byAuthor = {};
  for (const v of videos) (byAuthor[v.author] ||= []).push(v.views);
  const now = Date.now() / 1000;
  for (const v of videos) {
    const ageH = (now - v.createTime) / 3600;
    v.ageH = Math.round(ageH);
    // Kênh có >= 3 video trong kho: so với trung vị view của kênh. Ít hơn: so với số follower (video vượt tệp follower = lan ra ngoài).
    const own = byAuthor[v.author];
    const med = own.length >= 3 ? median(own) : 0;
    v.authorMedian = med;
    const rel = med ? rule.boi_so_trung_vi_kenh * med : (v.authorFollowers || 0);
    const bar = Math.max(rule.view_thang_toi_thieu, rel);
    v.winBar = Math.round(bar);
    v.er = v.views ? +(((v.likes + v.comments + v.shares + v.saves) / v.views) * 100).toFixed(2) : 0;
    // tốc độ: view/giờ giữa 2 lần quét gần nhất
    const snaps = v.snapshots || [];
    if (snaps.length >= 2) {
      const a = snaps[snaps.length - 2], b = snaps[snaps.length - 1];
      const h = Math.max((b.at - a.at) / 3600000, 0.5);
      v.viewsPerHour = Math.round((b.views - a.views) / h);
    } else {
      v.viewsPerHour = Math.round(v.views / Math.max(ageH, 1));
    }
    if (ageH < rule.gio_cho) {
      v.tag = v.views >= bar ? 'ĐANG NỔ' : 'CHỜ 48H';
    } else {
      v.tag = v.views >= bar ? 'THẮNG' : 'THUA';
    }
  }
  return videos;
}

module.exports = { ROOT, DATA, cfg, readJSON, writeJSON, today, classifyLine, tagVideos, median, norm };
