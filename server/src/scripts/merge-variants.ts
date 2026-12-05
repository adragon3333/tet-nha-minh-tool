// Gộp các bản xào lại (data/bien-the/<ngày>.js|json) vào data/analysis/<ngày>.json → video_thang[].bien_the
// Dùng: npm run merge [-- ngày]   (mặc định hôm nay). Kiểm tra id video / sản phẩm có trong kho.
// File data/bien-the/*.js và data/prompt/*.js là module CommonJS (module.exports = {...}) do Claude viết mỗi sáng.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { kiemTra, type Analysis, type KichBan } from '../kich-ban.js';
import { DATA, readJSON, today, writeJSON } from '../lib.js';

const require = createRequire(import.meta.url);
type Prompt = string | string[] | { p: string | string[]; ref?: boolean };
interface PromptVariant { prompts: Prompt[]; giong: string; tag?: string; ghi_chu?: string }

const day = process.argv[2] || today();
const base = path.join(DATA, 'bien-the', day);
const src = fs.existsSync(base + '.js') ? require(base + '.js') as Record<string, KichBan[]> : readJSON<Record<string, KichBan[]> | null>(base + '.json', null);
if (!src) { console.log('Không thấy file bản xào lại cho ngày ' + day); process.exit(1); }
const aFile = path.join(DATA, 'analysis', day + '.json');
const a = readJSON<Analysis | null>(aFile, null);
if (!a) { console.log('Chưa có data/analysis/' + day + '.json'); process.exit(1); }
a.video_thang ||= [];
const vids = readJSON<Record<string, unknown>>(path.join(DATA, 'videos.json'), {});
const prods = new Set(readJSON<{ id: string }[]>(path.join(DATA, 'products.json'), []).map(p => p.id));
// Prompt video từng cảnh + voice: data/prompt/<ngày>*.js
const pDir = path.join(DATA, 'prompt');
const prompts: Record<string, PromptVariant[]> = {};
if (fs.existsSync(pDir)) for (const f of fs.readdirSync(pDir).filter(f => f.startsWith(day) && /\.js(on)?$/.test(f)))
  Object.assign(prompts, f.endsWith('.js') ? require(path.join(pDir, f)) : readJSON(path.join(pDir, f), {}));
let n = 0, warn = 0, np = 0;
for (const [id, list] of Object.entries(src)) {
  if (!vids[id]) { console.log('! video không có trong kho:', id); warn++; continue; }
  (prompts[id] || []).forEach((pv, j) => {
    const k = list[j];
    if (!k) { console.log(`! ${id}: prompt bản ${j + 1} không có kịch bản tương ứng`); warn++; return; }
    const canh = k.canh || [];
    if (pv.prompts.length !== canh.length) { console.log(`! ${id} bản ${j + 1}: ${pv.prompts.length} prompt / ${canh.length} cảnh`); warn++; }
    canh.forEach((c, i) => {
      const p = pv.prompts[i];
      if (!p) return;
      const o = typeof p === 'string' || Array.isArray(p) ? { p } : p;
      c.prompt = o.p; c.ref = !!('ref' in o && o.ref); np++;
    });
    const voiced = canh.filter(c => c.loi && !/^\(.*\)$/.test(c.loi.trim()));
    k.voice = {
      giong: pv.giong, tag: pv.tag, ghi_chu: pv.ghi_chu,
      kich_ban: voiced.length && !/^Không voice/.test(pv.giong)
        // (ghi chú người nói) → [ghi chú] để ElevenLabs v3 hiểu là chỉ dẫn, không đọc thành tiếng
        ? voiced.map(c => `${pv.tag ? pv.tag + ' ' : ''}${c.loi!.trim().replace(/\(([^)]*)\)/g, '[$1]')}`).join('\n…\n') : '',
    };
    delete k.giong_doc;
  });
  for (const k of list) if (k.san_pham_id && !prods.has(k.san_pham_id)) { console.log('! sản phẩm lạ', k.san_pham_id, 'trong', k.ten); warn++; delete k.san_pham_id; }
  let vt = a.video_thang.find(x => x.video_id === id);
  if (!vt) { vt = { video_id: id, noi_dung_goc: {}, san_pham_goi_y: [] }; a.video_thang.push(vt); }
  vt.bien_the = list;
  n += list.length;
}
writeJSON(aFile, a);
console.log(`Prompt cảnh: ${np}`);
console.log(`Đã gộp ${n} bản xào lại cho ${Object.keys(src).length} video vào ${path.relative(process.cwd(), aFile)}${warn ? ` (${warn} cảnh báo)` : ''}`);
// Luật kịch bản (nghiên cứu sản phẩm, Mở–Thân–Kết, thiên biến vạn hoá) — chi tiết: npm run kiem-tra -- <ngày>
const kt = kiemTra(a);
console.log(`Kiểm tra kịch bản: ${kt.loi.length} lỗi, ${kt.canhBao.length} cảnh báo${kt.loi.length ? ` → chạy: npm run kiem-tra -- ${day}` : ''}`);
