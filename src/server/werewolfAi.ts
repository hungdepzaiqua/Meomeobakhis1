import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  ChatMessage,
  NightActionChoices,
  Player,
  RoleId,
} from '../game/werewolfTypes';

const MODEL_NAME = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY chưa được cấu hình trên máy chủ.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function summarizePlayersForPrompt(players: Player[]): string {
  return players
    .map((p) => {
      const status = p.alive ? 'CÒN SỐNG' : `ĐÃ CHẾT (${p.eliminatedBy ?? 'UNKNOWN'}, ngày ${p.eliminatedOnDay ?? '?'})`;
      const claim = p.claimedRole ? `, tự nhận vai: ${p.claimedRole}` : '';
      return `- [${p.id}] ${p.name} (${p.isHuman ? 'Người chơi thật' : 'AI - ' + p.archetype}) | ${status}${claim}`;
    })
    .join('\n');
}

function summarizeTranscript(messages: ChatMessage[], limit = 18): string {
  return messages
    .slice(-limit)
    .map((m) => `[Ngày ${m.day} · ${m.phase}] ${m.senderName}: ${m.text}`)
    .join('\n');
}

export async function generateAiNightActions(payload: {
  day: number;
  players: Player[];
  messages: ChatMessage[];
  lastGuardedId: string | null;
  witchSaveAvailable: boolean;
  witchPoisonAvailable: boolean;
  seerKnownChecks: Array<{ targetId: string; isWerewolf: boolean }>;
  humanNightBiteTargetId?: string | null; // if human is a werewolf and already voted/picked
}): Promise<NightActionChoices> {
  const ai = getAiClient();
  const alivePlayers = payload.players.filter((p) => p.alive);
  const aliveIds = alivePlayers.map((p) => p.id);

  const aiWolves = alivePlayers.filter((p) => !p.isHuman && p.role === 'WEREWOLF');
  const aiSeer = alivePlayers.find((p) => !p.isHuman && p.role === 'SEER');
  const aiGuard = alivePlayers.find((p) => !p.isHuman && p.role === 'GUARD');
  const aiWitch = alivePlayers.find((p) => !p.isHuman && p.role === 'WITCH');

  const prompt = `
Bạn là bộ não chiến thuật điều khiển các vai trò AI vào BAN ĐÊM thứ ${payload.day} trong game Ma Sói (Werewolf).
Hãy đưa ra quyết định thông minh như những cao thủ Ma Sói thật sự.

DANH SÁCH NGƯỜI CHƠI:
${summarizePlayersForPrompt(payload.players)}

DIỄN BIẾN GẦN ĐÂY:
${summarizeTranscript(payload.messages, 16) || '(Đêm đầu tiên, chưa có thảo luận ban ngày)'}

CHI TIẾT VAI TRÒ AI CÒN SỐNG CẦN HÀNH ĐỘNG:
1. PHE MA SÓI (${aiWolves.length > 0 ? aiWolves.map((w) => `${w.name} [${w.id}]`).join(', ') : 'Không có AI Sói cần chọn'}):
   - Toàn bộ thành viên phe Sói (gồm cả người thật nếu có): ${payload.players.filter((p) => p.role === 'WEREWOLF').map((w) => `${w.name} [${w.id}] (${w.alive ? 'sống' : 'chết'})`).join(', ')}
   - ${payload.humanNightBiteTargetId ? `Người chơi Ma Sói thật đã chọn cắn: ${payload.humanNightBiteTargetId}` : 'Hãy chọn 1 người phe Dân còn sống làm mục tiêu cắn tối ưu (ưu tiên người tự nhận Tiên Tri/Phù Thủy/Bảo Vệ hoặc người phân tích sắc bén, tránh người dễ bị Bảo Vệ che chắn nếu có thể).'}
2. TIÊN TRI AI: ${aiSeer ? `${aiSeer.name} [${aiSeer.id}]. Đã soi trước đó: ${JSON.stringify(payload.seerKnownChecks)}. Chọn 1 người chưa soi còn sống đáng nghi nhất.` : 'Không có AI Tiên Tri.'}
3. BẢO VỆ AI: ${aiGuard ? `${aiGuard.name} [${aiGuard.id}]. Đêm trước đã bảo vệ: ${payload.lastGuardedId ?? 'không có'}. BẮT BUỘC chọn mục tiêu KHÁC ${payload.lastGuardedId ?? 'không có'} (ưu tiên Tiên Tri lộ mặt, người có ích, hoặc bản thân).` : 'Không có AI Bảo Vệ.'}
4. PHÙ THỦY AI: ${aiWitch ? `${aiWitch.name} [${aiWitch.id}]. Bình Cứu còn: ${payload.witchSaveAvailable}. Bình Độc còn: ${payload.witchPoisonAvailable}. Đêm đầu thường cân nhắc cứu nếu là người quan trọng; chỉ dùng bình Độc từ đêm 2 trở đi nếu rất chắc chắn ai là Sói.` : 'Không có AI Phù Thủy.'}

ID hợp lệ còn sống: ${aliveIds.join(', ')}.
Trả về JSON đúng schema. Dùng null hoặc "" nếu vai trò đó không thuộc AI.
`.trim();

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          wolfTargetId: { type: Type.STRING, description: 'ID mục tiêu Ma Sói cắn' },
          wolfReason: { type: Type.STRING, description: 'Lý do ngắn gọn nội bộ bầy Sói (tiếng Việt)' },
          seerTargetId: { type: Type.STRING, description: 'ID mục tiêu Tiên Tri AI soi (hoặc rỗng)' },
          guardTargetId: { type: Type.STRING, description: 'ID mục tiêu Bảo Vệ AI bảo vệ (hoặc rỗng)' },
          witchSave: { type: Type.BOOLEAN, description: 'Phù Thủy AI có dùng bình cứu không' },
          witchPoisonTargetId: { type: Type.STRING, description: 'ID mục tiêu Phù Thủy AI đầu độc (hoặc rỗng)' },
        },
        required: ['wolfTargetId', 'wolfReason', 'seerTargetId', 'guardTargetId', 'witchSave', 'witchPoisonTargetId'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    wolfTargetId?: string;
    wolfReason?: string;
    seerTargetId?: string;
    guardTargetId?: string;
    witchSave?: boolean;
    witchPoisonTargetId?: string;
  };

  return {
    wolfTargetId: payload.humanNightBiteTargetId || parsed.wolfTargetId || null,
    wolfReason: parsed.wolfReason || '',
    seerTargetId: aiSeer ? (parsed.seerTargetId || null) : null,
    guardTargetId: aiGuard ? (parsed.guardTargetId || null) : null,
    witchSave: aiWitch ? Boolean(parsed.witchSave) : false,
    witchPoisonTargetId: aiWitch ? (parsed.witchPoisonTargetId || null) : null,
  };
}

export async function generateAiDiscussionTurn(payload: {
  day: number;
  players: Player[];
  messages: ChatMessage[];
  speakerIds: string[];
  seerKnownChecks: Array<{ targetId: string; isWerewolf: boolean }>;
  guardHistory: Array<{ day: number; targetId: string | null }>;
  witchEvents: string[];
  humanJustSpoke?: string;
}): Promise<
  Array<{
    playerId: string;
    message: string;
    suspectTargetId: string | null;
    claimedRole: RoleId | null;
  }>
> {
  const ai = getAiClient();
  const speakers = payload.speakerIds
    .map((id) => payload.players.find((p) => p.id === id && p.alive && !p.isHuman))
    .filter((p): p is Player => Boolean(p));

  if (speakers.length === 0) return [];

  const speakerBriefs = speakers
    .map((s) => {
      let secretInfo = `Vai trò thật: ${s.role} (Phe ${s.team === 'WEREWOLVES' ? 'Ma Sói' : 'Dân Làng'}).`;
      if (s.role === 'WEREWOLF') {
        const pack = payload.players
          .filter((p) => p.role === 'WEREWOLF' && p.id !== s.id)
          .map((p) => `${p.name} [${p.id}] (${p.alive ? 'sống' : 'chết'})`)
          .join(', ');
        secretInfo += ` Đồng bọn Sói: ${pack || 'chỉ còn mình bạn'}. Hãy diễn thật tự nhiên như dân làng: phản biện hợp lý, có thể nghi ngờ người phe Dân hoặc phản bác cáo buộc; nếu bị dồn vào chân tường hoặc muốn phá thế Tiên Tri thật, có thể cân nhắc giả danh (fake claim) hoặc bỏ đồng bọn đã lộ.`;
      } else if (s.role === 'SEER') {
        secretInfo += ` Kết quả đã soi: ${payload.seerKnownChecks.map((c) => {
          const t = payload.players.find((p) => p.id === c.targetId);
          return `${t?.name ?? c.targetId} [${c.targetId}] = ${c.isWerewolf ? 'MA SÓI' : 'NGƯỜI TỐT'}`;
        }).join('; ') || 'chưa có'}. Nếu đã soi ra Sói hoặc bị nghi oan nặng, hãy mạnh dạn công khai vai Tiên Tri và kết quả soi để dẫn dắt làng!`;
      } else if (s.role === 'GUARD') {
        secretInfo += ` Lịch sử bảo vệ: ${JSON.stringify(payload.guardHistory)}. Giữ kín vai trò trừ khi thật sự cần thiết để chứng minh đêm cứu người.`;
      } else if (s.role === 'WITCH') {
        secretInfo += ` Ghi chú Phù Thủy: ${payload.witchEvents.join('; ') || 'chưa dùng thuốc'}.`;
      }
      return `
NGƯỜI NÓI [${s.id}] ${s.name}:
- Tính cách: ${s.archetype} — ${s.speakingStyle}
- Bí mật: ${secretInfo}`;
    })
    .join('\n');

  const prompt = `
Bạn đang nhập vai nhiều người chơi AI trong bàn Ma Sói 2D vào BAN NGÀY thứ ${payload.day} (giai đoạn Thảo luận).
Hãy viết lời thoại tiếng Việt TỰ NHIÊN, ĐỜI THƯỜNG, SẮC SẢO như người thật đang ngồi chơi Ma Sói cùng bạn bè (không dùng văn phong robot hay liệt kê dài dòng, mỗi người chỉ nói 1-3 câu ngắn gọn, có cảm xúc, biết gọi tên nhau, bắt bẻ chi tiết thật trong lịch sử).

DANH SÁCH NGƯỜI CHƠI TRONG BÀN:
${summarizePlayersForPrompt(payload.players)}

NHẬT KÝ SỰ KIỆN & HỘI THOẠI GẦN ĐÂY:
${summarizeTranscript(payload.messages, 20)}

${payload.humanJustSpoke ? `NGƯỜI CHƠI THẬT VỪA NÓI: "${payload.humanJustSpoke}"\nHãy để các AI tiếp theo PHẢN ỨNG TRỰC TIẾP với câu nói này (đồng tình, chất vấn, phản bác, hoặc soi logic) nếu hợp tình huống!` : ''}

CÁC AI LẦN LƯỢT PHÁT BIỂU (theo đúng thứ tự dưới đây):
${speakerBriefs}

YÊU CẦU ĐẦU RA JSON:
- speeches: mảng đúng ${speakers.length} phần tử theo thứ tự speakerIds.
- playerId: ID của người nói.
- message: Lời thoại tiếng Việt tự nhiên (1-3 câu, <= 55 từ), xưng hô tự nhiên ("mình", "tôi", "ông/bà", tên nhân vật).
- suspectTargetId: ID người mà AI này đang nghi ngờ nhất lúc này (hoặc "" nếu chưa nghi ai).
- claimedRole: Nếu AI quyết định tự nhận (hoặc giả danh) một vai trò ngay trong câu này ("WEREWOLF" không bao giờ nhận trừ khi trượt, thường là "SEER", "GUARD", "WITCH", "HUNTER", "VILLAGER"), ghi tên RoleId; nếu không nhận vai thì để "".
`.trim();

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          speeches: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                playerId: { type: Type.STRING },
                message: { type: Type.STRING },
                suspectTargetId: { type: Type.STRING },
                claimedRole: { type: Type.STRING },
              },
              required: ['playerId', 'message', 'suspectTargetId', 'claimedRole'],
            },
          },
        },
        required: ['speeches'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    speeches?: Array<{
      playerId: string;
      message: string;
      suspectTargetId: string;
      claimedRole: string;
    }>;
  };

  const validRoles: RoleId[] = ['WEREWOLF', 'SEER', 'GUARD', 'WITCH', 'HUNTER', 'VILLAGER'];
  const aliveIds = new Set(payload.players.filter((p) => p.alive).map((p) => p.id));

  return (parsed.speeches ?? []).map((item) => ({
    playerId: item.playerId,
    message: item.message.trim(),
    suspectTargetId: aliveIds.has(item.suspectTargetId) ? item.suspectTargetId : null,
    claimedRole: validRoles.includes(item.claimedRole as RoleId)
      ? (item.claimedRole as RoleId)
      : null,
  }));
}

export async function generateAiVotes(payload: {
  day: number;
  players: Player[];
  messages: ChatMessage[];
  seerKnownChecks: Array<{ targetId: string; isWerewolf: boolean }>;
}): Promise<Array<{ playerId: string; targetId: string; reason: string }>> {
  const ai = getAiClient();
  const aliveAis = payload.players.filter((p) => p.alive && !p.isHuman);
  const aliveIds = payload.players.filter((p) => p.alive).map((p) => p.id);

  const aiRolesSummary = aliveAis
    .map((p) => {
      let extra = '';
      if (p.role === 'WEREWOLF') {
        const mates = payload.players
          .filter((x) => x.role === 'WEREWOLF' && x.id !== p.id)
          .map((x) => `${x.name}[${x.id}]`)
          .join(',');
        extra = ` | Đồng bọn Sói: ${mates}`;
      } else if (p.role === 'SEER') {
        extra = ` | Đã soi: ${JSON.stringify(payload.seerKnownChecks)}`;
      }
      return `- [${p.id}] ${p.name}: Vai=${p.role} (${p.archetype})${extra}`;
    })
    .join('\n');

  const prompt = `
Đã đến lúc BỎ PHIẾU TREO CỔ ngày thứ ${payload.day} trong game Ma Sói.
Mỗi người chơi AI còn sống phải bỏ 1 phiếu (chọn 1 ID còn sống trong [${aliveIds.join(', ')}] hoặc "SKIP" nếu ngày 1 chưa đủ dữ liệu và thấy không nên treo bừa).
Hãy bỏ phiếu nhất quán với vai trò bí mật và cuộc tranh luận ban ngày:
- Phe Dân / Tiên Tri / Bảo Vệ / Phù Thủy / Thợ Săn: bỏ phiếu cho người khả nghi nhất hoặc người đã bị Tiên Tri chỉ điểm là Sói.
- Phe Ma Sói: tránh bỏ phiếu đồng bọn (trừ khi đồng bọn chắc chắn bị treo và cần tách mình ra để lấy lòng tin), ưu tiên đẩy phiếu vào người phe Dân đang bị nghi.

VAI TRÒ BÍ MẬT CỦA CÁC AI CÒN SỐNG:
${aiRolesSummary}

DIỄN BIẾN TRANH LUẬN:
${summarizeTranscript(payload.messages, 24)}

Trả về JSON chứa danh sách votes cho đủ ${aliveAis.length} AI còn sống.
`.trim();

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          votes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                playerId: { type: Type.STRING },
                targetId: { type: Type.STRING },
                reason: { type: Type.STRING },
              },
              required: ['playerId', 'targetId', 'reason'],
            },
          },
        },
        required: ['votes'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    votes?: Array<{ playerId: string; targetId: string; reason: string }>;
  };

  const validSet = new Set(aliveIds);
  return (parsed.votes ?? []).map((v) => ({
    playerId: v.playerId,
    targetId: v.targetId === 'SKIP' || validSet.has(v.targetId) ? v.targetId : 'SKIP',
    reason: v.reason.trim(),
  }));
}

export async function generateAiHunterShot(payload: {
  day: number;
  hunter: Player;
  players: Player[];
  messages: ChatMessage[];
}): Promise<{ targetId: string; lastWords: string }> {
  const ai = getAiClient();
  const candidates = payload.players.filter((p) => p.alive && p.id !== payload.hunter.id);

  const prompt = `
Thợ Săn AI ${payload.hunter.name} [${payload.hunter.id}] vừa bị hạ vào ngày ${payload.day} và được quyền BẮN HẠ 1 người mang theo!
Dựa trên cuộc tranh luận bên dưới, hãy chọn 1 mục tiêu khả nghi là Ma Sói nhất trong danh sách còn sống:
${candidates.map((c) => `- [${c.id}] ${c.name}`).join('\n')}

NHẬT KÝ:
${summarizeTranscript(payload.messages, 18)}

Trả về JSON với targetId và 1 câu trăn trối ngắn gọn bằng tiếng Việt.
`.trim();

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          targetId: { type: Type.STRING },
          lastWords: { type: Type.STRING },
        },
        required: ['targetId', 'lastWords'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    targetId?: string;
    lastWords?: string;
  };
  const valid = candidates.find((c) => c.id === parsed.targetId) ?? candidates[0];
  return {
    targetId: valid.id,
    lastWords: parsed.lastWords?.trim() || 'Ta sẽ kéo kẻ khả nghi nhất xuống cùng!',
  };
}
