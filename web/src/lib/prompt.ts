// Ghép chữ để copy: prompt video AI (kèm Style/Avoid từ config.json → prompt_video), kịch bản, nội dung gốc.
import type { Payload, Scene, Script, Video, WinVideoAnalysis } from './types';

type PC = Payload['promptCfg'];

export const tagsTxt = (kb: Script) => (kb.hashtag || []).map(h => '#' + String(h).replace(/^#/, '')).join(' ');
export const hasPrompts = (kb: Script) => (kb.canh || []).some(c => c.prompt);
export const shots = (c: Scene): string[] => (Array.isArray(c.prompt) ? c.prompt : c.prompt ? [c.prompt] : []);

export function fullPrompt(pc: PC, p: string, ref?: boolean) {
  return (ref ? "Image-to-video: use the attached real product photo as the first frame and reference; keep the product's exact shape, colors, pattern and printing unchanged throughout the shot.\n\n" : '') +
    p + (pc.phong_cach ? `\n\nStyle: ${pc.phong_cach}` : '') + (pc.tranh ? `\nAvoid: ${pc.tranh}` : '');
}

// ---- prompt "giống video mẫu": bước 1 tạo ẢNH khung đầu, bước 2 cho ảnh đó chuyển động ----
export const anhPrompt = (pc: PC, s: { khung_dau: string; ref: boolean }) =>
  (s.ref ? 'Use the attached real product photo as the exact reference for the product.\n\n' : '') +
  s.khung_dau + (pc.phong_cach_anh ? `\n\nStyle: ${pc.phong_cach_anh}` : '') + (pc.tranh ? `\nAvoid: ${pc.tranh}` : '');
export const dongPrompt = (pc: PC, s: { chuyen_dong: string; khung_cuoi?: string }) =>
  'Image-to-video: the attached image is the first frame. Keep everything in it unchanged — the product\'s exact shape, colors and printing, the hands, background and light. Animate only this:\n' +
  s.chuyen_dong + (s.khung_cuoi ? `\nEnd frame: ${s.khung_cuoi}` : '') +
  (pc.phong_cach ? `\n\nStyle: ${pc.phong_cach}` : '') + (pc.tranh ? `\nAvoid: ${pc.tranh}` : '');

export const shotLabel = (i: number, j: number, n: number) => `${i + 1}${n > 1 ? String.fromCharCode(65 + j) : ''}`;

export function allPrompts(pc: PC, kb: Script) {
  return (kb.canh || []).map((c, i) => shots(c).map((p, j, a) =>
    `=== CẢNH ${shotLabel(i, j, a.length)} (${c.giay})${c.ref ? ' · dùng ảnh sản phẩm thật' : ''} ===\n${fullPrompt(pc, p, c.ref)}`).join('\n\n')).join('\n\n');
}

export function kbText(pc: PC, kb: Script) {
  return `${kb.ten}\n${kb.dang || ''} · ${kb.thoi_luong || ''}\nHOOK: ${kb.hook}\n\n` +
    (kb.canh || []).map(c => `[${c.giay}] HÌNH: ${c.hinh}\n  LỜI: ${c.loi}\n  CHỮ: ${c.chu}`).join('\n') +
    `\n\nCAPTION: ${kb.caption || ''}\n${tagsTxt(kb)}\nCTA: ${kb.cta || ''}` +
    (kb.voice ? `\n\nVOICE (ElevenLabs) — ${kb.voice.giong}\n${kb.voice.kich_ban || ''}` : `\nGIỌNG: ${kb.giong_doc || ''}`) +
    (hasPrompts(kb) ? `\n\nPROMPT VIDEO TỪNG CẢNH:\n${allPrompts(pc, kb)}` : `\nPROMPT AI: ${kb.prompt_ai || ''}`);
}

export const allVariantsText = (pc: PC, list: Script[]) => list.map((k, j) => `===== BẢN ${j + 1} =====\n${kbText(pc, k)}`).join('\n\n');

export function origText(v: Video, ai?: WinVideoAnalysis) {
  const ng = ai?.noi_dung_goc;
  return `CAPTION: ${v.desc || ''}\n\n` +
    (ng?.canh_goc ? 'PHÂN CẢNH:\n' + ng.canh_goc.map(c => `[${c.giay}] ${c.hinh} | LỜI: ${c.loi} | CHỮ: ${c.chu}`).join('\n') + '\n\n' : '') +
    (v.transcript ? 'LỜI THOẠI:\n' + v.transcript : '');
}
