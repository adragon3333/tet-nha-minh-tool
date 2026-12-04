// Prompt video AI theo từng cảnh + thiết lập voice ElevenLabs cho bản xào lại ngày 04/12 (phần A: 5 video đầu).
// Thứ tự: [video_id] → [bản 1..6] → V(giọng, tag cảm xúc, [prompt cảnh 1..n], ghi chú)
// R('...') = cảnh có SẢN PHẨM: tạo bằng image-to-video, tải ảnh sản phẩm thật làm khung đầu / ảnh tham chiếu để hàng giống thật.
// Mảng ['A','B'] trong một cảnh = cảnh dài hơn 8s, tạo 2 clip rồi nối.
// Phong cách chung + điều cần tránh nằm ở config.json → prompt_video (dashboard tự ghép khi copy).
const R = p => ({ p, ref: true });
const V = (giong, tag, prompts, ghi_chu = '') => ({ giong, tag, prompts, ghi_chu });
const NO_VO = 'Không voice — chỉ nhạc trend Tết (thêm trong CapCut)';

module.exports = {
  // ===== 1) 7707293725658975506 · so mẫu bao lì xì mini (13.2M) — mẫu gốc: phòng tối, thảm xám lông xù, cành berry đỏ, đèn bàn vàng ấm bên phải, tay sơn móng nude bóng
  '7707293725658975506': [
    V(NO_VO, '', [
      R('Close-up at chest height: two hands with glossy nude manicured nails hold two mini square lì xì envelopes from the reference photo (one pink, one mint) side by side toward the lens, filling most of the frame. Dark cozy room behind, warm table-lamp glow on the right edge, a sprig of red berries blurred at top left. The envelopes tilt slightly, catching the light, tiny natural hand tremor.'),
      R('Top-down over a soft grey shag rug in a dim room: one hand takes mini envelopes one at a time from a small stack and lays them in a neat row, five envelopes, one clean motion each, slight paper flex on each pick-up. Warm lamp light from the right throws soft shadows across the rug fibers.'),
      R('Overhead shot on the same grey rug: two hands slowly sweep a thick stack of mini envelopes in six pastel and red colors into a wide fan shape, then lift away out of frame. Camera pushes in gently about 10 percent. Warm, low-key evening light.'),
      R('Medium shot on a low wooden tea table: the fanned mini envelopes rest on a dark wooden Tết candy tray next to a small kumquat pot and a steaming cup of tea; a hand enters from the bottom left and taps the lower-left corner of the frame twice, as if pointing to a shopping basket. Warm evening light, cozy Vietnamese living room softly blurred.')
    ], 'Bản không lời: nhạc trend + chữ trên màn hình làm trong CapCut. Cảnh 1 nên chia đôi màn hình giống mẫu gốc.'),
    V('Nữ 25–30, giọng Bắc ấm, kể chậm như đang tâm sự', '[warm] [soft]', [
      R('Top-down on a light wooden table: a small framed photo of an elderly Vietnamese grandmother stands at the top; a hand gently places one mini red lì xì envelope from the reference photo right in front of the frame and smooths it flat with two fingers. Soft window daylight from the left, a sprig of peach blossom at the edge.'),
      R('Same top-down table, wider: the hand places more mini envelopes, each next to a small object that represents a family member — a child\'s pencil case, a set of motorbike keys, a pair of reading glasses. Each placement is slow and deliberate. Morning daylight, gentle shadows.'),
      R('Slow overhead push-in over the whole table: every family object now has its own colorful mini envelope beside it; the remaining envelopes lie fanned in the center. Still, calm composition, natural daylight, warm Tết mood.'),
      R('Close-up: a hand holds the remaining stack of mini envelopes toward the camera and slowly lowers it, revealing the decorated table behind; then the index finger points down to the lower-left corner. Shallow depth of field, soft daylight.')
    ]),
    V('Nữ 25–30, giọng Nam/Bắc tự nhiên, nhanh, vui', '[playful]', [
      R('Close-up against a plain warm-beige wall: left hand holds a large traditional long red envelope, right hand holds a mini square envelope from the reference photo; both are raised side by side to the lens, then the right hand moves slightly forward to emphasize the size difference. Soft daylight.'),
      'Close-up on a wooden table: a pair of hands folds a Vietnamese polymer banknote in half and then in half again in two quick creases, then slides it into a small square red envelope until it disappears inside. Natural daylight from a window, realistic paper texture, fingers move naturally and slowly.',
      'Medium close-up of a person\'s chest in a cream knit sweater (face out of frame): a hand slips five small square red envelopes into the shirt pocket one after another; the pocket barely bulges. Soft indoor daylight.',
      R('Top-down on a woven rattan placemat: hands spread a stack of mini envelopes from the reference photo into a neat fan, then pull away. Warm daylight, crisp paper edges, no motion blur.')
    ]),
    V(NO_VO, '', [
      R('Macro close-up: fingers peel the clear plastic shrink-wrap off a thick pack of mini lì xì envelopes from the reference photo; the plastic crinkles and stretches realistically before tearing. Dark background, single warm key light from the right, shallow depth of field.'),
      R('Top-down on a black linen cloth: hands take the envelopes out color by color and line them up in six short stacks, side by side. Slow, satisfying, precise movements. Warm side light, visible paper texture.'),
      R('Extreme macro: a fingertip slowly slides across the embossed gold foil pattern on a red mini envelope; light glints as the finger moves. Very shallow depth of field, dark background.'),
      R('Overhead: hands arrange mini envelopes into the shape of the number 2027 on the black cloth, then withdraw. Camera stays locked, warm light, slight vignette.')
    ], 'ASMR: thu tiếng xé màng co, tiếng giấy thật bằng điện thoại (hoặc SFX CapCut). Không nhạc nền.'),
    V('Bé gái 5–6 tuổi (giọng trẻ em ElevenLabs) + mẹ 30 tuổi giọng Bắc ấm', '[cheerful] [childlike]', [
      R('Close-up from above a low table: small hands of a five-year-old Vietnamese girl reach into a fan of colorful mini envelopes from the reference photo and pick one out, holding it up proudly. Her face is out of frame, only small hands and a red sweater sleeve. Warm morning light.'),
      R('Medium close-up from the side: the little girl, seen from behind her shoulder with pigtails, holds a mini envelope next to her own small hand to compare sizes, wiggling it playfully. Cozy living room, soft daylight, Tết decorations blurred.'),
      R('Close-up: an adult\'s hand slides a folded banknote into a mini envelope and passes it to the child\'s small hands, who press the flap down carefully. Wooden table, warm light, natural slow movements.'),
      'Medium shot from behind: the little girl in a red áo dài walks toward her grandparents sitting on a wooden sofa, holding a fan of mini red envelopes; the grandparents smile warmly. Soft Tết morning light, peach blossom branch in the corner. Nobody speaks.'
    ], 'Không quay mặt bé nói chuyện (tránh lệch khẩu hình) — voice bé lồng sau.'),
    V('Nữ 25–30, giọng Bắc, rõ ràng kiểu hướng dẫn', '[confident] [friendly]', [
      R('Close-up on a wooden table: one hand holds a Vietnamese 500,000 dong polymer note, the other holds a mini square red envelope from the reference photo; both are lifted toward the camera. Soft daylight, peach blossom blurred behind.'),
      'Top-down close-up: hands fold a banknote in half, then in half again into a small square, then slide it into a mini red envelope. Slow, clear movements, natural daylight, realistic paper.',
      'Top-down close-up: hands accordion-fold a banknote into a small fan shape, pinch the bottom, and tuck it into a mini red envelope so the fan peeks out of the top. Slow, clear movements, soft light.',
      'Top-down close-up: hands roll a banknote into a tight tube and tie it with a thin red string in a bow, then lay it next to a mini envelope. Slow movements, natural daylight.',
      R('Overhead: three finished mini envelopes lie on a red lacquer tray, each showing a different folding style; a hand places a sprig of kumquat leaves beside them. Calm, still, warm light.')
    ])
  ],

  // ===== 2) 7700307049929903368 · bao vuông thư pháp (1.9M) — mẫu gốc: 6 bao vuông đỏ/xanh lá/xanh navy/cam, ô giấy kem chữ thư pháp, vân lá nổi, đặt trên thảm cói, nắng tự nhiên
  '7700307049929903368': [
    V('Nữ 25–30, giọng Bắc nhẹ nhàng, hơi duyên', '[warm] [storytelling]', [
      R('Close-up: a hand holds one square red envelope from the reference photo with a cream calligraphy panel above a woven jute rug; a small bowl of mứt and a cup of tea are softly blurred behind. Natural afternoon sunlight from a window creates a warm stripe across the rug.'),
      R('Close-up top-down on the jute rug: a small wooden ruler is laid beside the square envelope showing about 8 centimeters; a fingertip runs along the embossed leaf texture of the envelope. Natural sunlight, crisp paper and rug fibers.'),
      R('Top-down on the jute rug: hands lay out six square envelopes in red, green, navy and orange from the reference photo in a staggered grid, one by one. Bright natural daylight, soft shadows under each envelope.'),
      R('Close-up: a hand flips one envelope over to show its plain back without any year printed, then flips it back to the calligraphy side. Natural sunlight, slow motion of the hand, realistic paper.')
    ]),
    V('Nữ 28–32, giọng Bắc đời thường, vui', '[casual] [thinking]', [
      'Top-down on a wooden desk: a hand writes a short handwritten list on a yellow sticky note with a black pen (the writing is illegible scribbles, small), next to a stack of square red envelopes. Soft daylight, a cup of tea at the edge.',
      'Close-up on the sticky note: the pen taps three lines one after another, then draws a quick circle around the bottom of the list. Natural daylight, shallow depth of field.',
      R('Top-down on a jute rug: hands open a box set of square envelopes from the reference photo, revealing neat stacks in six colors. Bright daylight.'),
      R('Top-down: hands sort the envelopes into two piles — deep red ones on the left, softer orange and green on the right. Calm, deliberate motions, daylight.')
    ]),
    V('2 giọng: Con gái 22 tuổi (giọng Bắc trẻ) + Mẹ 52 tuổi (giọng Bắc ấm, hơi nghi ngờ)', '[conversational]', [
      R('Over-the-shoulder shot from behind a young woman: she slides a square red envelope from the reference photo across a wooden dining table toward her mother, whose hands rest on the table (mother\'s face out of focus). Warm evening light, Vietnamese home kitchen behind.'),
      'Close-up on the table: the daughter\'s hands fold a banknote in quarters and slip it neatly into the square envelope while the mother\'s hands are visible watching at the edge of frame. Warm tungsten light.',
      R('Close-up: the mother\'s hands (mid-50s, a jade bracelet) pick up the square envelope and tilt it toward the light to look at the calligraphy, turning it slowly. Warm light, shallow depth of field.'),
      'Medium shot from the side, both women seen in profile at the dining table, laughing naturally, mouths only slightly open, shoulders relaxed. Warm home lighting, Tết decorations blurred behind. No talking toward camera.'
    ], 'Cảnh mặt người: góc nghiêng/sau vai để không lệch khẩu hình khi ghép voice.'),
    V('Nữ 25–30, giọng Bắc nhanh, dứt khoát kiểu liệt kê', '[energetic]', [
      R('Top-down on a jute rug: a wide fan of square envelopes from the reference photo; a hand slides in and taps the center. Bright daylight.'),
      'Medium close-up: a hand slips three small square red envelopes into the chest pocket of a denim shirt; the pocket stays flat. Soft daylight.',
      R('Extreme close-up of the cream calligraphy panel on a red square envelope from the reference photo, camera slowly gliding across the brush strokes. Natural light, shallow depth of field.'),
      R('Close-up: a hand flips a square envelope to show the plain back, holds it still for a beat. Daylight.'),
      R('Top-down: six square envelopes in six colors slide into a line one after another, pushed by a finger. Daylight.'),
      R('Overhead: a full box of 60 square envelopes, stacks neatly by color, camera slowly rises up. Daylight, warm tones.')
    ]),
    V('Nữ 28–32, giọng Bắc ấm, tinh tế', '[warm] [gentle]', [
      R('Close-up: hands tuck one square red envelope from the reference photo under the red satin ribbon of a wicker Tết gift basket filled with wrapped boxes of tea and dried fruit. Soft daylight, warm tones.'),
      R('Close-up: a small handwritten card (unreadable cursive) is clipped together with the square envelope on the basket handle. Natural light, shallow depth of field.'),
      'Medium shot from behind a young woman\'s shoulder: she hands the gift basket to an elderly couple sitting at a wooden table; their hands reach out to receive it. Warm interior light, peach blossom branch blurred. No dialogue on camera.',
      R('Close-up product shot: a stack of square envelopes from the reference photo on a jute rug, camera slowly orbits a few degrees. Daylight.')
    ]),
    V('Nữ 25–30, giọng Bắc vui, kiểu mẹo DIY', '[cheerful]', [
      'Medium shot: a bare artificial yellow mai (apricot blossom) tree in a ceramic pot stands in a Vietnamese living room corner by a window, no decorations yet. Daylight.',
      R('Close-up: hands thread a thin red string through the top of a square red envelope from the reference photo and hang it on a branch of the artificial mai tree; it swings gently. Daylight.'),
      'Same mai tree now covered with dozens of small red envelopes hanging from its branches; a string of warm fairy lights switches on, glowing softly. Late afternoon light, warm and cozy.',
      'Wide shot of the living room: the decorated mai tree beside a wooden sofa and a low table with a Tết candy tray, gentle slow push-in. Warm evening light.'
    ])
  ],

  // ===== 3) 7703808856006200583 · đèn LED pháo hoa (1.7M) — mẫu gốc: hiên nhà ban đêm, chùm pháo hoa LED dây bạc, cây quất, đào, đèn lồng đỏ, tay cầm ổ cắm
  '7703808856006200583': [
    V('Nữ 28–32, giọng Nam/Bắc, hào hứng kiểu review', '[excited]', [
      R('Night, front porch of a Vietnamese house: a hand plugs the LED firework light set from the reference photo into an outdoor socket; five silver starburst clusters hanging from the eaves above a kumquat tree light up at once. Real night exposure, slight sensor noise, warm porch light.'),
      R(['Close-up at night: one starburst cluster of silver wires covered in tiny LEDs, a hand gently spreads the wires into a rounder ball shape. Bokeh of red lanterns behind.', 'Slow tilt up from the kumquat tree to three glowing starburst clusters hanging under the eaves, twinkling. Night, shallow depth of field.']),
      R('Medium shot at night: the light clusters switch between twinkle modes — steady glow, slow fade, quick sparkle — while the camera stays still on a tripod. Real exposure, no bloom exaggeration.'),
      'Wide shot at night from the yard: a Vietnamese family of four, seen from behind, stands in front of the glowing porch with firework lights, peach blossom tree and red lanterns; the child points up. Warm, calm, handheld.'
    ]),
    V(NO_VO, '', [
      'Locked-off shot at night of a small apartment balcony with plants and a railing, dark and plain, city lights far behind. Realistic low-light phone footage.',
      R('Same locked-off framing: suddenly the LED firework clusters from the reference photo hanging along the balcony railing light up all at once. Realistic exposure change, slight phone auto-exposure adjustment.'),
      R('Slow upward pan along the balcony railing showing five glowing starburst clusters, wires shimmering. Night, natural bokeh.'),
      'Wide shot from the opposite building\'s window: the glowing balcony stands out among dark neighboring balconies; a neighbor\'s silhouette leans out to look. Night, handheld.'
    ], 'Âm thanh: tiếng "tách" công tắc + nhạc lên ở cảnh 2.'),
    V('Nữ 30, giọng Bắc trầm ấm, kể chuyện cảm xúc', '[nostalgic] [soft]', [
      'Night, inside a Vietnamese apartment: view through a large window of a city skyline with distant buildings; reflections of a warm living room lamp in the glass. Calm, handheld, realistic.',
      R('Medium shot: a father and his young son, seen from behind, hang the LED firework light clusters from the reference photo along the window frame; the boy holds one cluster up carefully. Warm indoor light.'),
      R('Close-up: the boy\'s small finger presses the switch on the light controller; the clusters burst into light. Night, the boy\'s face out of frame, warm glow on his hand.'),
      'Medium shot from behind: the family of three sits close together on the floor in front of the glowing window, the mother rests her head on the father\'s shoulder. Warm, quiet, intimate.'
    ]),
    V('Nữ 25–30, giọng Bắc, nhanh, rõ ràng', '[friendly]', [
      R('Close-up: hands hold the coiled LED firework light set from the reference photo in front of a wooden door at dusk. Natural light.'),
      R('Night: the light clusters hang over a Vietnamese house gate with red lanterns, glowing; camera slowly walks toward the gate. Realistic low light.'),
      R('Night close-up: the silver LED wires wrapped around branches of a large peach blossom tree in a courtyard, pink flowers lit by tiny lights. Shallow depth of field.'),
      R('Night interior: the clusters hang from the living room ceiling above a low table with a Tết candy tray; a young woman takes a phone photo underneath, seen from behind.'),
      R('Night, slow steady push-in toward a Vietnamese house gate decorated with the glowing silver firework clusters and two red lanterns, a motorbike parked at the side, warm streetlight. Calm and clean.')
    ], 'Cảnh 5: ghép 3 cảnh trước thành chia 3 màn hình trong CapCut, clip này làm nền kết.'),
    V('Nữ 25–30, giọng Nam ngọt, hơi hoài cổ', '[dreamy]', [
      R('Top-down on wooden floor tiles: a coiled string of red lantern lights from the reference photo and a box of LED firework clusters lie side by side. Daylight.'),
      R('Evening: hands hang the string of small red lantern lights along a balcony railing; lanterns light up softly red. Warm dusk light.'),
      R('Evening: two silver LED firework clusters are added at the balcony corners, glowing above the red lantern string. Handheld, realistic.'),
      'Wide night shot of the balcony glowing red and silver like an old-town street in Hội An, potted plants, a wooden chair; slow pan. Real night exposure.'
    ]),
    V('Nam 30, giọng Bắc chắc chắn, kiểu test thật', '[matter-of-fact]', [
      'Close-up: a hand plugs a small digital power meter into a wall socket, then plugs the light set into it; the meter screen glows (numbers unreadable, small). Indoor daylight.',
      'Extreme close-up of the power meter display (digits blurred), camera holds still, slight focus breathing. Indoor light.',
      R('Close-up: after hours of use, a hand touches and squeezes several tiny LED bulbs on the silver wires from the reference photo, holding them without flinching. Night, warm light.'),
      R('Night wide shot: the glowing firework clusters over a porch with a kumquat tree, steady and calm. Realistic exposure.')
    ], 'Số hiển thị trên đồng hồ: chèn chữ trong CapCut (AI không tạo số chính xác).')
  ],

  // ===== 4) 7713421844858047745 · lì xì gieo quẻ (341K) — mẫu gốc: hộp lục giác đỏ "Khai Xuân Đắc Tài" hình cừu chibi, que quẻ đỏ, bàn gỗ, hoa trắng bên trái, đèn ngủ trắng bên phải
  '7713421844858047745': [
    V('Nữ 28, giọng Bắc vui, kiểu dẫn trò chơi gia đình', '[cheerful]', [
      R('Medium close-up on a wooden table with a wooden wall behind: the red hexagonal fortune lì xì box from the reference photo stands in the center between white hydrangeas on the left and a small white lamp on the right; a hand lifts the red fortune sticks slightly so they rise out of the box. Soft indoor light.'),
      R(['Close-up: an older man\'s hand (father, 55, with a wristwatch) pulls one red fortune envelope stick from the box and unfolds the paper inside; his face stays out of frame. Warm light.', 'Close-up: a woman\'s hand with a jade bracelet pulls another stick from the box and holds it up; laughter-like body movement, face out of frame. Warm light.']),
      R('Top-down: twelve red fortune envelopes from the box are fanned out on the wooden table, each with a small cute zodiac animal illustration. Slow push-in. Soft light.'),
      'Medium shot from behind the family: four people gathered around the table with the red box, shoulders shaking with laughter, a child leaning in. Warm Tết living room light. No faces talking to camera.'
    ]),
    V('Nữ 25, giọng Bắc tinh nghịch, hồi hộp', '[suspenseful] [playful]', [
      R('Close-up: a hand holds the red hexagonal fortune box from the reference photo toward the camera against a wooden wall, slowly rotating it to show the cute sheep illustrations. Soft light.'),
      R('Extreme close-up: two fingers slowly pull one red fortune stick out of the box, inch by inch, building suspense. Shallow depth of field.'),
      R('Close-up: the fingers unfold a small red paper from the stick and hold it toward the camera (writing small and soft-focused). Warm light.'),
      'Close-up: the hand points down toward the bottom of the frame, then gives a small thumbs-up. Clean background, soft light.'
    ], 'Lời chúc trên quẻ: chèn chữ CapCut, không để AI tạo chữ.'),
    V('Nữ 27, giọng Nam/Bắc vui, không khí văn phòng', '[excited] [laughing]', [
      R('Medium shot: an office year-end party table with trays of food, drinks and the red hexagonal fortune box from the reference photo in the center; colleagues\' hands reach toward it. Fluorescent office lights mixed with warm party lights.'),
      R(['Close-up: a man in a blue office shirt and tie draws a fortune stick and holds it up high; colleagues around him clap, faces softly blurred.', 'Medium shot from behind: a group of young office workers leans in, laughing, one pats the man\'s shoulder.']),
      'Wide shot: the whole office group clapping and cheering around the table, red Tết decorations on the wall, realistic phone footage with slight motion.',
      R('Close-up product shot: the red fortune box on the party table among glasses and plates, camera slowly orbits.')
    ]),
    V('2 giọng: Ông 70 tuổi (giọng Bắc chậm, trầm) + Cháu 24 tuổi (giọng xúc động)', '[tender] [emotional]', [
      R('Medium shot: an elderly Vietnamese man (70s, white hair, cardigan) sits on a wooden sofa holding the red fortune box from the reference photo, a smartphone propped on the table in front of him showing a video call (screen softly blurred). Warm afternoon light.'),
      R('Close-up: the grandfather\'s wrinkled hands slowly unfold a fortune paper; he squints at it with reading glasses on, his mouth closed in a gentle smile. Warm window light.'),
      'Close-up of the smartphone screen on the table showing a young person on a video call, blurred and low resolution, wiping an eye, in a small rented room. Realistic screen glare.',
      R('Close-up: the fortune paper placed carefully back in the red box on the wooden table beside a cup of tea. Still and quiet, warm light.')
    ], 'Ông không nói trước camera (môi khép) — voice lồng như lời kể.'),
    V('Nữ 25, giọng Bắc nhanh, nhịp vui', '[upbeat] [fast]', [
      R('Top-down: the red hexagonal fortune box from the reference photo opens on a wooden table, revealing red sticks. Soft light.'),
      R('Fast top-down sequence: hands flip twelve small red fortune papers one after another, each revealed for half a second, rhythmic movements. Soft even light.'),
      R('Top-down: hands put the papers back and close the box, then slide it to the center. Soft light.')
    ], 'Cảnh 2: chèn tên 12 con giáp + lời chúc bằng chữ CapCut theo nhịp.'),
    V('2 giọng: Mẹ 30 tuổi giọng Bắc + bé trai 6 tuổi', '[playful]', [
      'Medium close-up: a small boy (6, red t-shirt), seen from behind his shoulder, receives a plain red envelope from an adult hand and shrugs, unimpressed. Living room, daylight.',
      R('Same boy from behind his shoulder: an adult hand holds out the red hexagonal fortune box from the reference photo; the boy\'s hand reaches in eagerly and pulls a stick. Daylight.'),
      R('Close-up on the boy\'s small hands unfolding the fortune paper, wiggling with excitement. Daylight, shallow depth of field.'),
      R('Product shot: the red fortune box on a wooden table next to a kumquat pot, slow push-in. Daylight.')
    ], 'Không quay mặt bé nói — giữ góc sau vai.')
  ],

  // ===== 5) 7701207922793024769 · cảnh làng hoa / chợ Tết (1.5M) — mẫu gốc: flycam hoàng hôn làng hoa cúc mâm xôi Sa Đéc, người đội nón tưới hoa
  '7701207922793024769': [
    V(NO_VO, '', [
      'Drone shot at golden hour, slowly flying low over endless rows of round potted yellow chrysanthemum bushes in a Mekong Delta flower village; a farmer in a conical hat sprays water, mist glowing in the orange sun. Real drone footage look, slight haze.',
      ['Handheld walk through a busy Vietnamese Tết flower market at dusk: rows of kumquat trees, peach blossoms and orchids, people carrying pots, red lanterns overhead.', 'Close-up: a five-fruit tray on a wooden ancestral altar with incense smoke curling in warm light.'],
      'Medium shot at dusk: a Vietnamese mother in her 50s stands at the gate of a small yellow house with a red lantern, looking down the alley as if waiting for someone. Warm sunset light, gentle breeze.',
      'Slow push-in on the yellow house gate at dusk, a red lantern swaying. Calm, warm.'
    ], 'Không lời. Chữ cảm xúc + logo kênh trong CapCut.'),
    V('Nữ 28, giọng Bắc dịu, mỗi miền đổi chút ngữ điệu', '[warm]', [
      'Hanoi in early morning mist: a cyclist carries pink peach blossom branches along an old street with yellow colonial walls. Real street footage look.',
      'Huế: a quiet moat by the citadel wall at sunrise, a woman in a purple áo dài walks past yellow apricot flowers. Soft morning light.',
      'Saigon: a riverside Tết flower market at the Bình Đông wharf, boats unloading yellow mai trees, busy crowd at golden hour. Handheld documentary look.',
      'Three-panel feel is made in editing — generate: slow pan across a table holding bánh chưng, bánh tét and a tray of yellow mai flowers. Warm light.'
    ]),
    V('Nữ 32, giọng Bắc hoài niệm', '[nostalgic]', [
      'Night in a 1990s Vietnamese rural yard: a family sits around a large pot of bánh chưng boiling over a wood fire, sparks rising, faces lit orange; film grain, faded colors like old home video.',
      'Modern apartment: a young woman holds a phone at arm\'s length on a video call with her parents (screen blurred), LED lights on a small artificial peach tree beside her. Clean realistic phone footage.',
      'A multigenerational Vietnamese family sits around a Tết dinner table, seen from above at an angle, passing dishes, warm light, natural laughter without speaking to camera.',
      'Slow push-in on a family photo frame on a wooden shelf next to a vase of peach blossoms. Warm.'
    ]),
    V(NO_VO, '', [
      'Night, crowded Tết flower market: motorbikes slowly pass carrying tall peach blossom branches, string lights overhead, handheld at walking pace. Real ambient sound recording style.',
      ['A vendor and a customer bargain over a kumquat tree, seen from behind, hands gesturing. Night market lights.', 'A woman ties a red ribbon on a pot of orchids. Night market bokeh.'],
      'Extreme close-up of a peach blossom bud opening on a branch, soft bokeh lights behind. Night.',
      'Wide shot: the end of the market street, people walking away with flowers, lanterns swaying. Night.'
    ], 'ASMR: dùng tiếng chợ thật (SFX) — không nhạc.'),
    V('Nữ 25, giọng Bắc vui, nhẹ', '[cheerful]', [
      'Wide shot: a plain modern Vietnamese living room with a sofa and bare white wall, no decorations. Daylight.',
      R('Timelapse-style sequence: hands hang a red goat-shaped Tết lantern from the reference photo near the window, then place a tall peach blossom branch in a vase. Daylight.'),
      R('Medium shot at dusk: the room now decorated, the goat lantern glowing warm red, overhead lights switch off leaving only warm lamps. Cozy.'),
      R('Close-up: a hand gently taps the hanging goat lantern so it sways. Warm light.')
    ]),
    V('Nữ 24, giọng Bắc trầm, kể chậm, có khoảng lặng', '[melancholic] [soft]', [
      'Night: a young woman (seen from behind) sits by the window of a small rented room in Saigon, city lights outside, a cup of instant noodles on the desk. Realistic low light.',
      'Memory sequence with warm faded tones: a mother\'s hands wrap bánh chưng with dong leaves; a father arranges yellow chrysanthemums on an altar. Soft focus.',
      'Close-up: the young woman\'s hand holds a printed bus ticket and a backpack zipper, packing. Warm desk lamp.',
      'Wide shot at dawn: a coach bus pulls away from a city station, passengers with Tết gift bags. Soft morning light.'
    ])
  ]
};
