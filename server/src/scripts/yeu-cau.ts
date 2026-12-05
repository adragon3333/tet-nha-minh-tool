// Hàng chờ "tạo prompt giống video mẫu" — dành cho Claude xử lý theo lượt.
// Dùng: npm run yeu-cau            liệt kê yêu cầu đang chờ + toàn bộ đầu vào (đường dẫn ảnh, khung hình, lời thoại) + kiểm tra file kết quả
// Cách viết kết quả: skill /xao-content mục 6.
import fs from 'node:fs';
import path from 'node:path';
import { DATA, IMG, ROOT, readJSON, type VideoRec } from '../lib.js';
import { KQ_DIR, dangCho, ketQua, kqKey, load, type PromptSp } from '../yeu-cau.js';

const videos = readJSON<Record<string, VideoRec>>(path.join(DATA, 'videos.json'), {});
const products = readJSON<{ id: string; title: string; videos: string[] }[]>(path.join(DATA, 'products.json'), []);
const aDir = path.join(DATA, 'analysis');
const analyses = fs.existsSync(aDir) ? fs.readdirSync(aDir).filter(f => f.endsWith('.json')).sort().reverse()
  .map(f => readJSON<{ san_pham?: { product_id: string; ten: string; nghien_cuu?: Record<string, string> }[] } | null>(path.join(aDir, f), null)) : [];
const rel = (p: string) => path.relative(ROOT, p).replace(/\\/g, '/');
const soKhung = (vid: string) => { const d = path.join(IMG, 'f', vid); return fs.existsSync(d) ? fs.readdirSync(d).filter(f => f.endsWith('.jpg')).length : 0; };

// ---------- kiểm tra kết quả đã viết ----------
function kiemTra(k: PromptSp, file: string) {
  const loi: string[] = [];
  const khung = soKhung(k.video_id);
  if (!k.tom_tat || !k.boi_canh) loi.push('thiếu tom_tat / boi_canh');
  if (!k.san_pham?.hinh_dang_en) loi.push('thiếu san_pham.hinh_dang_en');
  if (!k.shots?.length) loi.push('không có shot nào');
  k.shots?.forEach((s, i) => {
    const t = `shot ${i + 1}`;
    if (!s.khung_dau?.trim() || !s.chuyen_dong?.trim()) loi.push(`${t}: thiếu khung_dau / chuyen_dong`);
    if (/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test((s.khung_dau || '') + (s.chuyen_dong || ''))) loi.push(`${t}: prompt phải viết tiếng Anh`);
    for (const n of s.mau || []) if (n >= khung) loi.push(`${t}: khung mẫu #${n} không tồn tại (video có ${khung} khung)`);
  });
  for (const a of k.san_pham?.anh || []) if (!fs.existsSync(path.join(ROOT, 'dashboard', a))) loi.push(`ảnh tham chiếu không có: ${a}`);
  if (!k.voice?.kich_ban) loi.push('thiếu voice.kich_ban');
  if (path.basename(file, '.json') !== kqKey(k.product_id, k.video_id)) loi.push(`tên file phải là ${kqKey(k.product_id, k.video_id)}.json`);
  return loi;
}

const kq = ketQua();
let tongLoi = 0;
for (const [key, k] of Object.entries(kq)) {
  const loi = kiemTra(k, path.join(KQ_DIR, key + '.json'));
  tongLoi += loi.length;
  console.log(`${loi.length ? '✗' : '✓'} data/prompt-sp/${key}.json · ${k.shots.length} shot${loi.length ? '\n    ' + loi.join('\n    ') : ''}`);
}

// ---------- yêu cầu đang chờ ----------
const cho = dangCho(load(), kq);
console.log(`\n${cho.length} yêu cầu đang chờ${cho.length ? ' — mỗi yêu cầu ghi 1 file kết quả (skill /xao-content mục 6):' : '.'}`);
for (const y of cho) {
  const v = videos[y.video_id];
  const p = products.find(x => x.id === y.product_id);
  const sp = analyses.flatMap(a => a?.san_pham || []).find(s => s.product_id === y.product_id);
  const khung = soKhung(y.video_id);
  const times = v?.frameTimes || [];
  const anhKhac = (p?.videos || []).filter(id => id !== y.video_id && soKhung(id)).slice(0, 4);
  console.log(`
=== ${y.id} · ${new Date(y.at).toLocaleString('vi-VN')} ===
SẢN PHẨM ${y.product_id}: ${sp?.ten || p?.title || '?'}
  ảnh thật: ${rel(path.join(IMG, 'p', y.product_id + '.jpg'))}${fs.existsSync(path.join(IMG, 'p', y.product_id + '.jpg')) ? '' : ' (CHƯA CÓ)'}
  nghiên cứu: ${sp?.nghien_cuu ? JSON.stringify(sp.nghien_cuu) : '(chưa có — tự nghiên cứu: tên đầy đủ, ảnh, các video đang bán)'}
  video khác đang bán có khung hình (xem sản phẩm thật từ nhiều góc): ${anhKhac.map(id => rel(path.join(IMG, 'f', id))).join(', ') || '—'}
VIDEO MẪU ${y.video_id}: ${v?.url || '?'} · ${v?.duration || '?'}s · ${v?.tag || ''} · ${v?.views ?? '?'} view
  caption: ${(v?.desc || '').slice(0, 300)}
  ảnh bìa: ${rel(path.join(IMG, 'v', y.video_id + '.jpg'))}
  khung hình: ${khung ? `${khung} ảnh ở ${rel(path.join(IMG, 'f', y.video_id))}/<n>.jpg (giây: ${times.join(', ')})` : 'CHƯA CÓ — mở video trong Chrome để extension chụp; không có thì chỉ dựa ảnh bìa + lời thoại và ghi rõ trong luu_y'}
  lời thoại:
${(v?.transcript || '(không có)').split('\n').map(l => '    ' + l).join('\n')}
GHI CHÚ người dùng: ${y.ghi_chu || '—'}
→ GHI KẾT QUẢ: data/prompt-sp/${kqKey(y.product_id, y.video_id)}.json  (yeu_cau_id: "${y.id}")`);
}
if (tongLoi) { console.log(`\n${tongLoi} lỗi trong file kết quả — sửa rồi chạy lại.`); process.exit(1); }
