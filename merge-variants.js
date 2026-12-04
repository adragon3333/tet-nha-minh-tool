// Gộp các bản xào lại (data/bien-the/<ngày>.js|json) vào data/analysis/<ngày>.json → video_thang[].bien_the
// Dùng: node merge-variants.js [ngày]   (mặc định hôm nay). Kiểm tra id video / sản phẩm có trong kho.
const fs = require('fs');
const path = require('path');
const { DATA, readJSON, writeJSON, today } = require('./lib');

const day = process.argv[2] || today();
const base = path.join(DATA, 'bien-the', day);
const src = fs.existsSync(base + '.js') ? require(base + '.js') : readJSON(base + '.json', null);
if (!src) { console.log('Không thấy file bản xào lại cho ngày ' + day); process.exit(1); }
const aFile = path.join(DATA, 'analysis', day + '.json');
const a = readJSON(aFile, null);
if (!a) { console.log('Chưa có data/analysis/' + day + '.json'); process.exit(1); }
const vids = readJSON(path.join(DATA, 'videos.json'), {});
const prods = new Set(readJSON(path.join(DATA, 'products.json'), []).map(p => p.id));
let n = 0, warn = 0;
for (const [id, list] of Object.entries(src)) {
  if (!vids[id]) { console.log('! video không có trong kho:', id); warn++; continue; }
  for (const k of list) if (k.san_pham_id && !prods.has(k.san_pham_id)) { console.log('! sản phẩm lạ', k.san_pham_id, 'trong', k.ten); warn++; delete k.san_pham_id; }
  let vt = a.video_thang.find(x => x.video_id === id);
  if (!vt) { vt = { video_id: id, noi_dung_goc: {}, san_pham_goi_y: [] }; a.video_thang.push(vt); }
  vt.bien_the = list;
  n += list.length;
}
writeJSON(aFile, a);
console.log(`Đã gộp ${n} bản xào lại cho ${Object.keys(src).length} video vào ${path.relative(process.cwd(), aFile)}${warn ? ` (${warn} cảnh báo)` : ''}`);
