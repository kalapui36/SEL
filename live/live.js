/* ==========================================================
   발표회 체험판 공통 도우미
   - 진행자 화면(host.html)과 참여자 폰 화면이 함께 씁니다.
   - 저장: Firebase Firestore  sel_rooms/{방번호}/{앱}/{기기번호}
   - 로그인: 익명 로그인 (이름·이메일 없이 기기마다 보이지 않는 번호만 붙어요)
   - 주소 끝에 ?demo 를 붙이면 Firebase 없이 이 브라우저 안에서만 돌아가는
     '연습 모드'가 됩니다. (같은 브라우저의 다른 탭끼리만 연결돼요)
   ========================================================== */
const Live = (() => {
  const SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
  const ROOTS = "sel_rooms";
  const APPS = ["members", "weather", "tree", "gifts", "thermo"];   // 방을 지울 때 함께 지울 칸
  const params = new URLSearchParams(location.search);
  const demo = params.has("demo");

  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const param = (k) => params.get(k);
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };

  /* ---------- 안내 메시지 ---------- */
  let toastTimer;
  function toast(msg, ms = 2600) {
    let t = document.getElementById("toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), ms);
  }

  function errorText(e) {
    const code = String((e && (e.code || e.message)) || e || "");
    if (/operation-not-allowed|admin-restricted|configuration-not-found/.test(code))
      return "Firebase에서 '익명 로그인'이 아직 꺼져 있어요. 설정 안내 1번을 확인해 주세요.";
    if (/permission-denied|insufficient permissions/i.test(code))
      return "Firebase 보안 규칙에 막혔어요. 방이 지워졌거나, 설정 안내 2번(보안 규칙)이 아직 반영되지 않았어요.";
    if (/sdk-load/.test(code)) return "Firebase를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.";
    if (/unavailable|network|offline/i.test(code)) return "인터넷 연결이 불안정해요. 잠시 후 다시 시도해 주세요.";
    if (/no-room/.test(code)) return "그 번호의 방이 없어요. 방 번호를 다시 확인해 주세요.";
    return "문제가 생겼어요. 잠시 후 다시 시도해 주세요. (" + code.slice(0, 60) + ")";
  }

  /* ==========================================================
     1) Firebase 백엔드
     ========================================================== */
  const loadScript = (src) =>
    new Promise((ok, no) => {
      const s = document.createElement("script");
      s.src = src; s.onload = ok; s.onerror = () => no(new Error("sdk-load"));
      document.head.appendChild(s);
    });

  const fb = {
    db: null, uid: null,
    async init() {
      await loadScript(SDK + "firebase-app-compat.js");
      await loadScript(SDK + "firebase-auth-compat.js");
      await loadScript(SDK + "firebase-firestore-compat.js");
      if (!firebase.apps.length) firebase.initializeApp(window.FIREBASE_CONFIG);
      const auth = firebase.auth();
      const emu = window.SEL_EMULATOR;   // 시험용 가짜 Firebase(에뮬레이터)에 붙일 때만 씀
      if (emu) { auth.useEmulator(`http://${emu}:9099`); firebase.firestore().useEmulator(emu, 8080); }
      const user = await new Promise((ok, no) => {
        const off = auth.onAuthStateChanged((u) => {
          if (u) { off(); ok(u); }
          else auth.signInAnonymously().catch((e) => { off(); no(e); });
        }, no);
      });
      fb.uid = user.uid;
      fb.db = firebase.firestore();
      return fb.uid;
    },
    room: (code) => fb.db.collection(ROOTS).doc(String(code)),
    /* 진행자 확인: sel_hosts/{내 번호표} 문서가 있으면 진행자 */
    async isHost() {
      try { return (await fb.db.collection("sel_hosts").doc(fb.uid).get()).exists; }
      catch { return false; }
    },
    async hostLogin(pin) {
      try {
        await fb.db.collection("sel_hosts").doc(fb.uid).set({ pin: String(pin), at: Date.now() });
        return true;
      } catch (e) {
        if (/permission-denied|insufficient/i.test(String(e.code || e.message))) return false;  // 암호가 틀리면 규칙이 막아요
        throw e;
      }
    },
    async createRoom(code, data) {
      const ref = fb.room(code);
      return fb.db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        if (snap.exists) return false;
        tx.set(ref, data);
        return true;
      });
    },
    async getRoom(code) {
      const snap = await fb.room(code).get();
      return snap.exists ? snap.data() : null;
    },
    watchRoom(code, cb) {
      return fb.room(code).onSnapshot((s) => cb(s.exists ? s.data() : null), (e) => cb(null, e));
    },
    updateRoom: (code, patch) => fb.room(code).update(patch),
    /* 번호: 각 기기가 '들어온 시각'을 남기고, 나보다 먼저 들어온 사람 수 + 1 이 내 번호.
       한 칸을 여럿이 동시에 고치지 않아서 30명이 한꺼번에 들어와도 막히지 않아요. */
    async nextNumber(code) {
      const col = fb.room(code).collection("members");
      const me = col.doc(fb.uid);
      let snap = await me.get();
      if (!snap.exists) {
        await me.set({ t: firebase.firestore.FieldValue.serverTimestamp() });
        snap = await me.get({ source: "server" });
      }
      const mt = snap.data().t;
      const before = (a, ida) => a.seconds < mt.seconds || (a.seconds === mt.seconds &&
        (a.nanoseconds < mt.nanoseconds || (a.nanoseconds === mt.nanoseconds && ida < fb.uid)));
      const all = await col.get({ source: "server" });
      let n = 1;
      all.forEach((d) => { const x = d.data().t; if (d.id !== fb.uid && x && before(x, d.id)) n++; });
      return n;
    },
    put: (code, app, id, data) => fb.room(code).collection(app).doc(id).set(data),
    del: (code, app, id) => fb.room(code).collection(app).doc(id).delete(),
    watch(code, app, cb) {
      return fb.room(code).collection(app).onSnapshot(
        (snap) => cb(snap.docs.map((d) => {
          // 서버 시각(Timestamp)은 숫자(ms)로 바꿔서 넘겨요. 아직 저장 중이면 예상 시각으로.
          const v = d.data({ serverTimestamps: "estimate" });
          for (const k in v) if (v[k] && typeof v[k].toMillis === "function") v[k] = v[k].toMillis();
          return { id: d.id, ...v };
        })),
        (e) => cb(null, e)
      );
    },
    async removeRoom(code) {
      for (const app of APPS) {
        // 보안 규칙 검사 한도 때문에 묶음(batch) 대신 하나씩 지워요
        const snap = await fb.room(code).collection(app).get();
        for (let i = 0; i < snap.docs.length; i += 40) {
          await Promise.all(snap.docs.slice(i, i + 40).map((d) => d.ref.delete()));
        }
      }
      await fb.room(code).delete();
    },
  };

  /* ==========================================================
     2) 연습 모드 백엔드 (?demo) — 이 브라우저 localStorage 안에서만
     ========================================================== */
  const DKEY = "sel-live-demo";
  const listeners = new Set();
  const chan = "BroadcastChannel" in window ? new BroadcastChannel(DKEY) : null;
  const dRead = () => store.get(DKEY, { rooms: {} });
  const fire = () => listeners.forEach((f) => { try { f(); } catch {} });
  function dWrite(all) { store.set(DKEY, all); fire(); chan && chan.postMessage(1); }
  if (demo) {
    chan && (chan.onmessage = fire);
    window.addEventListener("storage", (e) => e.key === DKEY && fire());
  }
  const listen = (f) => { listeners.add(f); f(); return () => listeners.delete(f); };

  const dm = {
    uid: null,
    async init() {
      // 탭마다 다른 사람처럼 보이게 sessionStorage에 번호를 둡니다
      let id = null;
      try { id = sessionStorage.getItem("sel-live-demo-uid"); } catch {}
      if (!id) { id = "demo-" + Math.random().toString(36).slice(2, 10); try { sessionStorage.setItem("sel-live-demo-uid", id); } catch {} }
      dm.uid = id;
      return id;
    },
    async createRoom(code, data) {
      const all = dRead();
      if (all.rooms[code]) return false;
      all.rooms[code] = { doc: data, colls: {} };
      dWrite(all); return true;
    },
    async getRoom(code) { const r = dRead().rooms[code]; return r ? r.doc : null; },
    async isHost() { try { return sessionStorage.getItem("sel-live-demo-host") === "1"; } catch { return false; } },
    async hostLogin(pin) { if (!/^\d{4}$/.test(pin)) return false; try { sessionStorage.setItem("sel-live-demo-host", "1"); } catch {} return true; },
    watchRoom: (code, cb) => listen(() => { const r = dRead().rooms[code]; cb(r ? r.doc : null); }),
    async updateRoom(code, patch) {
      const all = dRead(); const r = all.rooms[code]; if (!r) throw new Error("no-room");
      for (const [k, v] of Object.entries(patch)) {
        if (k.includes(".")) { const [a, b] = k.split("."); r.doc[a] = { ...(r.doc[a] || {}), [b]: v }; }
        else r.doc[k] = v;
      }
      dWrite(all);
    },
    async nextNumber(code) {
      const all = dRead(); const r = all.rooms[code]; if (!r) throw new Error("no-room");
      r.doc.next = (r.doc.next || 0) + 1; dWrite(all); return r.doc.next;
    },
    async put(code, app, id, data) {
      const all = dRead(); const r = all.rooms[code]; if (!r) throw new Error("permission-denied");
      (r.colls[app] = r.colls[app] || {})[id] = data; dWrite(all);
    },
    async del(code, app, id) {
      const all = dRead(); const r = all.rooms[code]; if (!r || !r.colls[app]) return;
      delete r.colls[app][id]; dWrite(all);
    },
    watch: (code, app, cb) => listen(() => {
      const r = dRead().rooms[code];
      cb(r ? Object.entries(r.colls[app] || {}).map(([id, v]) => ({ id, ...v })) : []);
    }),
    async removeRoom(code) { const all = dRead(); delete all.rooms[code]; dWrite(all); },
  };

  const B = demo ? dm : fb;

  /* ==========================================================
     3) 바깥에서 쓰는 기능
     ========================================================== */
  let readyP = null;
  const api = {
    demo, esc, param, toast, errorText, store,
    get uid() { return B.uid; },
    /* 저장할 때 '지금 시각' (Firebase는 서버 시각, 연습 모드는 이 기기 시각) */
    stamp: () => (demo ? Date.now() : firebase.firestore.FieldValue.serverTimestamp()),

    ready() { return readyP || (readyP = B.init()); },

    /* 진행자: 4자리 방 만들기 */
    async createRoom() {
      await api.ready();
      for (let i = 0; i < 12; i++) {
        const code = String(1000 + Math.floor(Math.random() * 9000));
        const ok = await B.createRoom(code, { created: Date.now(), settings: { reason: false } });
        if (ok) { api.rememberRoom(code); return code; }
      }
      throw new Error("방 번호를 만들지 못했어요");
    },
    getRoom: (code) => api.ready().then(() => B.getRoom(code)),
    /* 진행자 암호: 한 번 맞히면 이 브라우저는 계속 진행자예요.
       암호는 이 코드에 없고 Firebase 보안 규칙 안에만 있어요. */
    isHost: () => api.ready().then(() => B.isHost()),
    hostLogin: (pin) => api.ready().then(() => B.hostLogin(pin)),
    watchRoom: (code, cb) => B.watchRoom(code, cb),
    updateRoom: (code, patch) => B.updateRoom(code, patch),
    put: (code, app, id, data) => B.put(code, app, id, data),
    del: (code, app, id) => B.del(code, app, id),
    watch: (code, app, cb) => B.watch(code, app, cb),
    async removeRoom(code) {
      await B.removeRoom(code);
      api.forgetRoom(code);
    },

    /* 참여자: 방에 들어온 순서대로 번호 받기 (이 기기에 기억) */
    async join(code) {
      await api.ready();
      const key = `sel-live-num:${demo ? "demo:" : ""}${code}:${B.uid}`;
      const room = await B.getRoom(code);
      if (!room) throw new Error("no-room");          // 지워진 방이면 기억한 번호가 있어도 막기
      const saved = store.get(key, null);
      if (saved) return saved;
      const n = await B.nextNumber(code);
      store.set(key, n);
      return n;
    },

    /* 이 기기에서 연 방 목록 */
    myRooms: () => store.get(demo ? "sel-live-rooms-demo" : "sel-live-rooms", []),
    rememberRoom(code) {
      const list = api.myRooms().filter((r) => r.code !== code);
      list.unshift({ code, at: Date.now() });
      store.set(demo ? "sel-live-rooms-demo" : "sel-live-rooms", list.slice(0, 8));
    },
    forgetRoom(code) {
      store.set(demo ? "sel-live-rooms-demo" : "sel-live-rooms", api.myRooms().filter((r) => r.code !== code));
    },

    /* 주소 만들기 */
    url(page, code) {
      const u = new URL(page, location.href);
      u.search = "";
      if (code) u.searchParams.set("room", code);
      if (demo) u.searchParams.set("demo", "");
      return u.href.replace(/demo=(&|$)/, "demo$1");
    },

    /* QR 코드 (SVG 글자) */
    qrSVG(text) {
      const qr = qrcode(0, "M");
      qr.addData(text); qr.make();
      return qr.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
    },
  };
  return api;
})();
