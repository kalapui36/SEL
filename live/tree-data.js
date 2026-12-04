/* 칭찬 씨앗 나무 — 원래 앱(apps/4-1-praise-tree.html)과 같은 동물·강점·씨앗, 같은 나무 그림
   체험판은 같은 동물을 여러 명이 고를 수 있어서, 고른 순서대로 🐰① 🐰② 처럼 번호가 붙어요. */
const T = (() => {
  const CHARS = [['🐰','토끼'],['🐻','곰'],['🐱','고양이'],['🐶','강아지'],['🦊','여우'],['🐼','판다'],['🐨','코알라'],['🐯','호랑이'],['🦁','사자'],['🐸','개구리'],['🐧','펭귄'],['🐥','병아리'],['🐹','햄스터'],['🐮','송아지'],['🐷','돼지'],['🐵','원숭이'],['🦄','유니콘'],['🐳','고래'],['🦔','고슴도치'],['🐢','거북이'],['🦒','기린'],['🐙','문어'],['🦋','나비'],['🐞','무당벌레']];
  const STR = [['🤝','친구를 잘 도와요','친구를 잘 도와','친구를 잘 돕고'],['😊','잘 웃어요','잘 웃어','잘 웃고'],['🎨','그림을 잘 그려요','그림을 잘 그려','그림을 잘 그리고'],['🏃','열심히 뛰어요','열심히 뛰어','열심히 뛰고'],['📚','책을 좋아해요','책을 좋아해','책을 좋아하고'],['🧹','정리를 잘해요','정리를 잘해','정리를 잘하고'],['👂','이야기를 잘 들어요','이야기를 잘 들어','이야기를 잘 듣고'],['💪','끝까지 해요','끝까지 해','끝까지 하고'],['🎵','노래를 잘해요','노래를 잘해','노래를 잘하고'],['💡','생각이 반짝여요','생각이 반짝여','생각이 반짝이고'],['🙋','씩씩하게 발표해요','씩씩하게 발표해','씩씩하게 발표하고'],['🌻','식물·동물을 아껴요','식물과 동물을 아껴','식물과 동물을 아끼고']];
  const GROW = [['🐢','차례 기다리기'],['🗣️','내 마음 말하기'],['✏️','바르게 쓰기'],['🌬️','화날 때 참기'],['🎒','내 물건 챙기기'],['🥕','골고루 먹기']];
  const CIRC = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳';

  const nm = (c) => { const x = CHARS.find((v) => v[0] === c); return x ? x[1] : '친구'; };
  const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return (c >= 0 && c % 28) ? a : b; };
  const circ = (n) => (n >= 1 && n <= 20 ? CIRC[n - 1] : `(${n})`);
  const validS = (s) => s && CHARS.some((v) => v[0] === s.c) && Array.isArray(s.str) && s.str.length === 2
    && s.str.every((i) => STR[i]) && GROW[s.grow];

  /* 학생 목록에 같은 동물 안 번호 붙이기: 먼저 고른 사람이 ① (고른 시각 → 기기번호 순) */
  function label(students) {
    const by = {};
    students.forEach((s) => (by[s.c] = by[s.c] || []).push(s));
    Object.values(by).forEach((list) => {
      list.sort((a, b) => (a.at || 0) - (b.at || 0) || (a.id < b.id ? -1 : 1));
      list.forEach((s, i) => {
        s.k = list.length > 1 ? i + 1 : 0;                 // 혼자면 번호 없음
        s.tag = s.c + (s.k ? circ(s.k) : '');               // 🐰②
        s.name = nm(s.c) + (s.k ? circ(s.k) : '');          // 토끼②
      });
    });
    return students;
  }

  const sayMe = (s) => `${s.tag} 나는 ${STR[s.str[0]][3]}, ${STR[s.str[1]][1]}!`;
  const sayGift = (toName, si) => `${toName}${josa(toName.replace(/[①-⑳()0-9]/g, ''), '아', '야')}, 너는 ${STR[si][2]}!`;

  /* 나무 그림 (SVG 글자). students: label()된 목록, gifts: {id,from,to,s}
     opt.fresh: 새로 돋은 잎 key 모음, opt.big: 큰 화면 */
  function svg(students, gifts, opt = {}) {
    const byId = Object.fromEntries(students.map((s) => [s.id, s]));
    const L = [];
    students.forEach((s) => s.str.forEach((i, j) => L.push({ key: `${s.id}-${j}-${s.c}-${i}`, k: 'me', who: s, s: i })));
    gifts.forEach((g) => { const to = byId[g.to], from = byId[g.from]; if (to && STR[g.s]) L.push({ key: g.id, k: 'gift', who: to, from, s: g.s, at: g.at }); });
    // 달린 순서대로: 먼저 달린 잎은 가운데, 새 잎은 바깥쪽으로 (초록·분홍이 자연스럽게 섞여요)
    L.forEach((l, i) => { l.i = i; if (l.k === 'me') l.at = l.who.at; });
    L.sort((a, b) => (a.at || 0) - (b.at || 0) || a.i - b.i);

    const W = 1000, H = 720, cx = 500, cy = 280;
    const f = Math.max(.38, Math.min(1, Math.sqrt(36 / Math.max(L.length, 1))));
    let g = '';
    g += `<ellipse cx="500" cy="640" rx="470" ry="55" fill="#CFE8B8"/>`;
    g += `<path d="M455 640 C470 560 465 470 440 400 L560 400 C535 470 530 560 545 640 Z" fill="#B7825A"/>`;
    g += `<path d="M480 420 C430 380 380 360 330 330 M520 420 C570 380 630 350 680 320 M500 410 L500 300" stroke="#B7825A" stroke-width="22" fill="none" stroke-linecap="round"/>`;
    [[500,260,330,210],[310,300,180,140],[690,300,180,140],[500,150,230,130],[390,195,170,120],[610,195,170,120]]
      .forEach(([x, y, rx, ry]) => (g += `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#8CC66E" opacity=".55"/>`));
    g += `<path d="M470 640 C430 670 360 690 300 700 M530 640 C570 670 640 690 700 700 M500 645 L500 712" stroke="#9C6B45" stroke-width="10" fill="none" stroke-linecap="round" opacity=".7"/>`;

    // 뿌리 쪽 자라나는 씨앗
    const n = students.length, sr = Math.max(9, 17 * Math.min(1, Math.sqrt(24 / Math.max(n, 1))));
    students.forEach((s, i) => {
      const x = n === 1 ? 500 : 110 + (780 * i) / (n - 1), y = 682 + (i % 3) * 13;
      g += `<g class="leaf" data-info="${T.esc(`${s.tag} ${s.name}의 자라나는 씨앗: ${GROW[s.grow][1]}`)}"><circle cx="${x}" cy="${y}" r="${sr}" fill="#E0B98A" stroke="#fff" stroke-width="2"/><text x="${x}" y="${y + sr * .4}" font-size="${sr * 1.05}" text-anchor="middle">${GROW[s.grow][0]}</text></g>`;
    });

    // 잎: 황금각 나선으로 왕관 안에 고르게
    const ga = Math.PI * (3 - Math.sqrt(5));
    L.forEach((l, i) => {
      const r = Math.sqrt((i + .6) / Math.max(L.length, 18)), a = i * ga;
      const x = cx + Math.cos(a) * r * 360, y = cy - 10 + Math.sin(a) * r * 215;
      const fill = l.k === 'me' ? '#9ED17F' : '#F7B3BB';
      const inf = l.k === 'me' ? `${l.who.tag} ${l.who.name}: "나는 ${STR[l.s][1]}"`
        : `${l.from ? l.from.tag + ' ' + l.from.name + '의' : '친구의'} 선물 💌 ${l.who.tag} ${l.who.name}: "너는 ${STR[l.s][2]}!"`;
      const fresh = opt.fresh && opt.fresh.has(l.key);
      const s = 34 * f;
      g += `<g class="leaf${fresh ? ' new' : ''}" style="transform-origin:${x}px ${y}px" data-info="${T.esc(inf)}">
        <path d="M${x} ${y - s} C${x + s} ${y - s * .88} ${x + s * 1.06} ${y + s * .3} ${x} ${y + s * .94} C${x - s * 1.06} ${y + s * .3} ${x - s} ${y - s * .88} ${x} ${y - s}Z" fill="${fill}" stroke="#fff" stroke-width="${3 * f}"/>
        <text x="${x}" y="${y + 10 * f}" font-size="${30 * f}" text-anchor="middle">${STR[l.s][0]}</text>
        <text x="${x + 22 * f}" y="${y + 32 * f}" font-size="${17 * f}" text-anchor="middle">${T.esc(l.who.tag)}</text></g>`;
    });
    if (!L.length) g += `<text x="500" y="290" font-size="40" text-anchor="middle" fill="#4F8F3A">첫 번째 잎을 기다려요 🌱</text>`;
    return { html: `<svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">${g}</svg>`, keys: L.map((l) => l.key), leaves: L.length };
  }

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  return { CHARS, STR, GROW, nm, josa, circ, label, validS, sayMe, sayGift, svg, esc };
})();
