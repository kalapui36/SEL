/* 우리 반 감정 날씨 — 원래 앱(apps/3-2-emotion-weather.html)과 같은 색·낱말 */
const W = (() => {
  const ZONES = {
    red:    { name: '빨강', color: '#E53935', emoji: '😤', label: '힘이 넘치고<br>기분이 안 좋아' },
    yellow: { name: '노랑', color: '#FBC02D', emoji: '😆', label: '힘이 넘치고<br>기분이 좋아!' },
    blue:   { name: '파랑', color: '#1E88E5', emoji: '😢', label: '느긋하고<br>기분이 안 좋아' },
    green:  { name: '초록', color: '#43A047', emoji: '😌', label: '느긋하고<br>기분이 좋아' }
  };
  const ZONE_ORDER = ['red', 'yellow', 'blue', 'green'];
  const EMOTIONS = {
    red:    ['짜증나','불안해','조마조마해','답답해','화나','소리치고 싶어','억울해','펄쩍 뛸 것 같아','정말 화났어','폭발!'],
    yellow: ['신나','즐거워','행복해','집중해','기대돼','우와!','와! 최고야!','재미있어','아주 신나','최고최고!'],
    blue:   ['시무룩해','심심해','피곤해','나른해','혼자 같아','슬퍼','아주 슬퍼','우울해','한숨이 나와','뭔가 힘들어'],
    green:  ['편해','괜찮아','평화로워','차분해','좋아','만족해','따뜻해','포근해','고마워','충분해']
  };
  const WORD_EMOJI = {
    '짜증나':'😒','불안해':'😰','조마조마해':'😬','답답해':'😣','화나':'😠','소리치고 싶어':'😫','억울해':'😤','펄쩍 뛸 것 같아':'💢','정말 화났어':'😡','폭발!':'🌋',
    '신나':'🤩','즐거워':'😄','행복해':'😊','집중해':'🧐','기대돼':'😃','우와!':'😮','와! 최고야!':'👍','재미있어':'😆','아주 신나':'🥳','최고최고!':'🌟',
    '시무룩해':'😔','심심해':'🥱','피곤해':'😪','나른해':'😴','혼자 같아':'🥺','슬퍼':'😢','아주 슬퍼':'😭','우울해':'😞','한숨이 나와':'😩','뭔가 힘들어':'😓',
    '편해':'😌','괜찮아':'🙂','평화로워':'🕊️','차분해':'🧘','좋아':'☺️','만족해':'👌','따뜻해':'🤗','포근해':'🧸','고마워':'🙏','충분해':'💚'
  };
  const DEFAULT_WORDS = { red: ['화나','짜증나','불안해','답답해'], yellow: ['신나','즐거워','행복해','재미있어'], blue: ['슬퍼','피곤해','심심해','시무룩해'], green: ['편해','괜찮아','차분해','따뜻해'] };
  const MOOD_ENERGY = { good: { high: 'yellow', low: 'green' }, bad: { high: 'red', low: 'blue' } };
  const GRADIENTS = {
    red:    ['#FFCDD2','#EF9A9A','#E57373','#EF5350','#F44336','#E53935','#D32F2F','#C62828','#B71C1C','#880E0E'],
    yellow: ['#FFF9C4','#FFF176','#FFEE58','#FFEB3B','#FDD835','#FBC02D','#F9A825','#F57F17','#FF8F00','#E65100'],
    blue:   ['#BBDEFB','#90CAF9','#64B5F6','#42A5F5','#2196F3','#1E88E5','#1976D2','#1565C0','#0D47A1','#0A2472'],
    green:  ['#C8E6C9','#A5D6A7','#81C784','#66BB6A','#4CAF50','#43A047','#388E3C','#2E7D32','#1B5E20','#0D3B0D']
  };
  const QUAD = { red: [25, 30], yellow: [75, 30], blue: [25, 74], green: [75, 74] };

  function textOn(hex) {
    const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) > 165 ? '#1F2937' : '#fff';
  }
  function hash01(str, seed) {
    let x = 2166136261 ^ seed;
    for (let i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 16777619); }
    x ^= x >>> 13; x = Math.imul(x, 0x5bd1e995); x ^= x >>> 15;
    return (x >>> 0) / 4294967295;
  }
  const valid = (r) => r && ZONES[r.zone] && typeof r.word === 'string';

  /* 큰 화면용: 같은 색 칸 안에서 방울끼리 덜 겹치게 밀어내기 */
  function spreadLayout(list, W0, H0, scale) {
    const out = {};
    const box = { red: [0, 0], yellow: [.5, 0], blue: [0, .52], green: [.5, .52] };
    ZONE_ORDER.forEach((z) => {
      const items = list.filter((r) => r.zone === z);
      if (!items.length) return;
      const [fx, fy] = box[z];
      const top = fy === 0;
      const x0 = W0 * fx + 12, x1 = x0 + W0 * .5 - 24;
      const y0 = top ? 64 : H0 * .52 + 12, y1 = top ? H0 * .52 - 12 : H0 - 74;   // 칸 이름 글씨는 피해서
      // 칸이 꽉 차면 방울을 조금씩 줄이기
      let s = scale;
      const area = items.reduce((a, r) => a + Math.pow((92 + hash01(r.id, 3) * 48) * s / 2, 2) * Math.PI, 0);
      const room = (x1 - x0) * (y1 - y0) * .62;
      if (area > room) s *= Math.sqrt(room / area);
      const P = items.map((r) => {
        const rad = (92 + hash01(r.id, 3) * 48) * s / 2;
        return { r, rad, x: x0 + rad + hash01(r.id, 1) * Math.max(1, x1 - x0 - 2 * rad), y: y0 + rad + hash01(r.id, 2) * Math.max(1, y1 - y0 - 2 * rad) };
      });
      for (let it = 0; it < 120; it++) {
        for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
          const a = P[i], b = P[j];
          let dx = b.x - a.x, dy = b.y - a.y; const d = Math.hypot(dx, dy) || .01;
          const need = (a.rad + b.rad) * .92 - d;
          if (need > 0) { dx /= d; dy /= d; a.x -= dx * need / 2; a.y -= dy * need / 2; b.x += dx * need / 2; b.y += dy * need / 2; }
        }
        P.forEach((p) => { p.x = Math.max(x0 + p.rad, Math.min(x1 - p.rad, p.x)); p.y = Math.max(y0 + p.rad, Math.min(y1 - p.rad, p.y)); });
      }
      P.forEach((p) => (out[p.r.id] = { x: p.x / W0 * 100, y: p.y / H0 * 100, size: p.rad * 2 }));
    });
    return out;
  }

  /* 방울 벽 그리기 (원래 앱과 같은 자리 계산). scale: 방울 크기 배율, spread: 큰 화면용 펼치기 */
  const seen = new Set();
  function renderBubbles(el, records, scale = 1, spread = false) {
    const list = records.filter(valid);
    const lay = spread ? spreadLayout(list, el.clientWidth, el.clientHeight, scale) : null;
    el.innerHTML = '';
    list.forEach((r) => {
      const Z = ZONES[r.zone];
      const key = r.id;
      const [bx, by] = QUAD[r.zone];
      let x = Math.max(6, Math.min(94, bx + (hash01(key, 1) - 0.5) * 36));
      let y = Math.max(8, Math.min(94, by + (hash01(key, 2) - 0.5) * 30));
      let size = (92 + hash01(key, 3) * 48) * scale;
      if (lay && lay[key]) ({ x, y, size } = lay[key]);
      const fresh = !seen.has(key + r.word);
      const b = document.createElement('div');
      b.className = 'bubble' + (fresh ? ' new' : '');
      b.style.cssText = `left:${x}%;top:${y}%;width:${size}px;height:${size}px;background:${Z.color};color:${textOn(Z.color)};font-size:${Math.max(.7, Math.min(1.45, size / 80))}rem`;
      b.textContent = r.word;
      el.appendChild(b);
      seen.add(key + r.word);
    });
  }

  return { ZONES, ZONE_ORDER, EMOTIONS, WORD_EMOJI, DEFAULT_WORDS, MOOD_ENERGY, GRADIENTS, textOn, valid, renderBubbles };
})();
