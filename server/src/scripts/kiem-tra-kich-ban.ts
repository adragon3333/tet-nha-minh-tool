// Kiểm tra kịch bản theo luật đã chốt (chi tiết luật: ../kich-ban.ts).
// Dùng: npm run kiem-tra [-- ngày]   (mặc định hôm nay). Thoát mã 1 nếu còn lỗi.
import path from 'node:path';
import { kiemTra, type Analysis } from '../kich-ban.js';
import { DATA, readJSON, today } from '../lib.js';

const day = process.argv[2] || today();
const a = readJSON<Analysis | null>(path.join(DATA, 'analysis', day + '.json'), null);
if (!a) { console.log('Chưa có data/analysis/' + day + '.json'); process.exit(1); }
const { loi, canhBao } = kiemTra(a);
loi.forEach(x => console.log('✗ ' + x));
canhBao.forEach(x => console.log('! ' + x));
console.log(`\nKiểm tra kịch bản ${day}: ${loi.length} lỗi, ${canhBao.length} cảnh báo`);
process.exit(loi.length ? 1 : 0);
