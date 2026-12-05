// Xưởng video: sản phẩm win → 6 kịch bản D1–D6 → mỗi video 2 shot × 10s → máy chủ ghép 20s (ffmpeg).
// Trạng thái lưu ở máy chủ (data/xuong.json, GET/POST /api/xuong…). Tạo shot qua cầu nối DM AI Studio
// (xuong-muse.js, cổng 4528); API key chỉ giữ trong tab này (sessionStorage).
// Không có công cụ tạo video vẫn dùng được: copy prompt từng shot, tạo ở đâu cũng được rồi "Tải lên".
//
// Đây là "động cơ" chạy ngầm cho cả app (gắn ở App): hàng chờ gửi lần lượt + hỏi tiến độ mỗi 5s,
// nên chuyển sang trang khác shot vẫn tiếp tục chạy — giống dashboard cũ.
import { useSyncExternalStore } from 'react';
import { fullPrompt, shots } from './prompt';
import type { AnalysedProduct, Payload, Script } from './types';

export type ShotStatus = 'cho' | 'hang' | 'gui' | 'dang' | 'tai' | 'xong' | 'loi';
export interface XgShot { status: ShotStatus; file?: string; progress?: number; error?: string; task?: string; prompt?: string; at?: number }
export interface XgVideo { shots: [XgShot, XgShot]; final?: string; finalAt?: number; ghepLoi?: string }
export interface XgSp { product_id: string; day: string; addedAt: number; videos: Record<string, XgVideo> }
export type XG = Record<string, XgSp>;

export const XG_ST: Record<ShotStatus, [string, string]> = {
  cho: ['Chưa tạo', ''], hang: ['Chờ gửi', 'xanh'], gui: ['Đang gửi', 'xanh'], dang: ['Đang tạo', 'tim'], tai: ['Đang tải về', 'tim'], xong: ['Xong', 'tot'], loi: ['Lỗi', 'dich'],
};
const BR = 'http://127.0.0.1:4528/api/muse';
const CHAY: ShotStatus[] = ['gui', 'dang', 'tai'];
export const isRunning = (s: XgShot) => CHAY.includes(s.status);

// ---------- store (React đọc qua useXuong) ----------
type State = { xg: XG; cong: { acc: number } | null; key: string; anh: boolean; bom: boolean; loaded: boolean };
let S: State = { xg: {}, cong: null, key: sessionStorage.getItem('xgKey') || '', anh: localStorage.getItem('xgAnh') === '1', bom: false, loaded: false };
const subs = new Set<() => void>();
const set = (p: Partial<State>) => { S = { ...S, ...p }; subs.forEach(f => f()); };
export const useXuong = () => useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb); }, () => S);

let D: Payload | null = null;
let toastFn: (t: string) => void = () => {};
/** App gọi khi có dữ liệu mới / khởi động */
export function xgBind(data: Payload | undefined, toast: (t: string) => void) { if (data) D = data; toastFn = toast; }

// ---------- kịch bản + prompt ----------
const days = () => (D ? Object.keys(D.analyses).sort().reverse() : []);
export function xgSp(pid: string, day0?: string): AnalysedProduct | undefined {
  for (const d of [day0, ...days()]) { const p = d ? D?.analyses[d]?.san_pham?.find(x => x.product_id === pid) : undefined; if (p) return p; }
}
export const dangDs = () => D?.dangCfg.ds || [];
export const xgKbs = (sp?: AnalysedProduct): Script[] => dangDs().map(d => (sp?.kich_ban || []).find(k => k.dang_id === d.id)).filter((k): k is Script => !!k);
export const xgVid = (pid: string, d: string): XgVideo => S.xg[pid]?.videos?.[d] || { shots: [{ status: 'cho' }, { status: 'cho' }] };

/** Câu dặn AI cách dùng ảnh: khung nối tiếp làm khung đầu; ảnh shop chỉ để chép đúng hình dáng, không chép bố cục / logo / chữ */
function anhCau(noi: boolean) {
  return (noi ? 'IMAGE 1 is the last frame of the previous clip: start this clip exactly from that frame (same scene, same hands, same envelopes, same light) and continue smoothly.\n' : '') +
    `IMAGE ${noi ? 2 : 1} is the seller's catalog photo of the real product: copy the product's exact shape, colors and printed designs from it. Do NOT copy that photo's layout, background, logo, badge or headline text.\n\n`;
}

/** Prompt 1 shot 10s: phong cách của kịch bản + diễn biến các cảnh trong 10s đó (giờ tính lại từ 0) + style/avoid chung. Prompt đã sửa tay thì dùng bản đó. */
export function xgPrompt(pid: string, kb: Script, s: 1 | 2): string {
  const saved = S.xg[pid]?.videos?.[kb.dang_id || '']?.shots?.[s - 1]?.prompt;
  if (saved) return saved;
  const khoang = (c: { giay: string }) => String(c.giay || '').replace(/,/g, '.').split(/[–-]/).map(parseFloat);
  const canh = (kb.canh || []).filter(c => { const [x, y] = khoang(c); return ((x + (isNaN(y) ? x : y)) / 2 < 10) === (s === 1); });
  const lo = s === 1 ? 0 : 10, g = (v: number) => Math.round(Math.max(0, Math.min(10, v - lo)) * 10) / 10;
  const textOnly = (t?: string) => String(t || '').replace(/\s+(?:from|in|shown in) (?:the )?(?:attached |reference )+(?:photo|image)\b/gi, '');
  const beat = (c: (typeof canh)[number], i: number) => { const [x, y] = khoang(c); return `${i ? g(x) : 0}–${i === canh.length - 1 ? 10 : g(y)}s: ${textOnly(shots(c)[0] || c.hinh)}`; };
  const sp = xgSp(pid, S.xg[pid]?.day), hd = sp?.nghien_cuu?.hinh_dang_en, mw = sp?.nghien_cuu?.mau_win_en;
  return fullPrompt(D?.promptCfg || {},
    `${hd ? `PRODUCT — must look exactly like this in every frame: ${hd}\n\n` : ''}${mw ? `MATCH THIS PROVEN LOOK (top priority over the details below): ${mw}\n\n` : ''}` +
    `Generate and deliver one 10-second vertical 9:16 video clip from this text description, in one continuous take${s === 2 ? ' that continues the previous clip: same room, same table, same lighting, same hands, nails and sleeves' : ''}.\n` +
    `Look: ${textOnly(kb.prompt_ai)}\nAction timeline:\n${canh.map(beat).join('\n')}\nNo on-screen text, no subtitles, nobody talks to camera (voice-over is added later).`, false);
}
export const xgVoice = (kb: Script) => kb.voice?.kich_ban || (kb.canh || []).map(c => c.loi).filter(Boolean).join('\n');

// ---------- API máy chủ dashboard ----------
async function xgApi<T = XG>(p: string, body?: unknown): Promise<T> {
  const r = await fetch('/api/xuong' + p, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Máy chủ dashboard báo lỗi');
  return j as T;
}
const patch = (pid: string, d: string, s: number, p: Partial<XgShot>) => xgApi('/shot', { product_id: pid, dang_id: d, shot: s, patch: p });

export async function xgLoad() {
  try { set({ xg: await xgApi(''), loaded: true }); } catch (e) { toastFn((e as Error).message); set({ loaded: true }); }
}

// ---------- cầu nối DM AI Studio ----------
class BrErr extends Error { constructor(msg: string, public status: number) { super(msg); } }
async function brApi(p: string, opt: { body?: unknown; blob?: boolean; key?: string } = {}) {
  const key = opt.key ?? S.key;
  let r: Response;
  try {
    r = await fetch(BR + p, { method: opt.body ? 'POST' : 'GET', cache: 'no-store',
      headers: { ...(key ? { Authorization: 'Bearer ' + key } : {}), ...(opt.body ? { 'Content-Type': 'application/json' } : {}) },
      body: opt.body ? JSON.stringify(opt.body) : undefined });
  } catch { throw new BrErr('Chưa mở DM AI Studio (cầu nối cổng 4528 không trả lời)', 0); }
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new BrErr(j.error || 'DM AI Studio báo lỗi', r.status); }
  return opt.blob ? r.blob() : r.json();
}
const quenKey = () => { sessionStorage.removeItem('xgKey'); set({ key: '' }); };

export async function xgCheck() {
  try { const h = await brApi('/health') as { accounts_count?: number }; set({ cong: { acc: h.accounts_count || 0 } }); } catch { set({ cong: null }); }
}
/** Kiểm tra key rồi mới lưu. Sai thì ném lỗi, giữ key cũ. */
export async function xgKetNoi(k: string) {
  await brApi('/connect', { key: k });
  sessionStorage.setItem('xgKey', k);
  set({ key: k });
  await xgCheck();
}
export const xgNgat = () => quenKey();
export function xgDoiAnh() {
  const anh = !S.anh; localStorage.setItem('xgAnh', anh ? '1' : '0'); set({ anh });
  toastFn(anh ? 'Bật: gửi kèm ảnh sản phẩm thật' : 'Tắt: chỉ gửi prompt chữ');
}

// ---------- thao tác ----------
export async function xgThem(pid: string, day?: string) { await xgApi('/them', { product_id: pid, day }); await xgLoad(); }
export async function xgBo(pid: string) { await xgApi('/bo', { product_id: pid }); await xgLoad(); }

/** Start: mọi shot chưa có file của sản phẩm (hoặc chỉ 1 dạng) → hàng chờ → gửi lần lượt. Trả false nếu chưa có key. */
export async function xgStart(pid: string, chiDang?: string): Promise<boolean> {
  if (!S.key) return false;
  const todo: [string, number][] = [];
  for (const kb of xgKbs(xgSp(pid, S.xg[pid]?.day)).filter(k => !chiDang || k.dang_id === chiDang)) for (const s of [1, 2]) {
    const sh = xgVid(pid, kb.dang_id!).shots[s - 1];
    if (!sh.file && ['cho', 'loi'].includes(sh.status)) todo.push([kb.dang_id!, s]);
  }
  if (!todo.length) { toastFn('Không còn shot nào cần tạo'); return true; }
  try { for (const [d, s] of todo) await patch(pid, d, s, { status: 'hang', error: '' }); } catch (e) { toastFn((e as Error).message); return true; }
  await xgLoad();
  toastFn(`Đã xếp ${todo.length} shot vào hàng chờ`);
  void pump();
  return true;
}
export async function xgDung(pid: string) {
  for (const [d, x] of Object.entries(S.xg[pid]?.videos || {})) for (const s of [1, 2]) if (x.shots[s - 1].status === 'hang') await patch(pid, d, s, { status: 'cho' }).catch(() => {});
  await xgLoad();
  toastFn('Đã dừng gửi thêm. Shot đã gửi sang DM AI Studio vẫn chạy tiếp.');
}
export async function xgLaiShot(pid: string, d: string, s: number): Promise<boolean> {
  if (!S.key) return false;
  await patch(pid, d, s, { status: 'hang', error: '' }).catch(e => toastFn(e.message));
  await xgLoad(); void pump();
  return true;
}
export async function xgTaoLai(pid: string, d: string, s: number) {
  await patch(pid, d, s, { status: 'cho' }).catch(e => toastFn(e.message));
  return xgLaiShot(pid, d, s);
}
export async function xgLuuPrompt(pid: string, d: string, p1: string, p2: string) {
  await patch(pid, d, 1, { prompt: p1 }); await patch(pid, d, 2, { prompt: p2 }); await xgLoad();
}
/** Tải file shot lên máy chủ; đủ 2 shot thì máy chủ tự ghép 20s */
export async function xgUp(pid: string, d: string, s: number, file: Blob, im = false) {
  const r = await fetch(`/api/xuong/clip?pid=${encodeURIComponent(pid)}&d=${encodeURIComponent(d)}&s=${s}`, { method: 'POST', body: file });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Không lưu được file');
  if (!im) { await xgLoad(); toastFn(j.final ? 'Đã ghép xong video 20s' : 'Đã nhận shot ' + s); }
  return j;
}

// ---------- hàng chờ: gửi lần lượt từng shot sang DM AI Studio ----------
const allShots = () => Object.entries(S.xg).flatMap(([pid, sp]) => Object.entries(sp.videos || {}).flatMap(([d, v]) => v.shots.map((sh, i) => ({ pid, d, s: i + 1, sh }))));
async function pump() {
  if (S.bom || !S.key) return;
  set({ bom: true });
  try {
    for (;;) {
      // bật ảnh: shot 2 chờ shot 1 xong để lấy khung cuối nối tiếp
      const next = allShots().find(x => x.sh.status === 'hang' && !(S.anh && x.s === 2 && !S.xg[x.pid].videos[x.d].shots[0].file));
      if (!next) break;
      const { pid, d, s } = next;
      const kb = xgKbs(xgSp(pid, S.xg[pid].day)).find(k => k.dang_id === d);
      if (!kb) { await patch(pid, d, s, { status: 'loi', error: 'Không thấy kịch bản của dạng này' }); await xgLoad(); continue; }
      await patch(pid, d, s, { status: 'gui' }); await xgLoad();
      try {
        const noi = S.anh && s === 2;
        const r = await brApi('/videos', { body: { prompt: (S.anh ? anhCau(noi) : '') + xgPrompt(pid, kb, s as 1 | 2), aspect_ratio: '9:16', duration: 10, native_audio: false,
          ...(S.anh ? { product_id: pid } : {}), ...(noi ? { tiep_noi: { product_id: pid, dang_id: d } } : {}) } }) as { id?: string };
        if (!/^TASK_[0-9a-f]{32}$/i.test(r.id || '')) throw new Error('DM AI Studio chưa trả mã tác vụ');
        await patch(pid, d, s, { status: 'dang', task: r.id, progress: 0, error: '' });
      } catch (e) {
        const st = e instanceof BrErr ? e.status : -1;
        if (st === 401) quenKey();
        const giu = st === 401 || st === 0 || st === 409;   // chưa kết nối / chưa mở app / chưa đăng nhập: để lại hàng chờ
        await patch(pid, d, s, giu ? { status: 'hang', error: (e as Error).message } : { status: 'loi', error: (e as Error).message });
        await xgLoad();
        toastFn((e as Error).message);
        if (giu) break;
      }
      await xgLoad();
    }
  } finally { set({ bom: false }); }
}

// ---------- hỏi tiến độ shot đang tạo; xong thì tải file về máy chủ ----------
let hoi = false;
async function poll() {
  if (hoi || !S.key) return;
  const dang = allShots().filter(x => x.sh.task && ['dang', 'tai'].includes(x.sh.status));
  if (!dang.length) return;
  hoi = true;
  let doi = false;
  try {
    for (const { pid, d, s, sh } of dang) {
      let r: { status: string; downloadable?: boolean; progress?: number; error?: string };
      try { r = await brApi('/videos/' + sh.task) as typeof r; }
      catch (e) {
        const st = e instanceof BrErr ? e.status : -1;
        if (st === 401) quenKey();
        if (st === 404) { await patch(pid, d, s, { status: 'loi', error: 'DM AI Studio không còn tác vụ này' }); doi = true; }
        continue;
      }
      if (r.status === 'completed' && r.downloadable) {
        await patch(pid, d, s, { status: 'tai' });
        try {
          const blob = await brApi('/videos/' + sh.task + '/download', { blob: true }) as Blob;
          await xgUp(pid, d, s, blob, true);
          if (s === 1 && S.anh) setTimeout(() => void pump(), 500);
        } catch (e) { await patch(pid, d, s, { status: 'loi', error: 'Tải video về lỗi: ' + (e as Error).message }); }
        doi = true;
      } else if (r.status === 'completed') {
        await patch(pid, d, s, { status: 'loi', error: 'DM AI Studio báo xong nhưng chưa thấy file — lấy file trong app rồi bấm Tải lên' }); doi = true;
      } else if (/failed|interrupted|cancelled/i.test(r.status)) {
        await patch(pid, d, s, { status: 'loi', error: r.error || 'Tác vụ lỗi trong DM AI Studio' }); doi = true;
      } else if (r.progress !== sh.progress) { await patch(pid, d, s, { progress: r.progress }); doi = true; }
    }
  } finally { hoi = false; if (doi) await xgLoad(); }
}

let started = false;
/** Khởi động 1 lần cho cả app: tải trạng thái, kiểm tra cầu nối, chạy tiếp hàng chờ còn dở */
export function xgStartEngine() {
  if (started) return;
  started = true;
  setInterval(() => void poll(), 5000);
  setInterval(() => void xgCheck(), 20000);
  void xgCheck();
  void xgLoad().then(() => { if (S.key) { void pump(); void poll(); } });
}
