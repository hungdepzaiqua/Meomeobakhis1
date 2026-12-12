import {
  CHARACTER_PROFILES,
  MOOD_LABELS_VI,
  RESTING_FRAME_BY_MOOD,
  SPEAKING_ANIMATIONS,
  getStoryTurns,
} from './storyEngine';
import type { SlicedSpriteLibrary } from './types';

function encodeAllFramesAsDataUrls(library: SlicedSpriteLibrary): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, canvas] of Object.entries(library.frames)) {
    if (canvas) {
      out[k] = canvas.toDataURL('image/png');
    }
  }
  if (library.wideBackdrop) {
    out.__wideBackdrop = library.wideBackdrop.toDataURL('image/png');
  }
  return out;
}

export function exportStandaloneHtmlFile(library: SlicedSpriteLibrary): void {
  const frameUrls = encodeAllFramesAsDataUrls(library);
  const profile = CHARACTER_PROFILES[library.characterId];
  const turns = getStoryTurns(library.characterId);

  const payload = JSON.stringify({
    characterId: library.characterId,
    partnerName: profile.name,
    tagline: profile.tagline,
    frames: frameUrls,
    isCustomMode: library.isCustomMode,
    turns,
    restingFrames: RESTING_FRAME_BY_MOOD,
    speakingAnimations: SPEAKING_ANIMATIONS,
    moodLabels: MOOD_LABELS_VI,
  });

  const html = `<!doctype html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Đêm Cà Phê Cùng ${profile.name} — Standalone HTML5 Game</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;600;700&family=Pixelify+Sans:wght@600;700&display=swap');
  * { box-sizing: border-box; user-select: none; }
  html, body {
    margin: 0; padding: 0; width: 100%; height: 100%;
    background: radial-gradient(circle at 50% 35%, #2b180d 0%, #120b07 75%);
    color: #f6e9d5; font-family: 'Chakra Petch', system-ui, sans-serif;
    display: flex; align-items: center; justify-content: center; overflow: hidden;
  }
  .cabinet {
    width: min(94vw, calc(94vh * 0.75), 540px);
    aspect-ratio: 3 / 4;
    background: #1a0f09;
    border: 3px solid #8a5b34;
    box-shadow: 0 0 0 3px #2c1a0e, 0 24px 60px rgba(0,0,0,0.82);
    display: flex; flex-direction: column; overflow: hidden;
  }
  .hud {
    height: 44px; padding: 0 10px; background: #23140c;
    border-bottom: 2px solid #754c29;
    display: flex; align-items: center; justify-content: space-between; gap: 8px;
    font-size: 12px;
  }
  .meter-wrap { display: flex; align-items: center; gap: 6px; min-width: 135px; }
  .meter-bar { width: 64px; height: 10px; background: #100805; border: 1px solid #8a5b34; overflow: hidden; }
  .meter-fill { height: 100%; background: linear-gradient(90deg, #e0536d, #ff8da1); width: 50%; transition: width 0.25s ease; }
  .hud-btns { display: flex; gap: 5px; }
  button {
    font-family: inherit; cursor: pointer; color: #f6e9d5;
    background: #2f1c11; border: 1.5px solid #966439; padding: 4px 8px; font-size: 11px; font-weight: 600;
  }
  button:hover:not(:disabled) { background: #412718; border-color: #e0a76b; }
  button:disabled { opacity: 0.45; cursor: not-allowed; }
  .btn-primary { background: #b85d28; border-color: #f2b777; color: #fff8ed; }
  .stage { position: relative; flex: 1; background: #160d08; overflow: hidden; }
  canvas { width: 100%; height: 100%; display: block; image-rendering: pixelated; }
  .dialogue {
    min-height: 214px; background: #1b100a; border-top: 2px solid #8a5b34;
    padding: 8px 12px; display: flex; flex-direction: column; justify-content: space-between; gap: 5px;
  }
  .speaker-row { display: flex; align-items: center; justify-content: space-between; font-size: 12px; }
  .speaker-name { font-family: 'Pixelify Sans', sans-serif; font-size: 15px; color: #ffd18a; font-weight: 700; }
  .player-line { font-size: 11.5px; color: #f4be7d; background: #26160d; border-left: 2px solid #d48943; padding: 3px 7px; }
  .text-box { font-size: 12.5px; line-height: 1.35; color: #f7ebd8; min-height: 36px; }
  .choices { display: flex; flex-direction: column; gap: 4px; }
  .choice-btn { text-align: left; padding: 5px 9px; font-size: 11.5px; line-height: 1.25; }
  .title-box { text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; height: 100%; }
  .title-h1 { font-family: 'Pixelify Sans', sans-serif; font-size: 21px; color: #ffd48e; margin: 0; }
</style>
</head>
<body>
<div class="cabinet">
  <div class="hud">
    <div class="meter-wrap">
      <span>♥</span>
      <div class="meter-bar"><div class="meter-fill" id="affBar"></div></div>
      <span id="affTxt">50%</span>
    </div>
    <div id="turnTxt">Ngày 1/3 · Lượt 1/7 · Cờ 0-0</div>
    <div class="hud-btns">
      <button id="muteBtn">Loa: Bật</button>
      <button id="restartBtn">Chơi lại</button>
    </div>
  </div>
  <div class="stage">
    <canvas id="scene" width="540" height="470"></canvas>
  </div>
  <div class="dialogue" id="dialoguePanel"></div>
</div>
<script>
const DATA = ${payload};
const imgs = {};
Object.keys(DATA.frames).forEach(k => {
  const im = new Image();
  im.onload = () => { imgs[k] = im; };
  im.src = DATA.frames[k];
});

const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');
let state = { phase: 'title', turn: 0, affection: 50, pScore: 0, lScore: 0, cheat: 0, anger: 0, coffee: 0, cardDone: false, coffeeDone: false, awaitNext: false, mood: 'normal', playerLine: DATA.turns[0].playerPromptLine || null, text: DATA.turns[0].promptText, ending: null };
let typedLen = 0, typeTimer = null, isSpeaking = false, muted = false, shake = 0, elapsed = 0, stepIdx = 0, stepTimer = 0;
let audioCtx = null, lofiTimer = null;

function ensureAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
}
function beep(freq) {
  if (muted) return;
  ensureAudio();
  const now = audioCtx.currentTime;
  const o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.type = 'square'; o.frequency.setValueAtTime(freq, now);
  g.gain.setValueAtTime(0.025, now); g.gain.exponentialRampToValueAtTime(0.0005, now + 0.03);
  o.connect(g); g.connect(audioCtx.destination); o.start(now); o.stop(now + 0.035);
}
function startMusic() {
  if (lofiTimer) return;
  const chords = [[174.6,220,261.6],[164.8,196,246.9],[146.8,174.6,220],[130.8,164.8,196]];
  let step = 0;
  lofiTimer = setInterval(() => {
    if (muted) return;
    ensureAudio();
    if (step % 4 === 0) {
      const ch = chords[Math.floor(step/4)%4];
      const now = audioCtx.currentTime;
      ch.forEach(f => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(0.02, now); g.gain.exponentialRampToValueAtTime(0.0005, now + 1.9);
        o.connect(g); g.connect(audioCtx.destination); o.start(now); o.stop(now + 2.0);
      });
    }
    step = (step + 1) % 16;
  }, 540);
}

const steams = Array.from({length: 20}, () => ({ x: 0.83, y: 0.62, life: 1, age: Math.random() }));
const flies = Array.from({length: 18}, (_, i) => ({ bx: i < 10 ? 0.85 + Math.random()*0.12 : 0.1 + Math.random()*0.8, by: 0.2 + Math.random()*0.5, ph: Math.random()*6.28 }));

function resolveFrame(key) {
  return imgs[key] || imgs[DATA.restingFrames[state.mood]] || imgs.normal || imgs.happy;
}

function loop() {
  const dt = 0.016; elapsed += dt;
  let fk = DATA.restingFrames[state.mood] || 'normal';
  if (isSpeaking) {
    const seq = DATA.speakingAnimations[state.mood] || DATA.speakingAnimations.normal;
    stepTimer += 16;
    if (stepTimer >= seq[stepIdx % seq.length].durationMs) { stepTimer = 0; stepIdx = (stepIdx + 1) % seq.length; }
    fk = seq[stepIdx % seq.length].frame;
  }
  if (shake > 0) shake = Math.max(0, shake - dt * 2);

  ctx.fillStyle = '#1b1009'; ctx.fillRect(0, 0, 540, 470);
  ctx.save();
  if (shake > 0) ctx.translate((Math.random()-0.5)*14*shake, (Math.random()-0.5)*14*shake);
  const bg = imgs.__wideBackdrop;
  const fr = resolveFrame(fk);
  if (bg && !DATA.isCustomMode) {
    const sc = 540 / bg.width; const dh = bg.height * sc; const oy = (470 - dh)*0.48;
    ctx.drawImage(bg, 0, oy, 540, dh);
    if (fr) {
      const refScale = 249 / fr.width;
      const cw = fr.width * refScale * 1.185 * sc, ch = fr.height * refScale * 1.165 * sc;
      ctx.drawImage(fr, (540-cw)/2, oy + (166 - 177*1.165)*sc + 6, cw, ch);
    }
  } else if (fr) {
    const sc = Math.max(540/fr.width, 470/fr.height);
    ctx.drawImage(fr, (540-fr.width*sc)/2, (470-fr.height*sc)*0.35, fr.width*sc, fr.height*sc);
  }
  steams.forEach(s => {
    s.age += dt; if (s.age >= s.life) { s.age = 0; s.x = 0.82 + Math.random()*0.04; s.y = 0.62; }
    s.y -= dt * 0.06;
    ctx.fillStyle = 'rgba(255,244,224,' + ((1 - s.age/s.life)*0.4) + ')';
    ctx.fillRect(s.x*540, s.y*470, 4, 4);
  });
  flies.forEach(f => {
    const fx = (f.bx + Math.sin(elapsed + f.ph)*0.02)*540, fy = (f.by + Math.cos(elapsed + f.ph)*0.02)*470;
    ctx.fillStyle = 'rgba(255,220,120,' + (0.4 + 0.4*Math.sin(elapsed*2 + f.ph)) + ')';
    ctx.fillRect(fx, fy, 3, 3);
  });
  ctx.restore();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

function setText(txt, playerLine) {
  state.playerLine = playerLine || null;
  state.text = txt; typedLen = 0; isSpeaking = true; stepIdx = 0; stepTimer = 0;
  clearInterval(typeTimer);
  typeTimer = setInterval(() => {
    if (typedLen < state.text.length) {
      typedLen++;
      if (typedLen % 2 === 0) beep(state.mood === 'angry' ? 380 : 580);
      const el = document.getElementById('typedText');
      if (el) el.textContent = state.text.slice(0, typedLen);
    } else {
      clearInterval(typeTimer);
      isSpeaking = false;
    }
  }, 24);
}

function renderPanel() {
  document.getElementById('affBar').style.width = state.affection + '%';
  document.getElementById('affTxt').textContent = state.affection + '%';
  const curTurn = DATA.turns[Math.min(state.turn, DATA.turns.length - 1)];
  document.getElementById('turnTxt').textContent = 'Ngày ' + (curTurn.dayNumber || 1) + '/3 · Lượt ' + (state.turn+1) + '/' + DATA.turns.length + ' · Cờ ' + state.pScore + '-' + state.lScore;
  const panel = document.getElementById('dialoguePanel');
  if (state.phase === 'title') {
    panel.innerHTML = '<div class="title-box"><h1 class="title-h1">ĐÊM CÀ PHÊ CÙNG ' + DATA.partnerName.toUpperCase() + '</h1><div style="font-size:12px;color:#d6b894">' + DATA.tagline + '</div><button class="btn-primary" id="startBtn" style="padding:8px 18px;font-size:14px">Bắt Đầu Hẹn Hò</button></div>';
    document.getElementById('startBtn').onclick = () => { startMusic(); state.phase = 'playing'; setText(DATA.turns[0].promptText, DATA.turns[0].playerPromptLine || null); renderPanel(); };
    return;
  }
  if (state.phase === 'gameover') {
    panel.innerHTML = '<div class="speaker-row"><span class="speaker-name">' + state.ending.title + '</span><button class="btn-primary" id="againBtn">Chơi lại</button></div><div class="text-box" id="typedText">' + state.text + '</div><div style="font-size:12px;color:#d9bc99">Thân mật: ' + state.affection + '% · Tỷ số: Bạn ' + state.pScore + ' - ' + state.lScore + ' ' + DATA.partnerName + '</div>';
    document.getElementById('againBtn').onclick = resetGame;
    return;
  }
  const turn = DATA.turns[state.turn];
  let html = '<div class="speaker-row"><div><span class="speaker-name">' + DATA.partnerName + '</span> <span style="color:#c9a67d;font-size:11px">(' + (DATA.moodLabels[state.mood]||'') + ')</span></div><div style="display:flex;gap:4px"><button id="cardBtn" ' + (state.cardDone?'disabled':'') + '>Đánh bài</button><button id="coffeeBtn" ' + (state.coffeeDone||state.coffee>=3?'disabled':'') + '>Mời cà phê</button></div></div>';
  if (state.playerLine) html += '<div class="player-line"><b>Bạn:</b> ' + state.playerLine + '</div>';
  html += '<div class="text-box" id="typedText">' + state.text.slice(0, typedLen) + '</div>';
  if (state.awaitNext) {
    html += '<button class="btn-primary" id="nextBtn" style="padding:7px">Tiếp tục lượt tiếp →</button>';
  } else {
    html += '<div class="choices">' + turn.choices.map((c,i) => '<button class="choice-btn" data-idx="'+i+'">' + (i+1) + '. ' + c.label + '</button>').join('') + '</div>';
  }
  panel.innerHTML = html;
  if (document.getElementById('cardBtn')) document.getElementById('cardBtn').onclick = playCard;
  if (document.getElementById('coffeeBtn')) document.getElementById('coffeeBtn').onclick = inviteCoffee;
  if (document.getElementById('nextBtn')) document.getElementById('nextBtn').onclick = nextTurn;
  panel.querySelectorAll('.choice-btn').forEach(btn => {
    btn.onclick = () => pickChoice(turn.choices[Number(btn.dataset.idx)]);
  });
}

function playCard() {
  if (state.cardDone || state.phase !== 'playing') return;
  state.cardDone = true;
  const r = Math.random();
  if (r < 0.45) { state.pScore++; state.affection = Math.min(100, state.affection+4); state.mood = 'surprised'; setText('Nước này hiểm thật đấy! Không ngờ bạn giữ lá bài đó luôn!', 'Xem tớ đánh quân bài chặn ngay đường tiến nè!'); }
  else if (r < 0.82) { state.lScore++; state.affection = Math.min(100, state.affection+3); state.mood = 'happy'; setText('Đoán trúng bài của bạn rồi nhé! Ghi thêm một điểm nha!', 'Tớ thử tung lá bài thăm dò này, đỡ được không?'); }
  else { state.pScore++; state.cheat++; state.affection = Math.max(0, state.affection-6); state.mood = 'angry'; shake = 0.9; setText('Này! Đặt xuống bàn rồi sao lại rút lại thế?! Chơi đàng hoàng đi chứ!', 'À khoan, tớ đổi lại quân bài này cho kịch tính nhé!'); }
  renderPanel();
}
function inviteCoffee() {
  if (state.coffeeDone || state.coffee >= 3 || state.phase !== 'playing') return;
  state.coffeeDone = true; state.coffee++; state.affection = Math.min(100, state.affection+6); state.mood = 'happy';
  setText('Cà phê ấm dịu thật đấy! Cảm ơn nha, thấy dễ chịu hẳn luôn!', 'Cà phê vẫn còn nóng hổi nè, uống thử một ngụm cho ấm nhé!');
  renderPanel();
}
function pickChoice(c) {
  state.affection = Math.max(0, Math.min(100, state.affection + c.affectionDelta));
  state.pScore += c.playerBoardDelta; state.lScore += c.partnerBoardDelta;
  if (c.cheatFlag) state.cheat++;
  if (c.angerStrike) state.anger++;
  if (c.triggerShake) shake = 0.9;
  state.mood = c.replyMood; state.awaitNext = true;
  if (state.affection <= 0 || state.anger >= 3) { finishGame(); return; }
  setText(c.replyText, c.playerSpeakText); renderPanel();
}
function nextTurn() {
  state.turn++;
  if (state.turn >= DATA.turns.length) { finishGame(); return; }
  state.cardDone = false; state.coffeeDone = false; state.awaitNext = false;
  state.mood = DATA.turns[state.turn].promptMood;
  setText(DATA.turns[state.turn].promptText, DATA.turns[state.turn].playerPromptLine || null); renderPanel();
}
function finishGame() {
  state.phase = 'gameover';
  isSpeaking = false;
  if (state.affection <= 22 || state.anger >= 3) state.ending = { title: 'Bad Ending · Bàn Cờ Lạnh Lẽo', mood: 'angry', txt: DATA.partnerName + ' tức giận thu dọn đồ rồi bước ra khỏi quán...' };
  else if (state.cheat >= 1) state.ending = { title: 'Tsundere Ending · Hờn Dỗi Có Duyên', mood: DATA.characterId === 'minh' ? 'angry' : 'pouting', txt: '“Tạm tha tội ăn gian đó! Tuần sau phải ra phục thù đàng hoàng nha!”' };
  else if (state.affection >= 72 && state.pScore >= state.lScore) state.ending = { title: 'True Ending · Cả Ván Bài Lẫn Trái Tim', mood: DATA.characterId === 'minh' ? 'shy' : 'happy', txt: '“Bạn vừa thắng ván bài, vừa thắng luôn trái tim mình rồi… Cuối tuần sau hẹn tiếp nhé?”' };
  else state.ending = { title: 'Sweet Ending · Chàng Trai Ga-Lăng', mood: 'shy', txt: '“Cảm ơn bạn vì buổi tối ngọt ngào nhất tuần qua.”' };
  state.mood = state.ending.mood;
  state.text = state.ending.txt;
  renderPanel();
}
function resetGame() {
  state = { phase: 'playing', turn: 0, affection: 50, pScore: 0, lScore: 0, cheat: 0, anger: 0, coffee: 0, cardDone: false, coffeeDone: false, awaitNext: false, mood: DATA.turns[0].promptMood, playerLine: DATA.turns[0].playerPromptLine || null, text: DATA.turns[0].promptText, ending: null };
  setText(state.text, state.playerLine); renderPanel();
}
canvas.onclick = (e) => {
  if (state.phase !== 'playing') return;
  const r = canvas.getBoundingClientRect();
  const nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height;
  if (nx >= 0.26 && nx <= 0.49 && ny >= 0.78) playCard();
  else if (nx >= 0.73 && nx <= 0.88 && ny >= 0.62 && ny <= 0.86) inviteCoffee();
};
document.getElementById('muteBtn').onclick = () => { muted = !muted; document.getElementById('muteBtn').textContent = muted ? 'Loa: Tắt' : 'Loa: Bật'; };
document.getElementById('restartBtn').onclick = resetGame;
renderPanel();
</script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `dem-ca-phe-cung-${library.characterId}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
