// Kiểm tra kịch bản có giỏ hàng trong data/analysis/<ngày>.json theo luật đã chốt (skill /xao-content mục 3a–3c):
// nghiên cứu sản phẩm, Mở bài → Thân bài → Kết bài, nhịp ~4 tiếng/giây, lời chúc cuối, không câu quảng cáo cấm,
// "thiên biến vạn hoá" (không hai mở bài trùng nhau), mỗi sản phẩm đủ 6 dạng video D1–D6 (config.json → dang_kich_ban).
import { cfg } from './lib.js';

export interface Canh { giay?: string; phan?: string; loi?: string; hinh?: string; chu?: string; prompt?: string | string[]; ref?: boolean }
export interface KichBan { ten: string; dang_id?: string; san_pham_id?: string; canh?: Canh[]; giong_doc?: string; voice?: { giong?: string; tag?: string; ghi_chu?: string; kich_ban?: string }; [k: string]: unknown }
export interface SanPham { hang: number; ten: string; nghien_cuu?: Record<string, string>; kich_ban?: KichBan[]; [k: string]: unknown }
export interface Analysis { san_pham?: SanPham[]; video_thang?: { video_id: string; bien_the?: KichBan[]; [k: string]: unknown }[]; [k: string]: unknown }

const PHAN = ['Mở bài', 'Thân bài', 'Kết bài'];
const TIENG_MOI_GIAY = 4.5; // ~4 tiếng/giây, chừa chút dư
const CAM = ['mua ngay', 'giá sốc', 'số lượng có hạn', 'chất lượng cao', 'giá cực', 'siêu rẻ', 'rẻ vô địch', 'nhanh tay'];
const CHAO = /(^|[^\p{L}])(chào|ơi|hello|hi|alo)(?![\p{L}])/iu; // \b không nhận chữ có dấu (ơi)
const NGHIEN_CUU = ['la_gi', 'cho_ai', 'khoanh_khac_tet', 'diem_an_tien'];

const sach = (s?: string) => String(s || '').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').toLowerCase();
const tieng = (s?: string) => sach(s).replace(/[^\p{L}\p{N}\s]/gu, ' ').trim().split(/\s+/).filter(Boolean);
function giay(g?: string) {
  const m = String(g || '').match(/(\d+(?:[.,]\d+)?)\s*[–-]\s*(\d+(?:[.,]\d+)?)/);
  return m ? parseFloat(m[2].replace(',', '.')) - parseFloat(m[1].replace(',', '.')) : null;
}

export function kiemTra(a: Analysis) {
  const DANG = (cfg().dang_kich_ban?.ds || []).map(d => d.id);
  const loi: string[] = [], canhBao: string[] = [];
  const moBai = new Map<string, string>(); // 6 chữ đầu → tên kịch bản đầu tiên dùng nó

  const xet = (kb: KichBan, nhan: string) => {
    const ten = `${nhan} · "${kb.ten}"`;
    const canh = kb.canh || [];
    if (!canh.length) { loi.push(`${ten}: không có cảnh nào`); return; }
    const thieu = canh.filter(c => !PHAN.includes(c.phan || ''));
    if (thieu.length) loi.push(`${ten}: ${thieu.length} cảnh thiếu/sai "phan" (Mở bài / Thân bài / Kết bài)`);
    else {
      if (canh[0].phan !== 'Mở bài') loi.push(`${ten}: cảnh đầu phải là Mở bài`);
      if (canh[canh.length - 1].phan !== 'Kết bài') loi.push(`${ten}: cảnh cuối phải là Kết bài`);
      if (!canh.some(c => c.phan === 'Thân bài')) loi.push(`${ten}: thiếu Thân bài`);
    }
    for (const c of canh) {
      const t = tieng(c.loi).length, s = giay(c.giay);
      if ((c.phan === 'Mở bài' || c.phan === 'Kết bài') && !t) loi.push(`${ten}: ${c.phan} (${c.giay}) chưa có lời thoại`);
      if (s && t > s * TIENG_MOI_GIAY) loi.push(`${ten}: cảnh ${c.giay} lời ${t} tiếng / ${s}s — dài quá (tối đa ~${Math.floor(s * 4)})`);
      const cam = CAM.find(x => sach(c.loi).includes(x));
      if (cam) loi.push(`${ten}: cảnh ${c.giay} có câu quảng cáo cấm "${cam}"`);
    }
    const mo = canh.find(c => c.phan === 'Mở bài'), ket = canh.find(c => c.phan === 'Kết bài');
    if (mo?.loi) {
      if (!CHAO.test(sach(mo.loi))) canhBao.push(`${ten}: mở bài chưa có lời chào`);
      const khoa = tieng(mo.loi).slice(0, 6).join(' ');
      if (moBai.has(khoa)) loi.push(`${ten}: mở bài trùng với ${moBai.get(khoa)} — thiên biến vạn hoá, viết khác đi`);
      else moBai.set(khoa, `"${kb.ten}"`);
    }
    if (ket?.loi && !/chúc/i.test(ket.loi)) canhBao.push(`${ten}: kết bài chưa có lời chúc Tết`);
  };

  for (const p of a.san_pham || []) {
    const nc = p.nghien_cuu || {};
    const thieu = NGHIEN_CUU.filter(k => !String(nc[k] || '').trim());
    if (thieu.length) loi.push(`Sản phẩm #${p.hang} "${p.ten}": chưa nghiên cứu (thiếu nghien_cuu.${thieu.join(', ')})`);
    if (!String(nc.hinh_dang_en || '').trim()) canhBao.push(`Sản phẩm #${p.hang} "${p.ten}": thiếu nghien_cuu.hinh_dang_en — video AI sẽ vẽ sai sản phẩm`);
    const ids = (p.kich_ban || []).map(k => k.dang_id);
    const thieuDang = DANG.filter(id => !ids.includes(id)), trung = ids.filter((id, i) => id && ids.indexOf(id) !== i);
    if (thieuDang.length) loi.push(`Sản phẩm #${p.hang} "${p.ten}": thiếu dạng ${thieuDang.join(', ')} (cần đủ ${DANG.length} dạng, ghi dang_id)`);
    if (trung.length) loi.push(`Sản phẩm #${p.hang} "${p.ten}": trùng dạng ${[...new Set(trung)].join(', ')}`);
    (p.kich_ban || []).forEach((kb, i) => xet(kb, `SP #${p.hang} ${kb.dang_id || 'bản ' + (i + 1)}`));
  }
  for (const v of a.video_thang || [])
    (v.bien_the || []).forEach((kb, i) => { if (kb.san_pham_id) xet(kb, `Xào ${v.video_id} bản ${i + 1}`); });
  return { loi, canhBao };
}
