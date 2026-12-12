import type {
  CardChallengeOutcome,
  CharacterId,
  DialogueChoice,
  DialogueTurn,
  EndingResult,
  FrameKey,
  GameState,
  MoodState,
  PhoneMessage,
  PhoneReplyOption,
} from './types';

export interface AnimationStep {
  frame: FrameKey;
  durationMs: number;
}

export interface CharacterProfile {
  id: CharacterId;
  name: string;
  routeLabel: string;
  tagline: string;
}

export const CHARACTER_PROFILES: Record<CharacterId, CharacterProfile> = {
  mai: {
    id: 'mai',
    name: 'Mai',
    routeLabel: 'Hẹn hò cùng Mai',
    tagline: 'Cô nàng tinh nghịch, dễ thương & hay trêu chọc',
  },
  minh: {
    id: 'minh',
    name: 'Minh',
    routeLabel: 'Boy Love · Hẹn hò cùng Minh',
    tagline: 'Chàng trai ấm áp, dịu dàng & dễ đỏ mặt khi bị trêu',
  },
};

/**
 * Resting frame held calmly whenever the character is NOT speaking.
 */
export const RESTING_FRAME_BY_MOOD: Record<MoodState, FrameKey> = {
  normal: 'normal',
  happy: 'happy',
  shy: 'shy',
  thinking: 'thinking',
  surprised: 'surprised',
  pouting: 'pouting',
  angry: 'angry',
  smug: 'smug',
  sleepy: 'sleepy',
  pick_card: 'pick_card',
  coffee: 'look_coffee',
};

/**
 * Expressive action frames played ONLY while the character is speaking/reacting,
 * before settling cleanly onto RESTING_FRAME_BY_MOOD[mood].
 */
export const SPEAKING_ANIMATIONS: Record<MoodState, AnimationStep[]> = {
  normal: [
    { frame: 'gentle_smile', durationMs: 400 },
    { frame: 'chin_gaze', durationMs: 420 },
    { frame: 'head_tilt', durationMs: 380 },
    { frame: 'normal', durationMs: 400 },
  ],
  happy: [
    { frame: 'giggle', durationMs: 360 },
    { frame: 'beaming', durationMs: 400 },
    { frame: 'wink_peace', durationMs: 380 },
    { frame: 'happy', durationMs: 400 },
  ],
  shy: [
    { frame: 'reach_hand', durationMs: 440 },
    { frame: 'shy', durationMs: 460 },
    { frame: 'gentle_smile', durationMs: 360 },
    { frame: 'shy', durationMs: 460 },
  ],
  thinking: [
    { frame: 'thinking', durationMs: 440 },
    { frame: 'peek_cards', durationMs: 420 },
    { frame: 'chin_gaze', durationMs: 420 },
  ],
  surprised: [
    { frame: 'gasp_cards', durationMs: 460 },
    { frame: 'surprised', durationMs: 460 },
    { frame: 'lean_forward', durationMs: 380 },
  ],
  pouting: [
    { frame: 'pouting', durationMs: 460 },
    { frame: 'head_tilt', durationMs: 380 },
    { frame: 'pouting', durationMs: 460 },
  ],
  angry: [
    { frame: 'angry', durationMs: 480 },
    { frame: 'pouting', durationMs: 340 },
    { frame: 'angry', durationMs: 480 },
  ],
  smug: [
    { frame: 'wink_peace', durationMs: 400 },
    { frame: 'smug', durationMs: 440 },
    { frame: 'happy', durationMs: 360 },
  ],
  sleepy: [
    { frame: 'sleepy', durationMs: 520 },
    { frame: 'blink', durationMs: 280 },
    { frame: 'sleepy', durationMs: 480 },
  ],
  pick_card: [
    { frame: 'thinking', durationMs: 320 },
    { frame: 'pick_card', durationMs: 460 },
    { frame: 'peek_cards', durationMs: 380 },
  ],
  coffee: [
    { frame: 'drink_coffee', durationMs: 520 },
    { frame: 'look_coffee', durationMs: 420 },
    { frame: 'giggle', durationMs: 400 },
    { frame: 'happy', durationMs: 420 },
  ],
};

export const MOOD_LABELS_VI: Record<MoodState, string> = {
  normal: 'Thư giãn',
  happy: 'Vui vẻ',
  shy: 'Ngại ngùng',
  thinking: 'Suy tư',
  surprised: 'Ngạc nhiên',
  pouting: 'Hờn dỗi',
  angry: 'Tức giận',
  smug: 'Đắc thắng',
  sleepy: 'Hơi buồn ngủ',
  pick_card: 'Đang rút bài',
  coffee: 'Nhâm nhi cà phê',
};

export const MAI_TURNS: DialogueTurn[] = [
  {
    id: 'mai_t1',
    turnNumber: 1,
    dayNumber: 1,
    promptMood: 'normal',
    playerPromptLine: 'Tối nay không khí ấm áp ghê, anh sẵn sàng khai cuộc cùng Mai rồi đây!',
    promptText:
      'Quán tối nay yên tĩnh ghê. Nào, chia bài xong rồi đấy — anh định nhường Mai hay chơi thật đấy?',
    choices: [
      {
        id: 'm1_c1',
        label: '“Chơi thật chứ, nhưng thua là phải mời anh ly khác nhé!”',
        playerSpeakText: 'Chơi thật chứ, nhưng thua là phải mời anh ly khác nhé!',
        affectionDelta: 10,
        playerBoardDelta: 1,
        partnerBoardDelta: 0,
        replyText:
          'Hứ, tự tin dữ ta! Được thôi, để xem lát nữa ai phải trả tiền cà phê cho ai nhé!',
        replyMood: 'smug',
      },
      {
        id: 'm1_c2',
        label: '“Ngồi đối diện Mai thế này, anh chẳng tập trung nhìn bài nổi…”',
        playerSpeakText: 'Ngồi đối diện Mai thế này, anh chẳng tập trung nhìn bài nổi…',
        affectionDelta: 14,
        playerBoardDelta: 0,
        partnerBoardDelta: 1,
        replyText:
          'Ơ kìa… tự dưng nói mấy câu sến vậy làm gì! Đỏ mặt rồi nè, lo đánh bài đi!',
        replyMood: 'shy',
      },
      {
        id: 'm1_c3',
        label: '“Mai mới tập chơi thì đánh nhanh cho gọn đi.”',
        playerSpeakText: 'Mai mới tập chơi thì đánh nhanh cho gọn đi.',
        affectionDelta: -14,
        playerBoardDelta: 1,
        partnerBoardDelta: 0,
        angerStrike: true,
        replyText:
          'Này! Mai chơi giỏi hơn anh tưởng đấy nhé, đừng có coi thường đối thủ!',
        replyMood: 'pouting',
      },
    ],
  },
  {
    id: 'mai_t2',
    turnNumber: 2,
    dayNumber: 1,
    promptMood: 'thinking',
    playerPromptLine: 'Hừm, để anh tính kỹ xem nước tiếp theo nên đi thế nào cho khéo…',
    promptText:
      'Khoan đã… nước cờ vừa rồi của anh hơi lạ nha. Anh đang giấu lá bài tẩy nào đúng không?',
    choices: [
      {
        id: 'm2_c1',
        label: '“Bí mật! Mai đoán trúng thì anh bật mí.”',
        playerSpeakText: 'Bí mật! Mai đoán trúng thì anh bật mí.',
        affectionDelta: 10,
        playerBoardDelta: 1,
        partnerBoardDelta: 0,
        replyText:
          'Ồ… thích ra vẻ bí ẩn hả? Cứ đợi đấy, Mai sẽ bắt bài anh trong hai nước nữa!',
        replyMood: 'happy',
      },
      {
        id: 'm2_c2',
        label: 'Lén đổi một lá bài dưới mép bàn lúc Mai đang ngó ly cà phê.',
        playerSpeakText: '(Lén tráo nhẹ một quân bài dưới mép bàn)',
        affectionDelta: -10,
        playerBoardDelta: 2,
        partnerBoardDelta: 0,
        cheatFlag: true,
        triggerShake: true,
        replyText:
          'Khoan! Tay anh vừa động đậy cái gì dưới bàn vậy?! Anh định ăn gian với Mai hả?!',
        replyMood: 'angry',
      },
      {
        id: 'm2_c3',
        label: '“Thật ra anh cố tình mở đường cho Mai ăn đấy.”',
        playerSpeakText: 'Thật ra anh cố tình mở đường cho Mai ăn đấy.',
        affectionDelta: 8,
        playerBoardDelta: 0,
        partnerBoardDelta: 1,
        replyText:
          'Thiệt không đó? Mà… nếu anh nhường thật thì Mai nhận luôn không khách sáo đâu nha!',
        replyMood: 'surprised',
      },
    ],
  },
  {
    id: 'mai_t3',
    turnNumber: 3,
    dayNumber: 2,
    promptMood: 'coffee',
    playerPromptLine: 'Sang ngày hẹn thứ hai rồi, anh tranh thủ đi làm thêm xong qua gặp Mai ngay đây!',
    promptText:
      'Ánh đèn dầu chỗ bàn mình ấm thật. Mà dạo này anh đi làm thêm bận thế, cuối tuần có hay đi quán kiểu này không?',
    choices: [
      {
        id: 'm3_c1',
        label: '“Chỉ khi đi cùng Mai thì quán mới ấm áp thế này thôi.”',
        playerSpeakText: 'Chỉ khi đi cùng Mai thì quán mới ấm áp thế này thôi.',
        affectionDelta: 14,
        playerBoardDelta: 0,
        partnerBoardDelta: 0,
        replyText:
          'Trời ơi… uống cà phê mà nghe ngọt hơn cả sữa đặc luôn vậy đó. Khó đỡ ghê!',
        replyMood: 'shy',
      },
      {
        id: 'm3_c2',
        label: '“Cuối tuần anh thích ở nhà cày game hơn, đi quán tốn thời gian.”',
        playerSpeakText: 'Cuối tuần anh thích ở nhà cày game hơn, đi quán tốn thời gian.',
        affectionDelta: -16,
        playerBoardDelta: 0,
        partnerBoardDelta: 1,
        angerStrike: true,
        triggerShake: true,
        replyText:
          'Vậy hôm nay đi với Mai cũng là tốn thời gian hả?! Thiệt tình luôn á!',
        replyMood: 'angry',
      },
      {
        id: 'm3_c3',
        label: '“Thỉnh thoảng thôi, chủ yếu tìm chỗ yên tĩnh đọc sách và thư giãn.”',
        playerSpeakText: 'Thỉnh thoảng thôi, chủ yếu tìm chỗ yên tĩnh thư giãn.',
        affectionDelta: 8,
        playerBoardDelta: 1,
        partnerBoardDelta: 0,
        replyText:
          'Hợp gu ghê! Lần sau mang thêm sách ra đây nhé, Mai ngồi đọc cùng anh.',
        replyMood: 'happy',
      },
    ],
  },
  {
    id: 'mai_t4',
    turnNumber: 4,
    dayNumber: 2,
    promptMood: 'pick_card',
    playerPromptLine: 'Lượt này Mai cầm bài trông nguy hiểm quá, để xem cô ấy xuất chiêu gì nào!',
    promptText:
      'Tới lượt Mai rút bài rồi nè! Hmm… nếu Mai đặt quân này xuống ô trung tâm thì anh tính sao?',
    choices: [
      {
        id: 'm4_c1',
        label: 'Tung đòn phản công gọn ghẽ khóa chặt hai góc bàn cờ!',
        playerSpeakText: 'Xem anh chặn đứng hai góc bàn cờ của Mai nè!',
        affectionDelta: 8,
        playerBoardDelta: 2,
        partnerBoardDelta: 0,
        replyText:
          'Á! Sao anh đọc được nước đi của Mai hay vậy?! Bị khóa cứng luôn rồi nè!',
        replyMood: 'surprised',
      },
      {
        id: 'm4_c2',
        label: '“Nước đi hay lắm! Mai đúng là cao thủ ngầm đấy.”',
        playerSpeakText: 'Nước đi hay lắm! Mai đúng là cao thủ ngầm đấy.',
        affectionDelta: 12,
        playerBoardDelta: 0,
        partnerBoardDelta: 1,
        replyText:
          'Hehe, cuối cùng cũng chịu khen Mai rồi ha! Coi bộ trận này Mai sắp thắng rồi!',
        replyMood: 'happy',
      },
      {
        id: 'm4_c3',
        label: '“Đánh thế này thì non quá, thua chắc rồi.”',
        playerSpeakText: 'Đánh thế này thì non quá, thua chắc rồi.',
        affectionDelta: -15,
        playerBoardDelta: 1,
        partnerBoardDelta: 0,
        angerStrike: true,
        replyText:
          'Ai cho anh chê nước đi của Mai?! Chưa hết ván mà nói chuyện nghe ghét ghê!',
        replyMood: 'pouting',
      },
    ],
  },
  {
    id: 'mai_t5',
    turnNumber: 5,
    dayNumber: 2,
    promptMood: 'happy',
    playerPromptLine: 'Cả ngày làm ca sáng 6:00 với đánh bài cùng Mai mà chẳng thấy mệt chút nào.',
    promptText:
      'Ngồi từ tối tới giờ vui ghê! Này, chút nữa đánh xong lượt này anh có muốn nắm tay Mai dạo phố đêm ăn xiên nướng không?',
    unlocksCityWalk: true,
    choices: [
      {
        id: 'm5_c1',
        label: '“Đi ngay chứ! Anh vừa có lý do để nắm tay Mai đi dạo suốt con phố đèn lồng.”',
        playerSpeakText: 'Đi ngay chứ! Anh có lý do để nắm tay Mai đi dạo suốt con phố đèn lồng rồi.',
        affectionDelta: 14,
        playerBoardDelta: 0,
        partnerBoardDelta: 1,
        unlocksCityWalk: true,
        replyText:
          'Hì… nói câu đó làm Mai muốn đi ngay lập tức luôn! Mở khóa lịch Dạo Phố rồi đó nha!',
        replyMood: 'shy',
      },
      {
        id: 'm5_c2',
        label: '“Chốt kèo luôn! Ai thắng ván này được chọn món ăn vặt ngoài phố.”',
        playerSpeakText: 'Chốt kèo luôn! Ai thắng được chọn món ăn vặt ngoài phố.',
        affectionDelta: 12,
        playerBoardDelta: 1,
        partnerBoardDelta: 0,
        unlocksCityWalk: true,
        replyText:
          'Được nha! Mai mà thắng là bắt anh mua xiên nướng với trà đào nguyên tối luôn!',
        replyMood: 'happy',
      },
      {
        id: 'm5_c3',
        label: '“Ngáp gì mà ngáp, tập trung vào ván bài đi chứ.”',
        playerSpeakText: 'Ngáp gì mà ngáp, tập trung vào ván bài đi chứ.',
        affectionDelta: -15,
        playerBoardDelta: 0,
        partnerBoardDelta: 1,
        angerStrike: true,
        triggerShake: true,
        replyText:
          'Ủa? Anh có cần phải nói chuyện khô khan như khúc gỗ vậy không?!',
        replyMood: 'angry',
      },
    ],
  },
  {
    id: 'mai_t5b',
    turnNumber: 6,
    dayNumber: 2,
    promptMood: 'coffee',
    playerPromptLine: 'Mùi cà phê rang với tiếng lật bài hòa vào nhau nghe bình yên thật.',
    promptText:
      'Nếu sáng mai anh lại dậy từ 6:00 đi làm thêm, có khi nào thấy mệt quá không? Mai pha sẵn một ly cho anh nhé?',
    choices: [
      {
        id: 'm5b_c1',
        label: '“Chỉ cần Mai nhắn tin chúc buổi sáng trước 6:00 là anh tỉnh táo cả ngày.”',
        playerSpeakText: 'Chỉ cần Mai nhắn tin chúc buổi sáng trước 6:00 là anh tỉnh táo cả ngày.',
        affectionDelta: 13,
        playerBoardDelta: 0,
        partnerBoardDelta: 0,
        replyText:
          'Được luôn! Mai hẹn chuông 5:55 nhắn tin gọi anh dậy đi làm nha!',
        replyMood: 'happy',
      },
      {
        id: 'm5b_c2',
        label: '“Cũng hơi vất vả, nhưng kiếm thêm Xu để chiều Mai thì đáng lắm.”',
        playerSpeakText: 'Kiếm thêm Xu để chiều Mai ăn vặt ngoài phố thì đáng lắm.',
        affectionDelta: 11,
        playerBoardDelta: 1,
        partnerBoardDelta: 0,
        unlocksCityWalk: true,
        replyText:
          'Trời ơi nghe cưng xỉu luôn á! Vậy tối nay mình lại đi dạo phố nha!',
        replyMood: 'shy',
      },
      {
        id: 'm5b_c3',
        label: '“Việc của anh anh tự lo được, không cần nhắc đâu.”',
        playerSpeakText: 'Việc của anh anh tự lo được, không cần nhắc đâu.',
        affectionDelta: -12,
        playerBoardDelta: 0,
        partnerBoardDelta: 1,
        angerStrike: true,
        replyText:
          'Hứ, người ta quan tâm mà nói câu nghe lạnh băng vậy đó!',
        replyMood: 'pouting',
      },
    ],
  },
  {
    id: 'mai_t6',
    turnNumber: 7,
    dayNumber: 3,
    promptMood: 'thinking',
    playerPromptLine: 'Ngày hẹn thứ ba rồi! Đây là chặng quyết định xem cả hai đi tới đâu đây.',
    promptText:
      'Hôm nay là ngày thứ ba rồi đó! Chỉ còn hai lượt cuối thôi, bàn cờ căng như dây đàn rồi — anh định tung chiêu gì đây?',
    choices: [
      {
        id: 'm6_c1',
        label: 'Đánh lá bài chủ lực đường hoàng và mỉm cười nhìn Mai.',
        playerSpeakText: 'Lá bài chủ lực của anh đây, Mai đỡ chiêu nhé!',
        affectionDelta: 10,
        playerBoardDelta: 2,
        partnerBoardDelta: 0,
        replyText:
          'Ghê thiệt nha! Ra chiêu đẹp mắt vậy luôn, làm tim Mai cũng đập thình thịch theo!',
        replyMood: 'surprised',
      },
      {
        id: 'm6_c2',
        label: 'Đẩy nhẹ quân cờ vào thế cho Mai gỡ hòa để cô ấy vui.',
        playerSpeakText: 'Anh mở một góc bàn cờ này, tới lượt Mai tỏa sáng đấy.',
        affectionDelta: 14,
        playerBoardDelta: 0,
        partnerBoardDelta: 2,
        unlocksCityWalk: true,
        replyText:
          'Ủa… anh cố tình mở góc đó cho Mai đúng không? Tối nay dạo phố cho Mai đền lại trà ấm nha!',
        replyMood: 'shy',
      },
      {
        id: 'm6_c3',
        label: 'Lén nhét thêm một quân cờ dự phòng lên bàn.',
        playerSpeakText: '(Khẽ đẩy thêm một quân cờ từ mép tay lên bàn)',
        affectionDelta: -14,
        playerBoardDelta: 2,
        partnerBoardDelta: 0,
        cheatFlag: true,
        triggerShake: true,
        replyText:
          'Này!! Mai thấy hết rồi nhé! Anh lại chơi chiêu bẩn nữa rồi đúng không?!',
        replyMood: 'angry',
      },
    ],
  },
  {
    id: 'mai_t7',
    turnNumber: 8,
    dayNumber: 3,
    promptMood: 'normal',
    playerPromptLine: 'Lá bài cuối cùng sau ba ngày bên nhau… đã tới lúc nói thật lòng mình rồi.',
    promptText:
      'Lượt cuối cùng của chuỗi ngày hẹn hò rồi đó. Trước khi lật ngửa lá bài cuối, anh muốn nói gì với Mai không?',
    choices: [
      {
        id: 'm7_c1',
        label: '“Thắng thua không quan trọng, điều tuyệt nhất mấy ngày qua là được ở cạnh Mai.”',
        playerSpeakText: 'Thắng thua không quan trọng, điều tuyệt nhất mấy ngày qua là được ở cạnh Mai.',
        affectionDelta: 16,
        playerBoardDelta: 0,
        partnerBoardDelta: 0,
        replyText:
          'Hic… nói câu đó ngay lúc lật bài làm Mai đứng hình luôn rồi nè…',
        replyMood: 'shy',
      },
      {
        id: 'm7_c2',
        label: '“Chuẩn bị tinh thần thua đẹp đi nhé, đối thủ đáng gờm của anh!”',
        playerSpeakText: 'Chuẩn bị tinh thần thua đẹp đi nhé, đối thủ đáng gờm của anh!',
        affectionDelta: 8,
        playerBoardDelta: 1,
        partnerBoardDelta: 0,
        replyText:
          'Hừm, để xem! Cho dù kết quả sao thì mấy ngày nay cũng đỉnh nhất luôn!',
        replyMood: 'happy',
      },
      {
        id: 'm7_c3',
        label: '“Xong nhanh đi, anh còn việc khác nữa.”',
        playerSpeakText: 'Xong nhanh đi, anh còn việc khác nữa.',
        affectionDelta: -22,
        playerBoardDelta: 0,
        partnerBoardDelta: 1,
        angerStrike: true,
        triggerShake: true,
        replyText:
          'Vậy thì anh cứ việc về làm việc của anh đi! Mai không tiễn!',
        replyMood: 'angry',
      },
    ],
  },
];

export const MINH_TURNS: DialogueTurn[] = [
  {
    id: 'minh_t1',
    turnNumber: 1,
    dayNumber: 1,
    promptMood: 'normal',
    playerPromptLine: 'Hôm nay gặp Minh ở quán quen thấy nhẹ cả lòng, bắt đầu ván đầu tiên nhé!',
    promptText:
      'Quán cà phê góc phố này đúng gu cậu thật đấy. Bàn cờ xếp xong rồi — cậu định nhường Minh hay đấu hết sức đây?',
    choices: [
      {
        id: 'bl1_c1',
        label: '“Đấu hết sức chứ! Nhưng thua là Minh phải đãi tớ một chầu đêm nhé.”',
        playerSpeakText: 'Đấu hết sức chứ! Nhưng thua là Minh phải đãi tớ một chầu đêm nhé.',
        affectionDelta: 10,
        playerBoardDelta: 1,
        partnerBoardDelta: 0,
        replyText:
          'Haha, nghe cậu thách thức mà hứng hẳn lên luôn! Cẩn thận kẻo chính cậu phải bao tớ đấy nhé.',
        replyMood: 'happy',
      },
      {
        id: 'bl1_c2',
        label: '“Ánh đèn chiếu lên mặt Minh đẹp quá… làm tớ nhìn cậu hơn nhìn bài rồi.”',
        playerSpeakText: 'Ánh đèn chiếu lên mặt Minh đẹp quá… làm tớ nhìn cậu hơn nhìn bài rồi.',
        affectionDelta: 14,
        playerBoardDelta: 0,
        partnerBoardDelta: 1,
        replyText:
          'Ơ… tự nhiên nói thẳng thừng vậy làm gì chứ… Nóng hết cả tai rồi đây này, đánh bài đi!',
        replyMood: 'shy',
      },
      {
        id: 'bl1_c3',
        label: '“Minh đánh chậm rì thế này bao giờ mới xong một ván?”',
        playerSpeakText: 'Minh đánh chậm rì thế này bao giờ mới xong một ván?',
        affectionDelta: -14,
        playerBoardDelta: 1,
        partnerBoardDelta: 0,
        angerStrike: true,
        triggerShake: true,
        replyText:
          'Này, người ta đang suy nghĩ nghiêm túc mà cậu giục thế mất hứng đấy nhé!',
        replyMood: 'angry',
      },
    ],
  },
  {
    id: 'minh_t2',
    turnNumber: 2,
    dayNumber: 1,
    promptMood: 'thinking',
    playerPromptLine: 'Ánh mắt Minh tập trung nhìn dễ thương thật… khoan, cậu ấy phát hiện mình nhìn rồi!',
    promptText:
      'Khoan đã… ánh mắt cậu vừa liếc sang tay bài của tớ hơi khả nghi nha. Cậu tính đọc vị Minh hả?',
    choices: [
      {
        id: 'bl2_c1',
        label: '“Không phải đọc bài, tớ chỉ đang đoán xem tối nay Minh vui không thôi.”',
        playerSpeakText: 'Không phải đọc bài, tớ chỉ đang đoán xem tối nay Minh vui không thôi.',
        affectionDelta: 14,
        playerBoardDelta: 0,
        partnerBoardDelta: 0,
        replyText:
          'Cậu lúc nào cũng tinh tế kiểu đó… Ở cạnh cậu thì làm sao mà không vui được chứ.',
        replyMood: 'shy',
      },
      {
        id: 'bl2_c2',
        label: 'Lén đổi nhẹ một lá bài dưới gầm bàn lúc Minh ngẩng lên.',
        playerSpeakText: '(Khẽ tráo nhẹ một quân bài dưới mép bàn)',
        affectionDelta: -10,
        playerBoardDelta: 2,
        partnerBoardDelta: 0,
        cheatFlag: true,
        triggerShake: true,
        replyText:
          'Ê! Tớ thấy tay cậu rút bài dưới bàn rồi đấy nhé! Chơi với bạn thân mà định ăn gian hả?!',
        replyMood: 'angry',
      },
      {
        id: 'bl2_c3',
        label: '“Tất nhiên rồi, hiểu đối thủ mới đánh thắng đẹp được chứ!”',
        playerSpeakText: 'Tất nhiên rồi, hiểu đối thủ mới đánh thắng đẹp được chứ!',
        affectionDelta: 8,
        playerBoardDelta: 1,
        partnerBoardDelta: 0,
        replyText:
          'Ồ, ra chiêu tâm lý luôn hả? Được, để xem cậu đoán trúng được mấy phần suy nghĩ của tớ!',
        replyMood: 'surprised',
      },
    ],
  },
  {
    id: 'minh_t3',
    turnNumber: 3,
    dayNumber: 2,
    promptMood: 'coffee',
    playerPromptLine: 'Ngày thứ hai rồi, tớ vừa xong ca làm thêm là chạy thẳng qua quán hẹn với Minh.',
    promptText:
      'Ngoài trời hơi se lạnh mà ngồi cạnh cậu thế này ấm hẳn lên. Hôm nay cậu đi làm thêm có vất vả lắm không?',
    choices: [
      {
        id: 'bl3_c1',
        label: '“Mệt cả ngày, nhưng chỉ cần gặp Minh là tan biến hết.”',
        playerSpeakText: 'Mệt cả ngày, nhưng chỉ cần gặp Minh là tan biến hết.',
        affectionDelta: 15,
        playerBoardDelta: 0,
        partnerBoardDelta: 0,
        replyText:
          'Trời ơi… nghe câu đó tim tớ hẫng mất một nhịp luôn rồi đấy. Ngốc thật…',
        replyMood: 'shy',
      },
      {
        id: 'bl3_c2',
        label: '“Bận thì bận, ở nhà ngủ sướng hơn ra đây ngồi.”',
        playerSpeakText: 'Bận thì bận, ở nhà ngủ sướng hơn ra đây ngồi.',
        affectionDelta: -16,
        playerBoardDelta: 0,
        partnerBoardDelta: 1,
        angerStrike: true,
        triggerShake: true,
        replyText:
          'Nếu cậu thấy phí thời gian khi đi cùng tớ thì nói thẳng một tiếng đi!',
        replyMood: 'angry',
      },
      {
        id: 'bl3_c3',
        label: '“Cũng hơi căng, nên tối nay ra đánh bài với cậu mới thấy nhẹ đầu.”',
        playerSpeakText: 'Cũng hơi căng, nên tối nay ra đánh bài với cậu mới thấy nhẹ đầu.',
        affectionDelta: 10,
        playerBoardDelta: 1,
        partnerBoardDelta: 0,
        replyText:
          'Vậy lần nào mệt cứ nhắn tin cho tớ ngay nhé, tớ sẵn sàng ngồi nghe cậu kể cả tối luôn.',
        replyMood: 'happy',
      },
    ],
  },
  {
    id: 'minh_t4',
    turnNumber: 4,
    dayNumber: 2,
    promptMood: 'pick_card',
    playerPromptLine: 'Minh rút lá bài tự tin ghê, để xem mình đỡ chiêu này ra sao!',
    promptText:
      'Hmm… nước bài này khá căng đấy. Nếu Minh đẩy quân chủ lực vào ô giữa bàn cờ, cậu đỡ thế nào?',
    choices: [
      {
        id: 'bl4_c1',
        label: 'Lật lá bài phản công khóa chặt trung tâm bàn cờ!',
        playerSpeakText: 'Tớ giữ sẵn quân chặn ngay ô giữa này rồi, Minh thấy sao?',
        affectionDelta: 8,
        playerBoardDelta: 2,
        partnerBoardDelta: 0,
        replyText:
          'Á! Cậu tính trước hẳn hai nước luôn hả?! Bắt bài tớ chuẩn không lệch một ly!',
        replyMood: 'surprised',
      },
      {
        id: 'bl4_c2',
        label: '“Nước đi quyết đoán lắm! Minh nhìn nghiêm túc thế này cuốn cực.”',
        playerSpeakText: 'Nước đi quyết đoán lắm! Minh nhìn nghiêm túc thế này cuốn cực.',
        affectionDelta: 13,
        playerBoardDelta: 0,
        partnerBoardDelta: 1,
        replyText:
          'Đang đánh bài mà cậu khen ngoại hình tớ làm gì chứ… mất tập trung hết rồi nè!',
        replyMood: 'shy',
      },
      {
        id: 'bl4_c3',
        label: '“Nước này dở ẹc, cậu chẳng biết tính toán gì cả.”',
        playerSpeakText: 'Nước này dở ẹc, cậu chẳng biết tính toán gì cả.',
        affectionDelta: -15,
        playerBoardDelta: 1,
        partnerBoardDelta: 0,
        angerStrike: true,
        triggerShake: true,
        replyText:
          'Cậu có cần nói nặng lời vậy không hả?! Đánh giao lưu vui vẻ thôi mà!',
        replyMood: 'angry',
      },
    ],
  },
  {
    id: 'minh_t5',
    turnNumber: 5,
    dayNumber: 2,
    promptMood: 'happy',
    playerPromptLine: 'Đánh xong lượt này rủ Minh dạo phố đêm ăn xiên nướng là hết bài luôn!',
    promptText:
      'Lâu lắm rồi hai đứa mới có một buổi tối riêng tư thế này. Chút nữa cậu có muốn dắt tay nhau ra phố đi dạo mua đồ ăn không?',
    unlocksCityWalk: true,
    choices: [
      {
        id: 'bl5_c1',
        label: '“Đi chứ! Gió đêm hơi lạnh, tớ nắm tay Minh dạo phố ăn đồ nóng nhé.”',
        playerSpeakText: 'Đi chứ! Gió đêm hơi lạnh, tớ nắm tay Minh dạo phố ăn đồ nóng nhé.',
        affectionDelta: 15,
        playerBoardDelta: 0,
        partnerBoardDelta: 1,
        unlocksCityWalk: true,
        replyText:
          'Cậu mà cứ dịu dàng thế này… tớ mở khóa ngay kèo Dạo Phố cho hai đứa luôn nhé!',
        replyMood: 'shy',
      },
      {
        id: 'bl5_c2',
        label: '“Nhất trí! Ai thắng ván cờ này được chọn hàng ăn vặt ngoài phố.”',
        playerSpeakText: 'Nhất trí! Ai thắng ván cờ này được chọn hàng ăn vặt ngoài phố.',
        affectionDelta: 11,
        playerBoardDelta: 1,
        partnerBoardDelta: 0,
        unlocksCityWalk: true,
        replyText:
          'Hay đấy! Tớ biết một con phố đèn lồng có quầy xiên nướng ngon lắm, chút nữa mình đi luôn nha!',
        replyMood: 'happy',
      },
      {
        id: 'bl5_c3',
        label: '“Thôi mệt rồi, đánh xong về thẳng nhà đi.”',
        playerSpeakText: 'Thôi mệt rồi, đánh xong về thẳng nhà đi.',
        affectionDelta: -14,
        playerBoardDelta: 0,
        partnerBoardDelta: 1,
        angerStrike: true,
        replyText:
          'Ừ… nếu cậu muốn về thì tớ cũng không ép.',
        replyMood: 'angry',
      },
    ],
  },
  {
    id: 'minh_t5b',
    turnNumber: 6,
    dayNumber: 2,
    promptMood: 'coffee',
    playerPromptLine: 'Nghe Minh kể chuyện thấy mọi mệt mỏi từ ca sáng 6:00 tan biến hết.',
    promptText:
      'Sáng nay cậu làm từ 6:00 sáng có vất vả lắm không? Tối nay ở bên tớ thấy đỡ mệt hơn xíu nào chưa?',
    choices: [
      {
        id: 'bl5b_c1',
        label: '“Chỉ cần nhìn thấy Minh cười là mọi mệt mỏi bay sạch luôn.”',
        playerSpeakText: 'Chỉ cần nhìn thấy Minh cười là mọi mệt mỏi bay sạch luôn.',
        affectionDelta: 14,
        playerBoardDelta: 0,
        partnerBoardDelta: 0,
        replyText:
          'Trời… cậu nói mấy câu thẳng thắn vậy làm tớ ngại chín mặt luôn nè!',
        replyMood: 'shy',
      },
      {
        id: 'bl5b_c2',
        label: '“Làm thêm kiếm Xu để dắt Minh đi ăn vặt ngoài phố nên vui lắm.”',
        playerSpeakText: 'Làm thêm kiếm Xu dắt Minh đi ăn vặt ngoài phố nên vui lắm.',
        affectionDelta: 12,
        playerBoardDelta: 1,
        partnerBoardDelta: 0,
        unlocksCityWalk: true,
        replyText:
          'Cậu cưng tớ quá rồi đấy! Vậy tối nay nhớ dắt tay tớ ra phố đèn lồng nhé!',
        replyMood: 'happy',
      },
      {
        id: 'bl5b_c3',
        label: '“Cũng bình thường, hỏi nhiều làm gì.”',
        playerSpeakText: 'Cũng bình thường, hỏi nhiều làm gì.',
        affectionDelta: -12,
        playerBoardDelta: 0,
        partnerBoardDelta: 1,
        angerStrike: true,
        replyText:
          'À… xin lỗi nếu tớ hỏi hơi thừa nhé.',
        replyMood: 'pouting',
      },
    ],
  },
  {
    id: 'minh_t6',
    turnNumber: 7,
    dayNumber: 3,
    promptMood: 'thinking',
    playerPromptLine: 'Ngày hẹn thứ ba rồi — tối nay mình nhất định nói rõ cảm xúc với Minh.',
    promptText:
      'Ngày thứ ba bên nhau rồi nhỉ! Nhịp tim tớ đập nhanh ghê… cậu định ra lá bài gì tiếp theo?',
    choices: [
      {
        id: 'bl6_c1',
        label: 'Ra bài sòng phẳng và nhìn thẳng vào mắt Minh mỉm cười.',
        playerSpeakText: 'Lá bài mạnh nhất của tớ đây, cùng xem ai thắng nhé Minh!',
        affectionDelta: 11,
        playerBoardDelta: 2,
        partnerBoardDelta: 0,
        replyText:
          'Ánh mắt cậu lúc tự tin nhìn cuốn thật đấy! Khoan, suýt nữa tớ quên đỡ chiêu luôn!',
        replyMood: 'surprised',
      },
      {
        id: 'bl6_c2',
        label: 'Khẽ nhường một nước góc bàn để Minh lật ngược thế cờ.',
        playerSpeakText: 'Góc bàn này tớ bỏ ngỏ đấy, Minh đi tiếp đi.',
        affectionDelta: 14,
        playerBoardDelta: 0,
        partnerBoardDelta: 2,
        unlocksCityWalk: true,
        replyText:
          'Này… cậu cố tình nhường cho tớ thắng đúng không? Tối nay dạo phố cho tớ mời lại cậu nha…',
        replyMood: 'shy',
      },
      {
        id: 'bl6_c3',
        label: 'Lén đẩy thêm một quân cờ dự phòng lúc Minh quay sang nhìn đèn dầu.',
        playerSpeakText: '(Lén đặt thêm một quân cờ dự phòng lên bàn)',
        affectionDelta: -14,
        playerBoardDelta: 2,
        partnerBoardDelta: 0,
        cheatFlag: true,
        triggerShake: true,
        replyText:
          'Này!! Cậu lại lén thêm quân đúng không?! Đừng tưởng tớ không để ý nhé!',
        replyMood: 'angry',
      },
    ],
  },
  {
    id: 'minh_t7',
    turnNumber: 8,
    dayNumber: 3,
    promptMood: 'normal',
    playerPromptLine: 'Lá bài cuối cùng sau 3 ngày gắn bó… tớ không muốn giấu lòng mình thêm nữa.',
    promptText:
      'Lá bài cuối cùng của 3 ngày hẹn hò rồi. Trước khi mình lật ngửa kết quả, cậu có điều gì muốn nói thật với Minh không?',
    choices: [
      {
        id: 'bl7_c1',
        label: '“Thực ra… tớ không chỉ coi Minh là bạn đâu. Tớ thích cậu thật lòng.”',
        playerSpeakText: 'Thực ra… tớ không chỉ coi Minh là bạn đâu. Tớ thích cậu thật lòng.',
        affectionDelta: 18,
        playerBoardDelta: 0,
        partnerBoardDelta: 0,
        replyText:
          'Cậu… cuối cùng cũng chịu nói ra rồi hả… Tớ cũng thích cậu lâu lắm rồi, đồ ngốc ạ!',
        replyMood: 'shy',
      },
      {
        id: 'bl7_c2',
        label: '“Bất kể ai thắng, mấy ngày nay vẫn là khoảng thời gian tuyệt nhất của tớ với Minh.”',
        playerSpeakText: 'Bất kể ai thắng, mấy ngày nay vẫn là khoảng thời gian tuyệt nhất của tớ với Minh.',
        affectionDelta: 10,
        playerBoardDelta: 1,
        partnerBoardDelta: 0,
        replyText:
          'Tớ cũng thấy vậy! Nào, cùng lật bài xem ai đãi ai chầu đêm hôm nay nhé!',
        replyMood: 'happy',
      },
      {
        id: 'bl7_c3',
        label: '“Chơi cho xong thủ tục rồi về thôi, trễ rồi.”',
        playerSpeakText: 'Chơi cho xong thủ tục rồi về thôi, trễ rồi.',
        affectionDelta: -22,
        playerBoardDelta: 0,
        partnerBoardDelta: 1,
        angerStrike: true,
        triggerShake: true,
        replyText:
          'Hóa ra nãy giờ cậu chỉ ngồi cho có thủ tục thôi sao… Thôi vậy, chào cậu!',
        replyMood: 'angry',
      },
    ],
  },
];

export function getStoryTurns(characterId: CharacterId): DialogueTurn[] {
  return characterId === 'minh' ? MINH_TURNS : MAI_TURNS;
}

export function clampAffection(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function getInitialPhoneMessages(characterId: CharacterId): PhoneMessage[] {
  if (characterId === 'minh') {
    return [
      {
        id: 'init_minh_1',
        sender: 'partner',
        day: 1,
        text: 'Tớ tới quán cà phê trước rồi nè! Hôm nay trời mát, cậu tới nhớ đi cẩn thận nha.',
      },
      {
        id: 'init_minh_2',
        sender: 'player',
        day: 1,
        text: 'Tớ tới ngay đây! Nay đấu ván bài xong rồi dạo phố nhé Minh.',
      },
    ];
  }
  return [
    {
      id: 'init_mai_1',
      sender: 'partner',
      day: 1,
      text: 'Mai giữ sẵn bàn gần đèn dầu rồi nè! Hôm nay đừng có trễ hẹn với Mai đó nha!',
    },
    {
      id: 'init_mai_2',
      sender: 'player',
      day: 1,
      text: 'Anh đang vào quán rồi đây, tối nay vừa chơi bài vừa dạo phố nhé!',
    },
  ];
}

export function createInitialGameState(
  startPlaying = false,
  characterId: CharacterId = 'mai',
): GameState {
  const turns = getStoryTurns(characterId);
  const firstTurn = turns[0];
  return {
    characterId,
    phase: startPlaying ? 'playing' : 'title',
    location: 'cafe',
    day: firstTurn.dayNumber,
    maxDays: 3,
    money: 50,
    workShiftsToday: 0,
    cityDatesToday: 0,
    cityUnlockedToday: false,
    textsToday: 0,
    turnIndex: 0,
    totalTurns: turns.length,
    affection: 50,
    playerScore: 0,
    partnerScore: 0,
    cheatedCount: 0,
    angerStrikes: 0,
    coffeeUsed: 0,
    maxCoffeeUses: 3,
    cardsPlayedThisTurn: false,
    coffeeUsedThisTurn: false,
    awaitingNextTurn: false,
    currentMood: firstTurn.promptMood,
    moodSequence: [firstTurn.promptMood],
    playerLine: firstTurn.playerPromptLine,
    speakerText: firstTurn.promptText,
    phoneMessages: getInitialPhoneMessages(characterId),
    ending: null,
    lastEventBanner: null,
  };
}

export function evaluateEnding(state: GameState): EndingResult {
  const isMinh = state.characterId === 'minh';
  const partnerName = isMinh ? 'Minh' : 'Mai';

  if (state.affection <= 22 || state.angerStrikes >= 3) {
    return {
      id: 'bad',
      title: 'Bad Ending · Bàn Cờ Lạnh Lẽo',
      subtitle: `Chọc ${partnerName} tức giận bỏ về`,
      epilogueText: isMinh
        ? 'Sau 3 ngày nhiều hiểu lầm, Minh khẽ thở dài, thu lại áo khoác rồi bước ra khỏi quán cà phê trong im lặng…'
        : 'Sau 3 ngày giận dỗi chất chồng, Mai đập nhẹ xuống bàn, thu dọn túi xách rồi bước nhanh ra khỏi quán…',
      mood: 'angry',
    };
  }

  if (state.cheatedCount >= 1 && state.affection >= 35) {
    return {
      id: 'tsundere',
      title: isMinh
        ? 'Tsundere Ending · Hờn Dỗi Đáng Yêu'
        : 'Tsundere Ending · Hờn Dỗi Có Duyên',
      subtitle: 'Bị bắt quả tang ăn gian nhưng vẫn hẹn tuần sau',
      epilogueText: isMinh
        ? '“Lần này tớ tạm tha cho tội đánh lén đó nhé! Nhưng tuần sau cậu phải ra đây phục thù đàng hoàng, không được bùng đâu đấy!” — Minh khẽ cau mày nhưng khóe môi vẫn mỉm cười.'
        : '“Lần này Mai tạm tha tội ăn gian đó! Nhưng tuần sau anh phải ra đây phục thù đàng hoàng, không được phép trốn đâu đấy!” — Mai phồng má quay đi nhưng khóe môi vẫn khẽ cong lên.',
      mood: isMinh ? 'pouting' : 'pouting',
    };
  }

  if (state.affection >= 72 && state.playerScore >= state.partnerScore) {
    return {
      id: 'true',
      title: 'True Ending · Cả Ván Bài Lẫn Trái Tim',
      subtitle: isMinh
        ? 'Sau 3 ngày gắn bó, thắng cả ván cờ lẫn trái tim Minh'
        : 'Sau 3 ngày gắn bó, thắng cả ván cờ lẫn trái tim Mai',
      epilogueText: isMinh
        ? 'Minh đỏ ửng hai má dưới ánh đèn phố đêm, khẽ đan chặt tay bạn: “Ba ngày vừa qua tuyệt lắm… từ mai mình chính thức hẹn hò nhé?”'
        : 'Mai cười tít mắt, hai má ửng hồng dưới ánh đèn phố đêm, khẽ nắm tay bạn: “Anh vừa chơi giỏi vừa chiều Mai thế này… từ mai mình chính thức bên nhau nhé?”',
      mood: isMinh ? 'shy' : 'happy',
    };
  }

  if (state.affection >= 65 && state.playerScore < state.partnerScore) {
    return {
      id: 'sweet',
      title: isMinh
        ? 'Sweet Ending · Dịu Dàng Chạm Tim'
        : 'Sweet Ending · Chàng Trai Ga-Lăng',
      subtitle: 'Nhường phần thắng nhưng ghi điểm tuyệt đối',
      epilogueText: isMinh
        ? 'Dù trên bàn cờ Minh thắng sít sao, cậu ấy biết bạn đã cố tình nhường mình. Minh khẽ cười ấm áp: “Cảm ơn cậu vì 3 ngày ngọt ngào nhất tuần qua.”'
        : 'Dù trên bàn cờ Mai thắng sít sao, cô ấy vẫn biết bạn đã nhường mình ở những nước quyết định. Mai khẽ cười: “Cảm ơn anh vì 3 ngày ấm áp nhất tuần qua.”',
      mood: 'shy',
    };
  }

  if (state.playerScore >= state.partnerScore) {
    return {
      id: 'tsundere',
      title: 'Tsundere Ending · Món Nợ Ván Sau',
      subtitle: `Thắng ván cờ nhưng ${partnerName} còn hơi ấm ức`,
      epilogueText: isMinh
        ? '“Hừ, thắng có xíu mà mặt cậu vênh lên rồi kìa! Tuần sau tớ luyện lại rồi bắt cậu tái đấu từ đầu!” — Minh vừa cười vừa hẹn sẵn giờ gặp lại.'
        : '“Hừ, thắng có xíu mà mặt vênh lên rồi kìa! Tuần sau Mai luyện thêm rồi bắt anh tái đấu lại từ đầu!” — Mai khoanh tay hờn dỗi nhưng đã hẹn sẵn giờ gặp lại.',
      mood: isMinh ? 'happy' : 'pouting',
    };
  }

  return {
    id: 'sweet',
    title: 'Sweet Ending · Dư Vị Phố Đêm',
    subtitle: 'Ba ngày hẹn hò nhẹ nhàng đầy tiếng cười',
    epilogueText: isMinh
      ? 'Ván bài khép lại trong tiếng cười dịu dàng của Minh. Cậu ấy khẽ nắm tay bạn bước ra con phố đèn vàng ấm áp.'
      : 'Ván bài khép lại trong tiếng cười giòn tan của Mai. Cô ấy nắm tay bạn bước ra con phố đèn lồng rực rỡ.',
    mood: 'happy',
  };
}

export function applyDialogueChoice(
  state: GameState,
  choice: DialogueChoice,
): { nextState: GameState; triggerShake: boolean } {
  const nextAffection = clampAffection(state.affection + choice.affectionDelta);
  const nextCheated = state.cheatedCount + (choice.cheatFlag ? 1 : 0);
  const nextAnger = state.angerStrikes + (choice.angerStrike ? 1 : 0);
  const nextPlayerScore = state.playerScore + choice.playerBoardDelta;
  const nextPartnerScore = state.partnerScore + choice.partnerBoardDelta;

  const unlockedByChoice = Boolean(choice.unlocksCityWalk);
  const nextCityUnlocked = state.cityUnlockedToday || unlockedByChoice;

  const updated: GameState = {
    ...state,
    location: 'cafe',
    affection: nextAffection,
    playerScore: nextPlayerScore,
    partnerScore: nextPartnerScore,
    cheatedCount: nextCheated,
    angerStrikes: nextAnger,
    cityUnlockedToday: nextCityUnlocked,
    awaitingNextTurn: true,
    currentMood: choice.replyMood,
    moodSequence: [choice.replyMood],
    playerLine: choice.playerSpeakText,
    speakerText: choice.replyText,
    lastEventBanner: unlockedByChoice
      ? 'Đã mở khóa Dạo Phố Đêm!'
      : choice.affectionDelta >= 0
        ? `+${choice.affectionDelta}% Thân Mật`
        : `${choice.affectionDelta}% Thân Mật`,
  };

  if (updated.affection <= 0 || updated.angerStrikes >= 3) {
    const ending = evaluateEnding(updated);
    return {
      nextState: {
        ...updated,
        phase: 'gameover',
        awaitingNextTurn: false,
        currentMood: ending.mood,
        speakerText: ending.epilogueText,
        ending,
      },
      triggerShake: true,
    };
  }

  return {
    nextState: updated,
    triggerShake: Boolean(choice.triggerShake),
  };
}

export function advanceTurn(state: GameState): GameState {
  if (state.phase !== 'playing') return state;

  const turns = getStoryTurns(state.characterId);
  const nextIdx = state.turnIndex + 1;
  if (nextIdx >= state.totalTurns) {
    const ending = evaluateEnding(state);
    return {
      ...state,
      location: 'cafe',
      phase: 'gameover',
      awaitingNextTurn: false,
      currentMood: ending.mood,
      playerLine:
        state.characterId === 'minh'
          ? 'Ba ngày vừa qua thật sự rất đáng nhớ với tớ, Minh à.'
          : 'Ba ngày vừa qua thật sự rất đáng nhớ với anh, Mai à.',
      speakerText: ending.epilogueText,
      ending,
      lastEventBanner: ending.title,
    };
  }

  const nextTurn = turns[nextIdx];
  const dayChanged = nextTurn.dayNumber > state.day;

  const nextMessages = [...state.phoneMessages];
  if (dayChanged) {
    const morningText =
      state.characterId === 'minh'
        ? nextTurn.dayNumber === 2
          ? 'Chào 6:00 sáng ngày 2! Hôm nay cậu đi làm sớm rồi tối về nhà nhắn rủ tớ dạo phố hoặc qua quán chơi bài nha.'
          : 'Ngày hẹn thứ 3 rồi đó! Tối nay tớ có điều muốn nghe cậu trả lời thật lòng...'
        : nextTurn.dayNumber === 2
          ? 'Chào 6:00 sáng ngày mới nhé! Anh làm ca sáng kiếm Xu rồi ở nhà nhắn tin rủ Mai đi ăn vặt ngoài phố nha!'
          : 'Ngày thứ 3 rồi nè! Hôm nay mình phân thắng bại ván bài tây cuối cùng đó nha!';
    nextMessages.push({
      id: `day_${nextTurn.dayNumber}_auto`,
      sender: 'partner',
      day: nextTurn.dayNumber,
      text: morningText,
    });
  }

  return {
    ...state,
    location: 'cafe',
    day: nextTurn.dayNumber,
    workShiftsToday: dayChanged ? 0 : state.workShiftsToday,
    cityDatesToday: dayChanged ? 0 : state.cityDatesToday,
    cityUnlockedToday: dayChanged
      ? Boolean(nextTurn.unlocksCityWalk)
      : state.cityUnlockedToday || Boolean(nextTurn.unlocksCityWalk),
    textsToday: dayChanged ? 0 : state.textsToday,
    turnIndex: nextIdx,
    cardsPlayedThisTurn: false,
    coffeeUsedThisTurn: false,
    awaitingNextTurn: false,
    currentMood: nextTurn.promptMood,
    moodSequence: [nextTurn.promptMood],
    playerLine: nextTurn.playerPromptLine,
    speakerText: nextTurn.promptText,
    phoneMessages: nextMessages,
    lastEventBanner: dayChanged ? `Sang Ngày ${nextTurn.dayNumber}/3!` : null,
  };
}

export function resolveCardChallenge(
  state: GameState,
  rollSeed = Math.random(),
): { nextState: GameState; outcome: CardChallengeOutcome } {
  const isMinh = state.characterId === 'minh';
  const partnerName = isMinh ? 'Minh' : 'Mai';

  if (state.cardsPlayedThisTurn || state.phase !== 'playing') {
    return {
      nextState: state,
      outcome: {
        style: 'fair',
        affectionDelta: 0,
        playerDelta: 0,
        partnerDelta: 0,
        sequence: [state.currentMood],
        playerLine: 'Tới lượt chọn câu trả lời rồi đó.',
        partnerLine: `Lượt này mình đã đánh bài xong rồi, chọn câu thoại tiếp với ${partnerName} nhé!`,
        triggerShake: false,
        cheated: false,
      },
    };
  }

  let outcome: CardChallengeOutcome;
  if (rollSeed < 0.45) {
    outcome = {
      style: 'fair',
      affectionDelta: 4,
      playerDelta: 1,
      partnerDelta: 0,
      sequence: ['thinking', 'pick_card', 'surprised'],
      playerLine: isMinh
        ? 'Xem tớ đánh quân bài chặn ngay đường tiến của Minh nè!'
        : 'Xem anh đánh quân bài khóa góc của Mai nè!',
      partnerLine: isMinh
        ? 'Ơ kìa! Nước này hiểm thật đấy… cậu tính trước tớ một bước luôn rồi!'
        : 'Á! Nước này hiểm ghê nha… Mai không ngờ anh giữ lá bài đó luôn!',
      triggerShake: false,
      cheated: false,
    };
  } else if (rollSeed < 0.82) {
    outcome = {
      style: 'gentle',
      affectionDelta: 3,
      playerDelta: 0,
      partnerDelta: 1,
      sequence: isMinh ? ['thinking', 'pick_card', 'smug'] : ['thinking', 'pick_card', 'smug'],
      playerLine: isMinh
        ? 'Tớ thử tung lá bài thăm dò này, Minh đỡ được không?'
        : 'Anh đánh lá bài thăm dò này, Mai tính đối phó sao đây?',
      partnerLine: isMinh
        ? 'Haha, tớ đoán đúng bài cậu rồi nhé! Ghi thêm một điểm cho Minh nha!'
        : 'Hí hí, Mai bắt bài anh từ nãy rồi nhé! Bàn này Mai dẫn điểm!',
      triggerShake: false,
      cheated: false,
    };
  } else {
    outcome = {
      style: 'bluff',
      affectionDelta: -6,
      playerDelta: 1,
      partnerDelta: 0,
      sequence: ['thinking', 'angry'],
      playerLine: isMinh
        ? 'Khoan, tớ đổi lại quân bài này đánh cho kịch tính nhé Minh!'
        : 'À khoan, anh rút lại đặt quân khác cho vui nhé Mai!',
      partnerLine: isMinh
        ? 'Này! Đặt xuống bàn rồi sao lại rút lại thế?! Chơi đàng hoàng đi chứ!'
        : 'Này!! Đặt xuống bàn rồi mà còn lật lọng hả?! Đánh đàng hoàng đi chứ!',
      triggerShake: true,
      cheated: true,
    };
  }

  const nextState: GameState = {
    ...state,
    location: 'cafe',
    affection: clampAffection(state.affection + outcome.affectionDelta),
    playerScore: state.playerScore + outcome.playerDelta,
    partnerScore: state.partnerScore + outcome.partnerDelta,
    cheatedCount: state.cheatedCount + (outcome.cheated ? 1 : 0),
    cardsPlayedThisTurn: true,
    currentMood: outcome.sequence[outcome.sequence.length - 1],
    moodSequence: outcome.sequence,
    playerLine: outcome.playerLine,
    speakerText: outcome.partnerLine,
    lastEventBanner:
      outcome.playerDelta > 0
        ? 'Bạn ăn 1 nước bài!'
        : outcome.partnerDelta > 0
          ? `${partnerName} phản đòn ghi điểm!`
          : null,
  };

  return { nextState, outcome };
}

export function resolveCoffeeInvite(state: GameState): {
  nextState: GameState;
  accepted: boolean;
} {
  if (
    state.phase !== 'playing' ||
    state.coffeeUsedThisTurn ||
    state.coffeeUsed >= state.maxCoffeeUses
  ) {
    return { nextState: state, accepted: false };
  }

  const isMinh = state.characterId === 'minh';
  const boost = 6;
  const nextMood: MoodState = state.affection >= 65 ? 'shy' : 'happy';

  const playerLines = isMinh
    ? [
        'Cà phê còn nóng hổi đấy, Minh nhấp một ngụm cho ấm người nhé!',
        'Nghỉ tay xíu đi Minh, uống thêm ngụm cà phê ấm cho đỡ căng thẳng ván bài.',
        'Ly cà phê vẫn còn thơm lừng nè, tớ đẩy sát sang cho Minh uống cùng nhé!',
      ]
    : [
        'Cà phê nóng mới pha thơm lắm, Mai uống thử một ngụm xem sao?',
        'Nghỉ tay một nhịp nhé, Mai nhấp thêm ngụm cà phê ấm cho đỡ mỏi mắt nè.',
        'Ly cà phê vẫn còn ấm đó, anh đẩy qua cho Mai uống cho tỉnh táo nhé!',
      ];

  const partnerLines = isMinh
    ? [
        'Cảm ơn cậu nha… Cà phê ấm dịu thật, uống vào thấy dễ chịu hẳn luôn!',
        'Cậu để ý từng chút một thế này… làm tớ thấy ấm lòng hơn cả ly cà phê luôn đó.',
        'Cậu chu đáo thật đấy… Ngồi uống cà phê với cậu thế này tớ chẳng muốn về chút nào.',
      ]
    : [
        'Ưm… mùi cà phê thơm dịu thật đấy! Cảm ơn anh, ấm hết cả người luôn!',
        'Anh để ý kỹ ghê… uống chung thế này thấy buổi tối nay ngọt hơn hẳn đó.',
        'Ly cuối vẫn ấm ghê! Anh chu đáo thế này thì Mai biết làm sao từ chối buổi sau đây?',
      ];

  const idx = Math.min(state.coffeeUsed, 2);

  return {
    accepted: true,
    nextState: {
      ...state,
      location: 'cafe',
      affection: clampAffection(state.affection + boost),
      coffeeUsed: state.coffeeUsed + 1,
      coffeeUsedThisTurn: true,
      currentMood: nextMood,
      moodSequence: ['coffee', nextMood],
      playerLine: playerLines[idx],
      speakerText: partnerLines[idx],
      lastEventBanner: '+6% Cà phê ấm áp',
    },
  };
}

export function resolveWorkShift(
  state: GameState,
  shiftKind: 'espresso' | 'counter' | 'rush',
): { nextState: GameState; worked: boolean } {
  if (state.phase !== 'playing' || state.workShiftsToday >= 2) {
    return { nextState: state, worked: false };
  }

  const isMinh = state.characterId === 'minh';
  const partnerName = isMinh ? 'Minh' : 'Mai';

  const rewards = {
    espresso: {
      pay: 35,
      playerLine: '06:00 mở cửa đón bình minh, xay & pha mẻ Espresso đầu tiên (+35 Xu)!',
      partnerLine: `Dậy từ 6:00 sáng pha cà phê giỏi quá! Lát ${partnerName} qua thưởng trà nóng nha.`,
    },
    counter: {
      pay: 50,
      playerLine: '06:30 đánh sữa rót Latte Art và chốt đơn quầy sáng gọn gàng (+50 Xu)!',
      partnerLine: `Chăm chỉ từ sáng sớm luôn! ${partnerName} nhớ giữ sức để tối còn đi dạo phố đấy.`,
    },
    rush: {
      pay: 65,
      playerLine: '07:00 xếp bánh croissant & tính tiền ca cao điểm sáng thu về hẳn 65 Xu!',
      partnerLine: `Đỉnh ghê! Xong ca sáng rồi thì về nhà nhắn tin cho ${partnerName} hẹn tối nay nha!`,
    },
  }[shiftKind];

  return {
    worked: true,
    nextState: {
      ...state,
      location: 'work',
      money: state.money + rewards.pay,
      workShiftsToday: state.workShiftsToday + 1,
      playerLine: rewards.playerLine,
      speakerText: rewards.partnerLine,
      lastEventBanner: `Ca 6:00 · +${rewards.pay} Xu`,
    },
  };
}

export function canEnterCity(state: GameState): boolean {
  return state.cityUnlockedToday;
}

export function resolveCityActivity(
  state: GameState,
  activity: 'stroll' | 'snack' | 'gift',
): { nextState: GameState; ok: boolean; reason?: string } {
  if (state.phase !== 'playing') {
    return { nextState: state, ok: false };
  }
  if (!state.cityUnlockedToday) {
    const partnerName = state.characterId === 'minh' ? 'Minh' : 'Mai';
    return {
      nextState: state,
      ok: false,
      reason: `Phải về Ở Nhà nhắn tin hẹn hoặc đợi ${partnerName} rủ trong quán cà phê mới đi dạo phố được nhé!`,
    };
  }
  if (state.cityDatesToday >= 2) {
    return {
      nextState: state,
      ok: false,
      reason: 'Hôm nay đã dạo phố 2 lần rồi, sang ngày tiếp theo lại hẹn tiếp nhé!',
    };
  }

  const costs = { stroll: 0, snack: 25, gift: 45 } as const;
  const cost = costs[activity];
  if (state.money < cost) {
    return {
      nextState: state,
      ok: false,
      reason: `Cần ${cost} Xu (bạn đang có ${state.money} Xu). Hãy qua ca Làm 6:00 để kiếm thêm Xu nhé!`,
    };
  }

  const isMinh = state.characterId === 'minh';
  const map = isMinh
    ? {
        stroll: {
          boost: 5,
          mood: 'shy' as MoodState,
          playerLine: 'Đường phố lên đèn đẹp quá… Minh cho tớ nắm tay cậu đi dạo một đoạn nhé.',
          partnerLine:
            'Tay cậu ấm ghê… Đi bộ dưới hàng đèn lồng với cậu thế này tớ thích lắm.',
          banner: '+5% Nắm tay dạo phố',
        },
        snack: {
          boost: 10,
          mood: 'happy' as MoodState,
          playerLine: 'Mua hai phần xiên nướng nóng với trà đào rồi đây, Minh ăn thử xem vừa miệng không!',
          partnerLine:
            'Ưm, nóng hổi thơm phức luôn! Cảm ơn cậu nha, đi dạo ăn vặt với cậu đúng là số một!',
          banner: '-25 Xu · +10% Ăn vặt phố đêm',
        },
        gift: {
          boost: 15,
          mood: 'shy' as MoodState,
          playerLine: 'Tớ mua tặng Minh chiếc móc khóa đôi với bánh ngọt ở tiệm góc phố nè.',
          partnerLine:
            'Ơ… tặng thật hả?! Tớ sẽ móc ngay lên cặp mỗi lần tụi mình đi hẹn hò luôn đó!',
          banner: '-45 Xu · +15% Quà kỷ niệm',
        },
      }
    : {
        stroll: {
          boost: 5,
          mood: 'shy' as MoodState,
          playerLine: 'Phố đêm gió mát ghê, để anh nắm tay Mai đi dạo chậm chậm một vòng nhé.',
          partnerLine:
            'Hì… tay anh ấm thật đấy. Đi dạo dưới ánh đèn thế này chẳng muốn về chút nào!',
          banner: '+5% Nắm tay dạo phố',
        },
        snack: {
          boost: 10,
          mood: 'happy' as MoodState,
          playerLine: 'Anh mua xiên chiên nóng giòn với trà ấm cho Mai vừa đi vừa ăn nè!',
          partnerLine:
            'Ngon xỉu luôn! Anh chiều Mai quá rồi đấy, lần sau lại dắt Mai ra đây ăn tiếp nha!',
          banner: '-25 Xu · +10% Ăn vặt phố đêm',
        },
        gift: {
          boost: 15,
          mood: 'shy' as MoodState,
          playerLine: 'Anh ghé tiệm bánh mua cho Mai hộp bánh mật ong với chiếc kẹp tóc nhỏ nè.',
          partnerLine:
            'Trời ơi dễ thương quá đi! Anh tinh tế thế này làm tim Mai rung rinh thật rồi đó…',
          banner: '-45 Xu · +15% Quà ngọt ngào',
        },
      };

  const chosen = map[activity];

  return {
    ok: true,
    nextState: {
      ...state,
      location: 'city',
      money: state.money - cost,
      cityDatesToday: state.cityDatesToday + 1,
      affection: clampAffection(state.affection + chosen.boost),
      currentMood: chosen.mood,
      moodSequence: [chosen.mood],
      playerLine: chosen.playerLine,
      speakerText: chosen.partnerLine,
      lastEventBanner: chosen.banner,
    },
  };
}

export function getPhoneReplyOptions(state: GameState): PhoneReplyOption[] {
  const isMinh = state.characterId === 'minh';
  if (isMinh) {
    if (state.day === 2) {
      return [
        {
          id: 'txt_date_d2',
          playerText: 'Ở nhà nhắn cho Minh nè: tối nay mình nắm tay dạo phố ăn xiên nướng nhé?',
          partnerReply: 'Chốt liền!! Tớ thay áo chờ sẵn ở đầu phố đèn lồng luôn đây!',
          affectionDelta: 6,
          mood: 'shy',
          unlocksCityWalk: true,
        },
        {
          id: 'txt_work_d2',
          playerText: 'Tớ mới làm ca sáng 6:00 xong, giờ nghỉ xíu rồi tối ra đấu bài tiếp nhé Minh.',
          partnerReply: 'Cậu chịu khó ghê! Nhớ ngủ bù một chút rồi tối mình đánh ván Tiến Lên nha.',
          affectionDelta: 4,
          mood: 'happy',
        },
        {
          id: 'txt_tease_d2',
          playerText: 'Minh coi chừng nha, tối nay tớ luyện bài tây giữ sẵn Tứ quý chặt Heo đấy!',
          partnerReply: 'Ối, hù tớ hả? Đợi đấy, tối nay xem ai chặt được ai trước!',
          affectionDelta: 3,
          mood: 'smug',
        },
      ];
    }
    if (state.day >= 3) {
      return [
        {
          id: 'txt_date_d3',
          playerText: 'Đêm cuối chuỗi hẹn rồi… Minh cho tớ hẹn cậu đi dạo phố ngắm đèn lồng nha?',
          partnerReply: 'Tớ đợi cậu nhắn câu này suốt từ sáng luôn đó… Nhớ nắm tay tớ nha!',
          affectionDelta: 7,
          mood: 'shy',
          unlocksCityWalk: true,
        },
        {
          id: 'txt_care_d3',
          playerText: 'Chỉ muốn nhắn là ba ngày qua gặp Minh mỗi tối là điều tớ mong nhất.',
          partnerReply: 'Cậu mà cứ ngọt thế này… tối nay tớ không giấu nổi nụ cười đâu đấy.',
          affectionDelta: 5,
          mood: 'happy',
        },
        {
          id: 'txt_card_d3',
          playerText: 'Hẹn Minh 19:00 ở quán quen, hôm nay làm ván bài tây quyết định nha!',
          partnerReply: 'Ok luôn! Tớ tới quán giữ bàn đèn dầu sẵn chờ cậu rồi nè.',
          affectionDelta: 4,
          mood: 'smug',
        },
      ];
    }
    return [
      {
        id: 'txt_date_d1',
        playerText: 'Tớ đang ở nhà nè, tối nay xong ván cờ mình nắm tay dạo phố đêm ăn vặt nhé Minh?',
        partnerReply: 'Hả… đi dạo phố cùng cậu á?! Ừm… tớ đồng ý ngay luôn! Hẹn tối nay nha!',
        affectionDelta: 6,
        mood: 'shy',
        unlocksCityWalk: true,
      },
      {
        id: 'txt_food_d1',
        playerText: 'Minh thích ăn xiên nướng hay trà đào ngoài phố để tớ làm ca 6:00 kiếm Xu khao?',
        partnerReply: 'Gì cũng được miễn là đi chung với cậu! Tớ thích trà đào với xiên nướng lắm.',
        affectionDelta: 4,
        mood: 'happy',
      },
      {
        id: 'txt_tease_d1',
        playerText: 'Chuẩn bị tinh thần đi, ván bài tây tối nay tớ không nhường Minh đâu đấy!',
        partnerReply: 'Haha, gớm chưa kìa! Ra quán đấu thử xem ai bắt bài ai nhé!',
        affectionDelta: 3,
        mood: 'smug',
      },
    ];
  }

  if (state.day === 2) {
    return [
      {
        id: 'txt_date_mai_d2',
        playerText: 'Ở nhà nhắn rủ Mai nè: tối nay cho anh nắm tay dạo phố ăn xiên nướng nhé?',
        partnerReply: 'Chốt đơn ngay và luôn! Mở lịch Dạo Phố tối nay chờ anh rồi đó nha!',
        affectionDelta: 6,
        mood: 'shy',
        unlocksCityWalk: true,
      },
      {
        id: 'txt_work_mai_d2',
        playerText: 'Anh vừa làm xong ca sáng 6:00, đang nhớ nụ cười của Mai quá nè.',
        partnerReply: 'Úi, đi làm từ 6:00 mà vẫn nhớ nhắn cho Mai luôn! Thương ghê á!',
        affectionDelta: 5,
        mood: 'happy',
      },
      {
        id: 'txt_tease_mai_d2',
        playerText: 'Tối nay chơi Tiến Lên cẩn thận bị anh chặt Heo bằng Tứ quý đó Mai!',
        partnerReply: 'Xì! Mai cũng giữ bài đẹp lắm nha, để xem tối nay ai phải mời trà!',
        affectionDelta: 3,
        mood: 'smug',
      },
    ];
  }
  if (state.day >= 3) {
    return [
      {
        id: 'txt_date_mai_d3',
        playerText: 'Tối ngày thứ 3 rồi… Mai đi dạo phố đêm nắm tay cùng anh một vòng nha?',
        partnerReply: 'Anh rủ thế này thì Mai sao từ chối nổi… Hẹn gặp anh ở phố đèn lồng nha!',
        affectionDelta: 7,
        mood: 'shy',
        unlocksCityWalk: true,
      },
      {
        id: 'txt_care_mai_d3',
        playerText: 'Ba ngày vừa qua ngày nào gặp Mai anh cũng thấy vui hơn hẳn.',
        partnerReply: 'Mai cũng vậy đó… Tối nay nhớ nói mấy câu ngọt thế này trước mặt Mai nha!',
        affectionDelta: 5,
        mood: 'happy',
      },
      {
        id: 'txt_card_mai_d3',
        playerText: 'Hẹn Mai 19:00 tại quán cũ, đánh ván bài tây cuối thật đẹp nhé!',
        partnerReply: 'Ok anh! Mai pha sẵn tinh thần thắng lớn đây rồi!',
        affectionDelta: 4,
        mood: 'smug',
      },
    ];
  }

  return [
    {
      id: 'txt_date_mai_d1',
      playerText: 'Anh đang ở nhà nè, tối nay chơi bài xong mình nắm tay dạo phố ăn vặt nhé Mai?',
      partnerReply: 'Ối, rủ đi dạo phố luôn hả?! Mai đồng ý hai tay luôn! Đã chốt lịch đi chơi nha!',
      affectionDelta: 6,
      mood: 'shy',
      unlocksCityWalk: true,
    },
    {
      id: 'txt_food_mai_d1',
      playerText: 'Tối nay Mai muốn ăn món gì ngoài phố để anh làm ca sáng 6:00 kiếm Xu khao nào?',
      partnerReply: 'Hí hí, anh khao xiên chiên nóng với bánh ngọt là Mai vui cả tuần luôn!',
      affectionDelta: 4,
      mood: 'happy',
    },
    {
      id: 'txt_tease_mai_d1',
      playerText: 'Luyện bài tây kỹ chưa Mai, ván sau anh đánh hết sức đấy nhé!',
      partnerReply: 'Xì, Mai chấp anh trước một nước luôn đó! Mau ra quán đi!',
      affectionDelta: 3,
      mood: 'smug',
    },
  ];
}

export function resolvePhoneTextReply(
  state: GameState,
  option: PhoneReplyOption,
): { nextState: GameState; sent: boolean; reason?: string } {
  if (state.phase !== 'playing') {
    return { nextState: state, sent: false };
  }
  if (state.location !== 'home') {
    return {
      nextState: state,
      sent: false,
      reason: 'Bạn cần về Ở Nhà mới cầm điện thoại nhắn tin hẹn đi chơi được nhé!',
    };
  }
  if (state.textsToday >= 2) {
    return {
      nextState: state,
      sent: false,
      reason: 'Hôm nay đã nhắn đủ 2 lượt tin rồi, sang ngày mới nhắn tiếp nhé!',
    };
  }

  const nextIdBase = state.phoneMessages.length + 1;
  const newMsgs: PhoneMessage[] = [
    ...state.phoneMessages,
    {
      id: `p_${nextIdBase}`,
      sender: 'player',
      day: state.day,
      text: option.playerText,
    },
    {
      id: `r_${nextIdBase + 1}`,
      sender: 'partner',
      day: state.day,
      text: option.partnerReply,
    },
  ];

  const unlockedCity = Boolean(option.unlocksCityWalk) || state.cityUnlockedToday;

  return {
    sent: true,
    nextState: {
      ...state,
      textsToday: state.textsToday + 1,
      cityUnlockedToday: unlockedCity,
      affection: clampAffection(state.affection + option.affectionDelta),
      currentMood: option.mood,
      moodSequence: [option.mood],
      playerLine: `(Tin nhắn tại nhà) ${option.playerText}`,
      speakerText: option.partnerReply,
      phoneMessages: newMsgs,
      lastEventBanner: option.unlocksCityWalk
        ? 'Đã hẹn Dạo Phố Đêm!'
        : `+${option.affectionDelta}% Nhắn tin`,
    },
  };
}

export function applyVietnameseCardMatchResult(
  state: GameState,
  playerWon: boolean,
  customNote?: string,
): GameState {
  if (state.phase !== 'playing') return state;
  const isMinh = state.characterId === 'minh';
  const partnerName = isMinh ? 'Minh' : 'Mai';

  if (playerWon) {
    return {
      ...state,
      playerScore: state.playerScore + 1,
      money: state.money + 15,
      affection: clampAffection(state.affection + 6),
      cardsPlayedThisTurn: true,
      currentMood: 'surprised',
      moodSequence: ['thinking', 'pick_card', 'surprised'],
      playerLine:
        customNote ??
        `Hết bài rồi! Ván bài tây này phần thắng thuộc về mình, nhận 15 Xu thưởng nhé ${partnerName}!`,
      speakerText: isMinh
        ? 'Á! Cậu về nhất gọn quá luôn! Tớ thua tâm phục khẩu phục, cộng cậu 15 Xu thưởng nè!'
        : 'Trời ơi! Anh về nhất mượt quá vậy?! Mai chịu thua luôn đó, thưởng anh 15 Xu nè!',
      lastEventBanner: 'Thắng Bài Tây! +15 Xu',
    };
  }

  return {
    ...state,
    partnerScore: state.partnerScore + 1,
    affection: clampAffection(state.affection + 5),
    cardsPlayedThisTurn: true,
    currentMood: 'smug',
    moodSequence: ['thinking', 'pick_card', 'smug'],
    playerLine:
      customNote ??
      `${partnerName} đánh bài tây hay quá, ván này mình nhường điểm rồi đó!`,
    speakerText: isMinh
      ? 'Hehe! Tớ hết bài trước rồi nhé! Đánh với cậu vui cực, ván sau cậu phục thù nha!'
      : 'Hí hí! Mai về nhất rồi nhé! Không dễ thắng được Mai đâu nha!',
    lastEventBanner: `${partnerName} thắng ván bài!`,
  };
}
