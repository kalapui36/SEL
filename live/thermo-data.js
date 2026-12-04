/* 말의 온도계 — 원래 앱(apps/4-2-word-thermometer.html)과 같은 상황·말·온도 규칙
   따뜻한 말: +6 (한 번 틀리고 고르면 +3) · 차가운 말: -4 · 온도계는 0°~60°
   발표회 체험판: 모두가 '우리 반 온도계' 하나를 함께 올려요.
   우리 반 온도 = 모두가 올린 점수 합 ÷ SHARE (한 사람이 6개를 다 맞히면 +4.5°, 14명쯤 다 맞히면 60° 가득) */
const TH = (() => {
  const SITS = [
    ['🥛', '친구가 내 우유를 쏟았어요.', '아 진짜! 너 때문이잖아!', '괜찮아, 같이 닦자.'],
    ['🚶', '줄 서다가 친구가 나를 밀었어요.', '밀지 마! 짜증 나!', '밀려서 놀랐어. 천천히 가 줄래?'],
    ['🧩', '친구가 놀이에 끼고 싶어 해요.', '너는 안 돼. 저리 가.', '좋아, 같이 하자!'],
    ['✏️', '친구가 연필을 빌려 달라고 해요.', '싫어, 내 거야.', '여기 있어. 다 쓰면 돌려줘.'],
    ['🤕', '친구가 넘어져서 울고 있어요.', '에이, 그거 가지고 울어?', '많이 아프지? 괜찮아?'],
    ['🎨', '친구 그림이 나랑 달라요.', '이상하게 그렸네.', '색깔이 정말 멋지다!'],
    ['🙋', '친구가 발표하다가 틀렸어요.', '틀렸대요~ 틀렸대요~', '괜찮아, 다시 해 봐!'],
    ['🎒', '내가 실수로 친구 필통을 떨어뜨렸어요.', '(모른 척 그냥 지나간다)', '미안해, 내가 주워 줄게.'],
  ].map(([em, sit, cold, warm], i) => ({ id: 'b' + i, em, sit, cold, warm }));
  const ROUND = 6, MAX = 60, SHARE = 8;
  const byId = (id) => SITS.find((x) => x.id === id);
  const lv = (t) => (t < 15 ? ['🥶', '차가워요'] : t < 30 ? ['🙂', '미지근해요'] : t < 45 ? ['😊', '따뜻해요'] : ['🥰', '포근해요']);
  const color = (t) => (t < 15 ? '#7FB7D9' : t < 30 ? '#F7D46B' : '#F2844C');
  const clamp = (t) => Math.max(0, Math.min(MAX, Number(t) || 0));
  const valid = (r) => r && typeof r.pts === 'number' && isFinite(r.pts) && r.r && typeof r.r === 'object';
  const classTemp = (list) => clamp(list.filter(valid).reduce((s, x) => s + x.pts, 0) / SHARE);
  const gain = (pts) => Math.round((pts / SHARE) * 10) / 10;   // 내가 올린 온도 (소수 첫째 자리)
  const fmtGain = (pts) => { const g = gain(pts); return (g > 0 ? '+' : '') + g + '°'; };

  /* 원래 앱의 온도계 그림. opt.label: 아래 글, opt.sub: 그 밑 작은 글 */
  function svg(temp, opt = {}) {
    const t = clamp(temp), h = (320 * t) / MAX, c = color(t), [f, l] = lv(t);
    return `<div class="deg">${Math.round(t)}°</div>
      <svg viewBox="0 0 120 430" class="tube"><rect x="38" y="20" width="44" height="340" rx="22" fill="#fff" stroke="#F2DCC4" stroke-width="6"/>
      ${[0, 15, 30, 45, 60].map((v) => `<line x1="86" x2="100" y1="${350 - (320 * v) / 60}" y2="${350 - (320 * v) / 60}" stroke="#D9C2AA" stroke-width="3"/>`).join('')}
      <rect x="48" y="${350 - h}" width="24" height="${h + 10}" rx="12" fill="${c}" style="transition:all .8s"/>
      <circle cx="60" cy="385" r="38" fill="${c}" stroke="#fff" stroke-width="6"/></svg>
      <div class="lv">${f}<br>${opt.label || ''}${l}</div>${opt.sub ? `<div class="sess">${opt.sub}</div>` : ''}`;
  }
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  return { SITS, ROUND, MAX, SHARE, byId, lv, color, clamp, valid, classTemp, gain, fmtGain, svg, esc };
})();
