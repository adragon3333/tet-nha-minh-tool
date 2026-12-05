import type { Payload, Script, WinVideoAnalysis } from './types';

/** Phân tích AI của 1 video thắng: tìm từ ngày đang xem lùi về trước. */
export function vtAI(data: Payload, days: string[], day: string | undefined, id: string): WinVideoAnalysis | undefined {
  for (const d of days.filter(d => !day || d <= day)) {
    const x = data.analyses[d]?.video_thang?.find(x => x.video_id === id);
    if (x) return x;
  }
}

/** Các bản xào lại của video (bien_the), hoặc kịch bản đơn cũ. */
export const variants = (ai?: WinVideoAnalysis): Script[] =>
  ai ? (ai.bien_the?.length ? ai.bien_the : ai.kich_ban ? [ai.kich_ban] : []) : [];
