// Dựng dashboard tĩnh: dashboard/index.html (nhúng sẵn dữ liệu, mở thẳng bằng trình duyệt cũng được).
const fs = require('fs');
const path = require('path');
const { ROOT, DATA, cfg, readJSON, tagVideos } = require('./lib');

const config = cfg();
const theoDoi = require('./theo-doi');
const own = theoDoi.load();   // video kênh mình: để riêng, không trộn vào video thị trường
const videos = tagVideos(Object.values(readJSON(path.join(DATA, 'videos.json'), {})).filter(v => !own[v.id]), config)
  .map(({ snapshots, ...v }) => ({ ...v, growth: (snapshots || []).map(s => [s.at, s.views]) }));
const products = readJSON(path.join(DATA, 'products.json'), []);
const aDir = path.join(DATA, 'analysis');
const analyses = {};
if (fs.existsSync(aDir)) for (const f of fs.readdirSync(aDir).filter(f => f.endsWith('.json')).sort())
  analyses[f.replace('.json', '')] = readJSON(path.join(aDir, f), null);

// Bản "làm lại y trang" video mẫu: data/lam-lai/<video_id>.json
const lDir = path.join(DATA, 'lam-lai');
const lamLai = {};
if (fs.existsSync(lDir)) for (const f of fs.readdirSync(lDir).filter(f => f.endsWith('.json'))) {
  const x = readJSON(path.join(lDir, f), null);
  if (x?.video_id && Array.isArray(x.shots)) lamLai[x.video_id] = x;
}
const payload = { builtAt: Date.now(), kenh: config.kenh, lines: config.tuyen_noi_dung, rule: config.luat_thang_thua, promptCfg: config.prompt_video || {}, dangCfg: config.dang_kich_ban || {}, kenhMinh: theoDoi.summary(config), videos, products, analyses, lamLai };
const html = fs.readFileSync(path.join(ROOT, 'dashboard', 'template.html'), 'utf8')
  .replace('/*__DATA__*/null', JSON.stringify(payload).replace(/</g, '\\u003c'));
fs.writeFileSync(path.join(ROOT, 'dashboard', 'index.html'), html, 'utf8');
console.log(`Dashboard: ${videos.length} video, ${products.length} sản phẩm, ${Object.keys(analyses).length} ngày phân tích → dashboard/index.html`);
