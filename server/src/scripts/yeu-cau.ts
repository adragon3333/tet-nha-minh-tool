// HÃ ng chá» "táº¡o prompt giá»‘ng video máº«u" â€” dÃ nh cho Claude xá»­ lÃ½ theo lÆ°á»£t.
// DÃ¹ng: npm run yeu-cau            liá»‡t kÃª yÃªu cáº§u Ä‘ang chá» + toÃ n bá»™ Ä‘áº§u vÃ o (Ä‘Æ°á»ng dáº«n áº£nh, khung hÃ¬nh, lá»i thoáº¡i) + kiá»ƒm tra file káº¿t quáº£
// CÃ¡ch viáº¿t káº¿t quáº£: skill /xao-content má»¥c 6.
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

// ---------- kiá»ƒm tra káº¿t quáº£ Ä‘Ã£ viáº¿t ----------
function kiemTra(k: PromptSp, file: string) {
  const loi: string[] = [];
  const khung = soKhung(k.video_id);
  if (!k.tom_tat || !k.boi_canh) loi.push('thiáº¿u tom_tat / boi_canh');
  if (!k.san_pham?.hinh_dang_en) loi.push('thiáº¿u san_pham.hinh_dang_en');
  if (!k.shots?.length) loi.push('khÃ´ng cÃ³ shot nÃ o');
  k.shots?.forEach((s, i) => {
    const t = `shot ${i + 1}`;
    if (!s.khung_dau?.trim() || !s.chuyen_dong?.trim()) loi.push(`${t}: thiáº¿u khung_dau / chuyen_dong`);
    if (/[ÄƒÃ¢Ä‘ÃªÃ´Æ¡Æ°áº¡áº£áº¥áº§áº©áº«áº­áº¯áº±áº³áºµáº·áº¹áº»áº½áº¿á»á»ƒá»…á»‡á»‰á»‹á»á»á»‘á»“á»•á»—á»™á»›á»á»Ÿá»¡á»£á»¥á»§á»©á»«á»­á»¯á»±á»³á»µá»·á»¹]/i.test((s.khung_dau || '') + (s.chuyen_dong || ''))) loi.push(`${t}: prompt pháº£i viáº¿t tiáº¿ng Anh`);
    for (const n of s.mau || []) if (n >= khung) loi.push(`${t}: khung máº«u #${n} khÃ´ng tá»“n táº¡i (video cÃ³ ${khung} khung)`);
  });
  for (const a of k.san_pham?.anh || []) if (!fs.existsSync(path.join(ROOT, 'dashboard', a))) loi.push(`áº£nh tham chiáº¿u khÃ´ng cÃ³: ${a}`);
  if (!k.voice?.kich_ban) loi.push('thiáº¿u voice.kich_ban');
  if (path.basename(file, '.json') !== kqKey(k.product_id, k.video_id)) loi.push(`tÃªn file pháº£i lÃ  ${kqKey(k.product_id, k.video_id)}.json`);
  return loi;
}

const kq = ketQua();
let tongLoi = 0;
for (const [key, k] of Object.entries(kq)) {
  const loi = kiemTra(k, path.join(KQ_DIR, key + '.json'));
  tongLoi += loi.length;
  console.log(`${loi.length ? 'âœ—' : 'âœ“'} data/prompt-sp/${key}.json Â· ${k.shots.length} shot${loi.length ? '\n    ' + loi.join('\n    ') : ''}`);
}

// ---------- yÃªu cáº§u Ä‘ang chá» ----------
const cho = dangCho(load(), kq);
console.log(`\n${cho.length} yÃªu cáº§u Ä‘ang chá»${cho.length ? ' â€” má»—i yÃªu cáº§u ghi 1 file káº¿t quáº£ (skill /xao-content má»¥c 6):' : '.'}`);
for (const y of cho) {
  const v = videos[y.video_id];
  const p = products.find(x => x.id === y.product_id);
  const sp = analyses.flatMap(a => a?.san_pham || []).find(s => s.product_id === y.product_id);
  const khung = soKhung(y.video_id);
  const times = v?.frameTimes || [];
  const anhKhac = (p?.videos || []).filter(id => id !== y.video_id && soKhung(id)).slice(0, 4);
  console.log(`
=== ${y.id} Â· ${new Date(y.at).toLocaleString('vi-VN')} ===
Sáº¢N PHáº¨M ${y.product_id}: ${sp?.ten || p?.title || '?'}
  áº£nh tháº­t: ${rel(path.join(IMG, 'p', y.product_id + '.jpg'))}${fs.existsSync(path.join(IMG, 'p', y.product_id + '.jpg')) ? '' : ' (CHÆ¯A CÃ“)'}
  nghiÃªn cá»©u: ${sp?.nghien_cuu ? JSON.stringify(sp.nghien_cuu) : '(chÆ°a cÃ³ â€” tá»± nghiÃªn cá»©u: tÃªn Ä‘áº§y Ä‘á»§, áº£nh, cÃ¡c video Ä‘ang bÃ¡n)'}
  video khÃ¡c Ä‘ang bÃ¡n cÃ³ khung hÃ¬nh (xem sáº£n pháº©m tháº­t tá»« nhiá»u gÃ³c): ${anhKhac.map(id => rel(path.join(IMG, 'f', id))).join(', ') || 'â€”'}
VIDEO MáºªU ${y.video_id}: ${v?.url || '?'} Â· ${v?.duration || '?'}s Â· ${v?.tag || ''} Â· ${v?.views ?? '?'} view
  caption: ${(v?.desc || '').slice(0, 300)}
  áº£nh bÃ¬a: ${rel(path.join(IMG, 'v', y.video_id + '.jpg'))}
  khung hÃ¬nh: ${khung ? `${khung} áº£nh á»Ÿ ${rel(path.join(IMG, 'f', y.video_id))}/<n>.jpg (giÃ¢y: ${times.join(', ')})` : 'CHÆ¯A CÃ“ â€” má»Ÿ video trong Chrome Ä‘á»ƒ extension chá»¥p; khÃ´ng cÃ³ thÃ¬ chá»‰ dá»±a áº£nh bÃ¬a + lá»i thoáº¡i vÃ  ghi rÃµ trong luu_y'}
  lá»i thoáº¡i:
${(v?.transcript || '(khÃ´ng cÃ³)').split('\n').map(l => '    ' + l).join('\n')}
GHI CHÃš ngÆ°á»i dÃ¹ng: ${y.ghi_chu || 'â€”'}
â†’ GHI Káº¾T QUáº¢: data/prompt-sp/${kqKey(y.product_id, y.video_id)}.json  (yeu_cau_id: "${y.id}")`);
}
if (tongLoi) { console.log(`\n${tongLoi} lá»—i trong file káº¿t quáº£ â€” sá»­a rá»“i cháº¡y láº¡i.`); process.exit(1); }
