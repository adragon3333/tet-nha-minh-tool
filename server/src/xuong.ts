// Xưởng video: sản phẩm win → 6 kịch bản D1–D6 → mỗi kịch bản 2 shot × 10s → ghép thành 1 video 20s.
// Trạng thái: data/xuong.json. File video: dashboard/vid/<product_id>/<D>-s1.mp4, <D>-s2.mp4, <D>.mp4 (bản ghép).
import { execFile, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { DATA, HttpError, VID, readJSON, writeJSON } from './lib.js';

export const TRANG_THAI = ['cho', 'hang', 'gui', 'dang', 'tai', 'xong', 'loi'] as const;
export type ShotStatus = (typeof TRANG_THAI)[number];
export interface Shot { status: ShotStatus; task?: string; progress?: number; error?: string; prompt?: string; file?: string; at?: number }
export interface XgVideo { shots: [Shot, Shot]; final?: string; finalAt?: number; ghepLoi?: string }
export interface XgSp { product_id: string; day: string; addedAt: number; videos: Record<string, XgVideo> }
type Db = Record<string, XgSp>;

const FILE = path.join(DATA, 'xuong.json');
export const MAX_CLIP = 400e6;

export const load = () => readJSON<Db>(FILE, {});
const save = (db: Db) => writeJSON(FILE, db);
export const pidOk = (p: unknown): p is string => /^\d{10,25}$/.test(String(p || ''));
export const dangOk = (d: unknown): d is string => /^D[1-9]$/.test(String(d || ''));
export const shotOk = (s: unknown): s is 1 | 2 => s === 1 || s === 2;

function video(db: Db, pid: string, d: string): XgVideo {
  const sp = db[pid];
  if (!sp) throw new HttpError('Sản phẩm chưa có trong Xưởng', 404);
  if (!dangOk(d)) throw new HttpError('Sai dạng video');
  sp.videos ||= {};
  return (sp.videos[d] ||= { shots: [{ status: 'cho' }, { status: 'cho' }] });
}

export function them({ product_id, day }: { product_id?: string; day?: string }) {
  if (!pidOk(product_id)) throw new HttpError('Thiếu sản phẩm');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(day || ''))) throw new HttpError('Thiếu ngày phân tích');
  const db = load();
  db[product_id] ||= { product_id: String(product_id), day: day!, addedAt: Date.now(), videos: {} };
  db[product_id].day = day!;
  save(db);
  return db[product_id];
}

export function bo({ product_id }: { product_id?: string }) {
  const db = load();
  if (!product_id || !db[product_id]) throw new HttpError('Sản phẩm không có trong Xưởng', 404);
  delete db[product_id]; save(db);   // file video đã tạo vẫn giữ trong dashboard/vid
  return { product_id, removed: true };
}

export interface ShotBody { product_id?: string; dang_id?: string; shot?: number; patch?: Partial<Record<'status' | 'task' | 'error' | 'prompt', string>> & { progress?: number } }

// Cập nhật 1 shot (trạng thái, mã tác vụ, tiến độ, lỗi, prompt đã sửa)
export function shot({ product_id, dang_id, shot: s, patch = {} }: ShotBody) {
  if (!shotOk(s)) throw new HttpError('Sai số shot');
  const db = load();
  const sh = video(db, String(product_id), String(dang_id)).shots[s - 1];
  if (patch.status !== undefined) {
    if (!(TRANG_THAI as readonly string[]).includes(patch.status)) throw new HttpError('Sai trạng thái');
    sh.status = patch.status as ShotStatus;
  }
  if (patch.task !== undefined) { if (patch.task && !/^TASK_[0-9a-f]{32}$/i.test(patch.task)) throw new HttpError('Sai mã tác vụ'); sh.task = patch.task || undefined; }
  if (patch.progress !== undefined) sh.progress = Math.max(0, Math.min(100, Number(patch.progress) || 0));
  if (patch.error !== undefined) sh.error = String(patch.error || '').slice(0, 300) || undefined;
  if (patch.prompt !== undefined) sh.prompt = String(patch.prompt || '').slice(0, 6000) || undefined;
  if (patch.status === 'cho') { delete sh.task; delete sh.progress; delete sh.error; }
  sh.at = Date.now();
  save(db);
  return sh;
}

const magicOk = (b: Buffer) => b.length > 12 && (b.toString('latin1', 4, 8) === 'ftyp' || b.readUInt32BE(0) === 0x1a45dfa3);

/** Kiểm tra trước khi nhận file: sản phẩm có trong Xưởng, đúng dạng / shot */
export function clipCheck(pid: unknown, d: unknown, s: number) {
  if (!pidOk(pid) || !dangOk(d) || !shotOk(s)) throw new HttpError('Thiếu thông tin shot');
  video(load(), pid, d);
}

// Lưu file shot (bytes video). Shot 1 → lấy khung cuối làm khung đầu shot 2.
export function clipSave(pid: string, d: string, s: 1 | 2, buf: Buffer) {
  if (!magicOk(buf)) throw new HttpError('File không phải video mp4 / mov / webm', 415);
  const dir = path.join(VID, pid);
  fs.mkdirSync(dir, { recursive: true });
  const name = `${d}-s${s}.mp4`;
  fs.writeFileSync(path.join(dir, name), buf);
  if (s === 1) lastFrame(path.join(dir, name), path.join(dir, `${d}-s1-last.jpg`));
  const db = load();
  const v = video(db, pid, d);
  Object.assign(v.shots[s - 1], { status: 'xong', file: `vid/${pid}/${name}`, progress: 100, error: undefined, at: Date.now() });
  delete v.final;
  save(db);
}

// Lấy khung hình cuối của shot 1 làm khung đầu cho shot 2 (nối liền mạch khi công cụ nhận ảnh)
function lastFrame(src: string, out: string) {
  try { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-sseof', '-0.2', '-i', src, '-frames:v', '1', '-q:v', '2', '-update', '1', out], { timeout: 30000 }); }
  catch { try { fs.unlinkSync(out); } catch { /* chưa có file */ } }
}

function fpsOf(file: string) {
  try {
    const r = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=r_frame_rate', '-of', 'csv=p=0', file], { encoding: 'utf8', timeout: 15000 }).trim();
    const [a, b] = r.split('/').map(Number), v = b ? a / b : a;
    return v >= 15 && v <= 60 ? r : '30';
  } catch { return '30'; }
}

// Đủ 2 shot → ghép 20s bằng ffmpeg
export function ghep(pid: string, d: string): Promise<XgVideo> {
  const v = video(load(), pid, d);
  if (!v.shots.every(x => x.file)) return Promise.resolve(v);
  const dir = path.join(VID, pid);
  const out = path.join(dir, `${d}.mp4`);
  // Giữ đúng fps gốc của shot 1 (Muse ra 24fps): ép sang 30fps sẽ lặp khung → giật
  const fps = fpsOf(path.join(dir, `${d}-s1.mp4`));
  const fit = (i: number) => `[${i}:v]scale=720:1280:force_original_aspect_ratio=decrease,pad=720:1280:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=${fps},format=yuv420p[v${i}]`;
  const args = ['-y', '-loglevel', 'error', '-i', path.join(dir, `${d}-s1.mp4`), '-i', path.join(dir, `${d}-s2.mp4`),
    '-filter_complex', `${fit(0)};${fit(1)};[v0][v1]concat=n=2:v=1:a=0[v]`, '-map', '[v]', '-an',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-movflags', '+faststart', out];
  return new Promise(resolve => execFile('ffmpeg', args, { timeout: 180000 }, err => {
    const db2 = load();
    const v2 = video(db2, pid, d);
    if (err) v2.ghepLoi = /ENOENT/.test(err.message) ? 'Máy chưa có ffmpeg (Windows: winget install --id Gyan.FFmpeg -e)' : 'Ghép lỗi: ' + String(err.message).slice(0, 200);
    else { v2.final = `vid/${pid}/${d}.mp4`; v2.finalAt = Date.now(); delete v2.ghepLoi; }
    save(db2);
    resolve(v2);
  }));
}
