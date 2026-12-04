// Prompt video AI theo từng cảnh + voice ElevenLabs — ngày 04/12, phần B (5 video sau). Cách ghi xem 2026-12-04-a.js.
const R = p => ({ p, ref: true });
const V = (giong, tag, prompts, ghi_chu = '') => ({ giong, tag, prompts, ghi_chu });
const NO_VO = 'Không voice — chỉ nhạc / âm thanh';

module.exports = {
  // ===== 6) 7713197297542188308 · hạt dưa rang củi (101K) — mẫu gốc: tay cầm túi zip đỏ "Hạt Dưa Rang Củi" trước kệ trắng viền vàng, vòng tay hạt gỗ, đồng hồ thể thao
  '7713197297542188308': [
    V('Nữ 30, giọng Nam/Bắc chân thành, kiểu chia sẻ', '[sincere]', [
      R('Medium close-up: an open grey suitcase on a bed, half packed with clothes; a hand wearing a wooden bead bracelet places the red zip-lock bag of roasted watermelon seeds from the reference photo on top. Soft daylight from a window.'),
      R(['Close-up: the hand holds the red seed bag from the reference photo up in front of a white shelf with gold trim, tilting it so the zip seal and the clear window of black seeds catch the light.', 'Extreme close-up: fingers press along the zip-lock seal of the bag, closing it firmly. Daylight.']),
      R(['Macro close-up: two fingertips squeeze a single roasted black watermelon seed over a white saucer until the shell splits open and the pale kernel shows; shell halves drop onto the saucer. Daylight.', 'Close-up: a small white saucer piled with seed shells next to the open bag. Daylight.']),
      R('Top-down: the seed bag is placed into a cardboard shipping box alongside a packet of tea and a small bánh chưng wrapped in leaves; hands fold the flaps closed. Daylight.')
    ]),
    V('3 giọng: Mẹ 50 + bố 55 + con gái 20 — giọng Bắc vui, có tiếng cười', '[playful] [laughing]', [
      'Medium shot from the side: three family members sit around a low wooden table with a plate of red watermelon seeds; a phone timer lies in the middle (screen blurred). Warm Tết living room.',
      'Close-up, fast rhythm: three pairs of hands quickly pick and crack seeds over separate small plates, shells piling up. Warm light, slight handheld energy.',
      'Close-up top-down: one hand pushes three plates of shells side by side, the middle plate clearly has the biggest pile. Warm light.',
      R('Close-up: the red seed bag from the reference photo set upright on the table beside the plates, slow push-in. Warm light.')
    ], 'Số hạt / đồng hồ đếm: chữ CapCut.'),
    V('Nữ 30, giọng Bắc gọn gàng, hướng dẫn', '[friendly]', [
      R('Top-down: an empty dark walnut-grain wooden Tết candy tray with six compartments from the reference photo on a red tablecloth. Daylight.'),
      R('Top-down: hands pour red watermelon seeds into the center compartment, then pumpkin seeds, candied ginger and coconut strips into the others, one by one. Natural motion, daylight.'),
      R('Close-up: hands close the lid of the tray, then rotate it 90 degrees to show the wood grain. Daylight, shallow depth of field.'),
      R('Medium shot: the filled tray on a living room coffee table next to a teapot and peach blossom branch. Warm light, slow orbit.')
    ]),
    V('Nữ 32, giọng Bắc chắc chắn, kiểu cảnh báo nhẹ', '[serious] [helpful]', [
      'Top-down on a white table: two small saucers of watermelon seeds side by side — the left one bright unnaturally red, the right one dark black with a subtle red edge. Daylight.',
      'Close-up: a hand rubs a few bright red seeds on a wet white tissue; the tissue clearly turns pink-red. Daylight, macro detail.',
      R('Close-up: the hand rubs seeds from the red bag in the reference photo on another wet tissue; the tissue stays almost clean. Daylight.'),
      R('Close-up: the two tissues held side by side toward camera, then the red seed bag placed next to the clean one. Daylight.')
    ]),
    V(NO_VO, '', [
      'Top-down timelapse on a dark wooden table: hands arrange red watermelon seeds one by one into the shape of the number 64. Soft warm light, steady locked camera.',
      'Top-down: hands add a small arrangement of seeds forming a heart shape beside the number. Warm light.',
      R('Close-up: a hand scoops some seeds back into the open red bag from the reference photo and takes one to eat. Warm light.')
    ], 'Số và chữ "Tết" xếp bằng hạt: AI dễ méo — nên chụp thật hoặc chèn chữ CapCut lên clip hạt.'),
    V('Nữ 30, giọng Nam/Bắc tiết kiệm, vui', '[cheerful]', [
      'Close-up: a single Vietnamese 100,000 dong note lies on a wooden tray. Daylight.',
      R('Top-down: hands set a plate of watermelon seeds from the reference photo bag, a clay teapot with two small cups, and a plate of simple Tết cakes on the tray. Daylight.'),
      'Medium shot: the finished guest tray on a coffee table, a guest\'s hand (seen from the side) reaches for a teacup. Warm light.',
      R('Close-up: the red seed bag from the reference photo placed beside the tray. Warm light.')
    ])
  ],

  // ===== 7) 7708101442539621640 · thẻ cào lì xì (354K) — mẫu gốc: thẻ đỏ "lucky draw" ô bạc, bàn trắng, hoa mẫu đơn hồng, túi quà hồng, tay viết bút bi xanh
  '7708101442539621640': [
    V('Giọng nhóm: 1 nữ dẫn (giọng Bắc vui) + tiếng cả nhà đếm', '[excited]', [
      R('Medium shot: four family members\' hands each hold a red lucky scratch card from the reference photo over a white table decorated with pink peonies and a pink gift bag. Warm daylight.'),
      R(['Close-up: a coin scratches the silver panel of a red lucky card, silver flakes falling, revealing a hidden area (no readable text). Macro, daylight.', 'Close-up: another hand scratches a second card quickly with a fingernail. Daylight.']),
      'Medium shot from behind: family members jump up and hug, shoulders shaking with laughter, a teen girl raises her card high. Warm living room light.',
      R('Top-down: a stack of unscratched red lucky cards from the reference photo beside the pink peony. Slow push-in.')
    ], 'Số tiền trúng: chèn chữ CapCut. Tiếng đếm 5-4-3-2-1: thu thật hoặc ElevenLabs nhiều giọng.'),
    V('2 giọng: Chị 22 tuổi (giọng Bắc tinh nghịch) + Em trai 15 tuổi', '[teasing] [funny]', [
      R('Over-the-shoulder from behind an older sister: she hands a red lucky scratch card from the reference photo to her teenage brother across a white table. Daylight.'),
      R('Close-up: the brother\'s hand scratches eagerly with a coin, silver flakes flying. Daylight.'),
      'Medium shot from the side: the teenage brother leans back, slumps his shoulders dramatically and puts a hand on his forehead, mouth closed. Daylight, comedic timing.',
      R('Medium shot: the sister slides a second card over; the brother scratches it, then turns and hugs her from the side. Warm light.')
    ], 'Mặt nghiêng/sau lưng; không khẩu hình.'),
    V('Nữ 25, giọng Bắc vui, kiểu thử nghiệm', '[curious] [amused]', [
      'Top-down on a white table: a white candle, a bowl of dish soap, silver acrylic paint and blank paper cards laid out. Daylight.',
      'Close-up: hands rub candle wax on a paper card and brush silver paint over it, the paint streaks unevenly and smudges onto fingers. Daylight.',
      R('Close-up: a coin scratches a red lucky card from the reference photo; the silver layer comes off cleanly in one smooth stroke. Daylight.'),
      R('Top-down: the messy homemade card next to a neat stack of the red lucky cards. Daylight.')
    ]),
    V('Nữ 32, giọng Nam chủ shop, hào sảng', '[enthusiastic]', [
      'Medium shot: five young employees of a small clothing shop stand in a line among clothing racks, smiling, seen slightly from the side. Bright shop lighting.',
      R(['Close-up: an employee scratches a red lucky card from the reference photo and holds it up.', 'Close-up: another employee scratches a card and covers her mouth in surprise, face partially turned away.']),
      'Medium shot: the team claps and cheers together in the shop, red Tết decorations on the racks. Realistic phone footage.',
      R('Close-up: a fan of red lucky cards from the reference photo held in a hand. Bright light.')
    ]),
    V('Nữ 26, giọng Bắc nhỏ nhẹ, cảm động', '[tender] [emotional]', [
      R('Close-up: a hand writes a short line with a blue ballpoint pen in the window of a red lucky card from the reference photo (handwriting tiny and illegible) on a white table with pink peonies, exactly like the reference video\'s setup.'),
      R('Close-up: the hand sticks a silver scratch-off sticker over the written window and smooths it down with a thumb. Daylight.'),
      R('Close-up: an older woman\'s hands (50s, a gold ring) slowly scratch the card with a coin; her hand pauses and trembles slightly. Warm light.'),
      'Medium shot from behind: the mother pulls her daughter into a hug at the kitchen table. Warm, soft light.'
    ], 'Lời nhắn hiện ra: chèn chữ viết tay CapCut.'),
    V('Nữ 25, giọng Bắc nhanh, hồi hộp', '[suspenseful] [excited]', [
      R('Top-down: ten red lucky scratch cards from the reference photo laid in two neat rows on a white table. Daylight.'),
      R('Top-down fast rhythm: a hand scratches the cards one after another with a coin, silver flakes piling up. Daylight.'),
      R('Close-up: the hand fans out all ten scratched cards and taps them on the table. Daylight.'),
      R('Product close-up: a fresh stack of red lucky cards next to a pink peony. Slow push-in.')
    ], 'Tổng tiền cộng dồn: chữ CapCut.')
  ],

  // ===== 8) 7698762890886630664 · tranh lịch tráng gương (319K) — mẫu gốc: tranh khung gỗ chạm "Chúc Mừng Năm Mới", Thần Tài + dê kéo xe vàng, lốc lịch đỏ "Lộc", bếp chung cư sáng
  '7698762890886630664': [
    V('Nữ 35, giọng Bắc, xưng "các bác", chậm rãi', '[warm] [chatty]', [
      'Medium shot: an old paper wall calendar from last year hangs crookedly on a white apartment wall with a few pages left. Daylight.',
      R(['Close-up: hands take down the old calendar.', 'Medium shot: a woman (seen from behind) lifts the large framed mirrored Tết calendar painting from the reference photo — carved wood-look frame, golden God of Wealth and goat cart — and hangs it on the wall.']),
      R('Close-up: camera glides slowly across the golden relief of the calendar painting from the reference photo; reflections of ceiling lights move across the glossy surface. Indoor light.'),
      R('Wide shot of a bright apartment living room with the calendar painting on the wall above a wooden cabinet, slow push-in. Warm daylight.')
    ]),
    V('Nữ 40, giọng Bắc, kiểu chia sẻ phong thủy nhẹ nhàng', '[calm] [knowledgeable]', [
      R('Close-up: hands hold the framed calendar painting from the reference photo against a living room wall. Daylight.'),
      'Handheld walk through a Vietnamese apartment: the camera pans across the living room wall at eye level, then past the bathroom door. Daylight, natural movement.',
      R('Medium shot: the calendar painting from the reference photo is hung at eye level in the living room, hands straightening it. Daylight.'),
      R('Close-up: the hanging calendar painting, camera slowly pulls back. Daylight.')
    ], 'Dấu ✅ / ❌ vị trí: chữ CapCut.'),
    V('Nữ 30, giọng Bắc, tinh tế, kiểu tư vấn', '[polished]', [
      R('Close-up: a large gift box wrapped in red paper with a gold ribbon on an office desk. Daylight.'),
      R('Close-up: hands untie the ribbon and lift the lid to reveal the framed calendar painting from the reference photo nested in foam. Daylight.'),
      R('Close-up: hands close the box and tie the gold ribbon into a bow, then place it into a matching paper bag. Daylight.'),
      R('Product shot: the open box showing the calendar painting, slow orbit. Office daylight.')
    ]),
    V('Nữ 28, giọng Bắc rõ ràng, kiểu bản tin', '[informative]', [
      'Extreme close-up of a red tear-off calendar block on a wall, a finger flips a page. Daylight. Numbers kept soft-focused.',
      'Close-up: a hand circles a spot on a printed calendar sheet with a red marker. Daylight, shallow depth of field.',
      'Close-up: the red marker circles two more spots on another page. Daylight.',
      R('Medium shot: the full calendar painting from the reference photo on a wall, slow push-in. Warm light.')
    ], 'Ngày tháng cụ thể (06/02/2027, 30/4, 2/9): chèn chữ CapCut — AI không vẽ số chính xác.'),
    V('2 giọng: Ông 72 tuổi (giọng Bắc trầm) + cháu 18', '[warm] [nostalgic]', [
      'Medium shot: an elderly Vietnamese man in a grey cardigan stands on a small wooden stool reaching toward a wall; a teenage grandson steadies the stool. Seen from the side. Warm daylight.',
      R('Close-up: the grandson hands the framed calendar painting from the reference photo up to the grandfather\'s hands. Warm light.'),
      R('Medium shot from behind: the grandfather steps back and looks at the hung calendar painting, hands clasped behind his back; the grandson puts an arm around him. Warm light.'),
      R('Close-up of the calendar painting\'s golden goat cart detail. Slow push-in.')
    ]),
    V(NO_VO, '', [
      R('Close-up: a sealed cardboard box with a printed Tết illustration on a wooden table; hands cut the tape with a box cutter. Daylight.'),
      R('Top-down: hands lift the framed calendar painting from the reference photo out of foam, then a small bag of wall hooks and a gift bag. Daylight.'),
      R('Close-up: camera moves slowly across the glossy surface of the calendar painting, ceiling lights reflecting. Indoor light.'),
      R('Medium shot: the painting hung on a wall. Steady.')
    ], 'Unbox: tiếng thật + nhạc nhẹ.')
  ],

  // ===== 9) 7714004081505013012 · bản tin đếm ngược (267K) — mẫu gốc: flycam Bưu điện Bến Thành trang trí Tết, khung đỏ đô dưới, pháo hoa vàng, chữ to "Thông báo..."
  '7714004081505013012': [
    V('Nữ 28, giọng Bắc chuẩn kiểu phát thanh viên', '[announcer] [warm]', [
      'Drone shot slowly descending over a yellow French-colonial building in Saigon decorated for Tết with red lanterns, a red gate with dragons and pink blossom trees, crowds below. Bright morning light, real drone footage look.',
      'Drone shot slowly orbiting a Tết flower street with pink peach blossoms and yellow mai, red banners, people walking. Midday light.',
      'Static shot: a red-and-gold Tết backdrop with paper fans and golden firework sparkles gently moving, empty center space for text. Subtle motion.'
    ], 'Khung chữ ngày dương / âm / số ngày còn lại: làm template CapCut, mỗi ngày chỉ đổi số.'),
    V('Nữ 28, giọng Bắc, gọn, kiểu nhắc việc', '[helpful]', [
      'Close-up: a red tear-off calendar on a wall, a finger flips one page; numbers soft-focused. Morning light.',
      R('Top-down: a notebook with a checklist (illegible handwriting) next to a stack of mini red envelopes from the reference photo; a pen ticks one line. Daylight.'),
      'Static red-and-gold Tết backdrop with subtle sparkle motion and empty space for text.'
    ]),
    V('Bà 75 tuổi (giọng Bắc chậm, run nhẹ, ấm)', '[elderly] [tender]', [
      'Medium shot: an elderly Vietnamese grandmother in a brown áo bà ba sits on a wooden bench on the porch of an old tile-roofed house, gazing down the lane; peach blossom branch beside her. Soft afternoon light. She does not speak.',
      'Close-up: the grandmother\'s wrinkled hands rest on her knees holding a folded red envelope; a gentle breeze moves the peach blossoms. Warm light.',
      'Wide shot: the old house porch at dusk with a lit red lantern, slow push-in. Warm.'
    ], 'Bà không nhép môi — voice như lời gọi vọng.'),
    V('Nữ 25, giọng Bắc dịu, chúc nhẹ nhàng', '[gentle]', [
      'Static red-and-gold Tết backdrop with a slowly opening pink peach blossom branch on one side. Soft motion.',
      'Close-up: a calligraphy brush writes a stroke in black ink on red paper (characters abstract, not readable). Warm light.',
      'Slow motion petals falling past soft bokeh lights. Warm tones.'
    ]),
    V('Nam 27, giọng Bắc dân văn phòng, hài nhẹ', '[deadpan] [funny]', [
      'Close-up: an office desk calendar with days crossed out in red, a hand crosses another one. Fluorescent light.',
      'Medium shot from behind: an office worker leans back in a chair and stares at a laptop screen (blurred), shoulders slumped. Office light.',
      'Static red-and-gold Tết backdrop with a big empty center. Subtle sparkle.'
    ]),
    V('Nữ 30, giọng Bắc ấm', '[warm]', [
      'Slow 360-degree orbit around a Vietnamese five-fruit tray (bananas, pomelo, dragon fruit, kumquats, custard apple) on a wooden altar with incense. Warm light.',
      'Close-up glides across each fruit on the tray. Warm light, shallow depth of field.',
      'Wide shot of a tidy ancestral altar with the fruit tray and two red candles. Warm.'
    ])
  ],

  // ===== 10) 7699841638054497557 · decor Tết 2027 (170K) — mẫu gốc: tường trắng, quạt giấy đỏ xếp vòng, chữ "Tết 2027" nỉ đỏ (số 2 hình dê), đèn lồng đỏ, cô gái tóc mái áo đen
  '7699841638054497557': [
    V('Nữ 23, giọng Bắc trẻ, dễ thương', '[playful] [curious]', [
      'Medium shot: a young Vietnamese woman with bangs and a black bow in her hair, black dress, sits on a beige sofa in front of a plain white wall, holding a flat pack of red felt decorations, tilting her head curiously, mouth closed. Soft daylight.',
      R('Close-up: hands hold up the red felt "2" shaped like a goat head from the decor set in the reference photo against the white wall. Daylight.'),
      R(['Close-up: hands open a pre-folded red paper fan into a full circle and press it onto the white wall.', 'Wide timelapse: the white wall gradually fills with a ring of red paper fans, red lanterns and plum blossom felt pieces.']),
      R('Wide shot: the finished wall — a ring of red paper fans with red felt "Tết 2027" in the center, the woman sits below and opens her palms in a ta-da gesture. Daylight.')
    ]),
    V('Nữ 21, giọng Nam sinh viên, vui', '[cheerful]', [
      'Wide shot: a small, plain Vietnamese rented room corner with a single bed, a desk and a bare wall. Daylight.',
      R('Timelapse: hands stick red paper fans and hang a pair of 3D felt hanging scrolls from the reference photo on the bare wall. Daylight.'),
      'Evening: a string of warm fairy lights switches on; a young woman sits on the bed and takes a selfie, seen from behind. Cozy.',
      R('Close-up of the hanging scroll felt texture. Warm light.')
    ]),
    V('Nữ 28, giọng Bắc, kiến thức nhẹ nhàng', '[informative]', [
      'Close-up: a red felt number "2" with a stylized goat head and curled horns stuck on a plain white wall, camera slowly pushes in. Soft daylight, visible felt fibers.',
      'A real baby goat stands calmly in green grass in soft morning light, gentle breeze. Realistic nature footage.',
      R('Medium shot: hands hang a red goat-shaped Tết lantern from the reference photo near a window. Daylight.'),
      R('Close-up: the goat lantern glowing softly at dusk. Warm.')
    ]),
    V('Nữ 30, giọng Nam chủ quán, tự tin', '[confident]', [
      'Wide shot: the glass storefront of a small Vietnamese café with wooden tables, no Tết decorations yet. Daylight.',
      R('Timelapse: staff hang red paper fans and the felt "Tết 2027" set from the reference photo on the café wall. Daylight.'),
      'Medium shot: two young customers take photos of each other in front of the decorated wall, seen from the side, laughing. Warm café light.',
      R('Close-up: the decorated wall detail, slow pan. Warm light.')
    ]),
    V('Nữ 26, giọng Bắc, kiểu sai – đúng', '[light-hearted]', [
      'Wide shot: a living room wall cluttered with many mismatched Tết decorations in random colors and sizes. Daylight.',
      'Close-up: a pile of decorations in clashing pink, purple, gold and green. Daylight.',
      'Close-up: a red paper fan hung crookedly on a wall, a hand tilts it to show the imbalance. Daylight.',
      'Wide shot: a plain white wall with only a few small scattered stickers, no focal point. Daylight.',
      R('Wide shot: the same wall redone with a coordinated red-and-gold ring of paper fans and the "Tết 2027" felt set from the reference photo. Slow push-in. Daylight.')
    ]),
    V('Nữ 30, giọng Bắc ấm, gia đình', '[warm] [happy]', [
      'Top-down: a living room floor covered with red paper fans, felt cutouts and lanterns spilled from a box. Daylight.',
      R(['Medium shot: a father on a step stool hangs a red lantern while a mother sticks paper fans on the wall.', 'Close-up: a child\'s hands arrange felt plum blossoms on the wall from the decor set in the reference photo.']),
      'Medium shot from behind: the family of three stands in front of the finished red decorated wall, the mother holds a phone up for a selfie. Warm.',
      R('Close-up of the decorated wall, slow orbit. Warm light.')
    ])
  ]
};
