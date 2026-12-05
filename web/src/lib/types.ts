// Kiểu dữ liệu trả về từ GET /api/data (payload.js)

export type Tag = 'THẮNG' | 'THUA' | 'CHỜ 48H' | 'ĐANG NỔ';

export interface CartProduct { id: string; title: string; shortTitle?: string; price?: number }

export interface Video {
  id: string;
  url: string;
  author: string;
  authorName?: string;
  authorFollowers?: number;
  desc?: string;
  hashtags?: string[];
  createTime: number;
  duration: number;
  music?: string;
  isPhoto?: boolean;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  saves: number;
  products?: CartProduct[];
  sources?: string[];
  line?: string;
  transcript?: string;
  frames?: number;
  frameTimes?: number[];
  // tính ở máy chủ (lib.tagVideos)
  ageH: number;
  winBar: number;
  er: number;
  viewsPerHour: number;
  tag: Tag;
  growth: [number, number][];
}

export interface Product {
  id: string;
  title: string;
  views: number;
  videos: string[];
  creatorCount: number;
  wins: number;
  booming: number;
  score: number;
  line?: string;
}

export interface Line { id: string; ten: string; mau: string; khoi?: string }

export interface Scene { giay: string; hinh: string; loi: string; chu: string; phan?: string; prompt?: string | string[]; ref?: boolean }

export interface Script {
  ten: string;
  goc_nhin?: string;
  dang?: string;
  dang_id?: string;
  thoi_luong?: string;
  hook: string;
  canh?: Scene[];
  caption?: string;
  hashtag?: string[];
  cta?: string;
  prompt_ai?: string;
  giong_doc?: string;
  san_pham_id?: string;
  voice?: { giong: string; tag?: string; ghi_chu?: string; kich_ban?: string };
}

export interface WinVideoAnalysis {
  video_id: string;
  noi_dung_goc?: { hook: string; cau_truc?: string[]; canh_goc?: Scene[]; chu_tren_man_hinh?: string; vi_sao_thang: string };
  san_pham_goi_y?: { product_id: string; ten: string; ly_do: string }[];
  bien_the?: Script[];
  kich_ban?: Script;
}

export interface AnalysedProduct {
  hang: number; product_id: string; ten: string; tuyen: string; diem: number; ly_do: string; video_mau?: string[]; kich_ban: Script[];
  /** nghiên cứu sản phẩm: mô tả hình dáng thật + phong cách video mẫu đã win (tiếng Anh, ghép vào prompt Xưởng) */
  nghien_cuu?: { hinh_dang_en?: string; mau_win_en?: string };
}

export interface Analysis {
  date: string;
  tom_tat?: string;
  nhan_dinh?: string[];
  san_pham: AnalysedProduct[];
  video_thang?: WinVideoAnalysis[];
  video_keo_view?: { ten: string; tuyen: string; dua_tren?: string[]; kich_ban: Script }[];
  lich_dang?: { gio: string; loai: string; noi_dung: string }[];
}

export interface LamLai {
  video_id: string;
  product_id?: string;
  vi_sao: string;
  boi_canh: string;
  luu_y?: string[];
  shots: { giay: string; ten: string; ref?: boolean; loi?: string; prompt: string; ghi_chu?: string }[];
  voice: { giong: string; settings?: string; kich_ban: string };
  capcut?: string[];
}

/** Video kênh mình đã đăng (data/kenh-minh.json), chấm THẮNG/THUA cùng luật 48h */
export interface OwnVideo extends Omit<Video, 'tag'> {
  tag: Tag | 'CHƯA QUÉT';
  kb?: { product_id?: string; dang_id?: string; ten?: string; ngay_kb?: string };
}
export interface DangRow { id: string; ten: string; dang: number; thang: number; no: number; cho: number; thua: number; tile: number | null; viewTV: number }

export interface Payload {
  builtAt: number;
  kenh: { ten?: string; ngay_tet: string };
  lines: Line[];
  promptCfg: { phong_cach?: string; phong_cach_anh?: string; tranh?: string; cong_cu?: string; voice?: string };
  dangCfg: { ds?: { id: string; ten: string }[] };
  kenhMinh: { bang: DangRow[]; videos: OwnVideo[] };
  videos: Video[];
  products: Product[];
  analyses: Record<string, Analysis | null>;
  lamLai: Record<string, LamLai>;
  /** yêu cầu "tạo prompt giống video mẫu" (Claude xử lý theo lượt) */
  yeuCau: YeuCau[];
  /** kết quả: key = `${product_id}__${video_id}` */
  promptSp: Record<string, PromptSp>;
}

export interface YeuCau { id: string; product_id: string; video_id: string; ghi_chu?: string; at: number }
export interface PromptShot {
  giay: string; ten: string; mau?: number[];
  khung_dau: string; chuyen_dong: string; khung_cuoi?: string;
  ref: boolean; loi?: string; chu?: string; ghi_chu?: string;
}
export interface PromptSp {
  product_id: string; video_id: string; yeu_cau_id?: string; ngay: string;
  tom_tat: string; boi_canh: string; luu_y?: string[];
  san_pham: { ten: string; hinh_dang_en: string; anh?: string[] };
  shots: PromptShot[];
  voice: { giong: string; settings?: string; kich_ban: string };
  capcut?: string[];
}

export interface ExtStatus { lastIngest?: number; today?: number; captchaAt?: number }
