(() => {
  "use strict";

  // =========================================================================
  // Constants & Defaults
  // =========================================================================
  const STORAGE_KEY = "daily_workout_grid_v2";
  const AUTH_STORAGE_KEY = "daily_workout_grid_auth_v1";
  const GEMINI_KEY_STORAGE = "daily_workout_grid_gemini_key_v1";
  const API_BASE = (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1" || window.location.hostname.endsWith(".pages.dev"))
    ? ""
    : "https://daily-workout-grid.pages.dev";
  const AUTHORIZED_EMAILS = {
    "denniswa@gmail.com": "weirong",
    "denniswa@gamil.com": "weirong",
    "supper889988@gmail.com": "mingyi"
  };

  const BROWSER_VOICE_PRESETS = [
    { id: "random",     label: "隨機輪換（每次不同語調）", pitch: 1.18, rate: 1.0,  volume: 0.95 },
    { id: "cheerful",   label: "元氣活潑女聲（預設）",     pitch: 1.24, rate: 1.06, volume: 1.0  },
    { id: "gentle",     label: "甜美輕聲女聲",             pitch: 1.14, rate: 0.92, volume: 0.85 },
    { id: "soft",       label: "溫柔耳語女聲",             pitch: 1.06, rate: 0.86, volume: 0.80 },
    { id: "energetic",  label: "活力播報女聲",             pitch: 1.30, rate: 1.10, volume: 1.0  },
    { id: "coach",      label: "沉穩教練男聲",             pitch: 0.82, rate: 0.98, volume: 1.0  }
  ];

  const GEMINI_VOICES = [
    { id: "random",  label: "隨機輪換（每次不同 AI 聲線）", style: "warm, sweet and encouraging young female voice in Taiwanese Mandarin" },
    { id: "Aoede",   label: "Aoede · 甜美柔和女聲",         style: "sweet, soft and gentle female voice in Taiwanese Mandarin" },
    { id: "Kore",    label: "Kore · 溫柔知性女聲",          style: "warm, calm and encouraging female voice in Taiwanese Mandarin" },
    { id: "Leda",    label: "Leda · 輕快活潑女聲",          style: "cheerful, cute and bright young female voice in Taiwanese Mandarin" },
    { id: "Zephyr",  label: "Zephyr · 明亮元氣女聲",        style: "energetic, upbeat and smiling female voice in Taiwanese Mandarin" },
    { id: "Autonoe", label: "Autonoe · 溫暖親切女聲",       style: "friendly, affectionate and soft-spoken female voice in Taiwanese Mandarin" },
    { id: "Puck",    label: "Puck · 陽光活力男聲",          style: "upbeat, energetic and motivating male coach voice in Taiwanese Mandarin" },
    { id: "Fenrir",  label: "Fenrir · 沉穩教練男聲",        style: "deep, steady and motivating fitness coach voice in Taiwanese Mandarin" }
  ];
  const POINTS_PER_EXERCISE = 20;
  const FULL_SCORE_POINTS = 100; // 任意完成 5 項 = 100 分 = 100%
  const TARGETS_VERSION = 4;

  const DEFAULT_EXERCISES = [
    { id: "pushup",      category: "base",       name: "伏地挺身",   target: 50,  color: "#34D399", aliases: ["伏地挺身", "伏地", "pushup", "俯臥撐"] },
    { id: "pullup",      category: "base",       name: "單槓",       target: 20,  color: "#22D3EE", aliases: ["單槓", "引體", "引體向上", "pullup"] },
    { id: "jacks",       category: "base",       name: "慢速開合跳", target: 100, color: "#FFD41F", aliases: ["慢速開合跳", "開合跳", "jacks"] },
    { id: "situps",      category: "base",       name: "仰臥起坐",   target: 100, color: "#FF77B7", aliases: ["仰臥起坐", "仰臥", "腹肌", "situps"] },
    { id: "dumbbell",    category: "base",       name: "啞鈴高舉",   target: 50,  color: "#B49BFF", aliases: ["啞鈴高舉", "啞鈴", "高舉", "dumbbell"] },
    {
      id: "kb_around", category: "kettlebell", name: "壺鈴環繞", target: 60, color: "#2EE6A8",
      aliases: ["壺鈴環繞", "環繞"],
      img: "./assets/kettlebell/kb-around.jpg",
      benefit: "訓練核心與肩部穩定",
      cue: "壺鈴貼身繞腰、流暢換手",
      steps: ["雙腳與肩同寬站直，雙手在身前握住壺鈴。", "壺鈴繞過腰後傳到另一手，腰腹收緊，身體不跟著扭。", "左右方向各繞一半次數，節奏平穩。"],
      breathing: "自然呼吸，換手時輕吐氣。",
      mistakes: "用手臂甩壺鈴、腰部過度扭轉、壺鈴離身體太遠。"
    },
    {
      id: "kb_swing", category: "kettlebell", name: "壺鈴搖擺", target: 60, color: "#22D3EE",
      aliases: ["壺鈴搖擺", "搖擺"],
      img: "./assets/kettlebell/kb-swing.jpg",
      benefit: "訓練臀大肌、腿後側與背部",
      cue: "屈髖後推、臀部發力頂出",
      steps: ["雙腳略寬於肩，壺鈴放在雙腳前方。", "屈髖後推、背打直，雙手握把把壺鈴盪回胯下。", "臀部用力頂出站直，壺鈴靠慣性盪到胸高。"],
      breathing: "下盪吸氣，頂髖站直時短促吐氣。",
      mistakes: "用手臂抬壺鈴、蹲成深蹲、塌腰或聳肩。"
    },
    {
      id: "kb_clean", category: "kettlebell", name: "單臂推舉", target: 30, color: "#FACC15",
      aliases: ["單臂推舉", "推舉", "壺鈴推舉", "單手推舉"],
      img: "./assets/kettlebell/kb-press.jpg",
      benefit: "訓練三角肌、三頭肌與單側核心抗側屈",
      cue: "核心收緊、垂直上推不歪腰、左右各半",
      steps: ["雙腳與肩同寬站穩，單手將壺鈴架於肩前（壺身自然靠在前臂外側），另一手自然張開平衡。", "核心與臀部收緊，垂直向上推舉過頭至手臂伸直，手腕保持中立。", "控制速度沿原路下放回肩前，左右手各完成一半次數（各 15 下）。"],
      breathing: "向上推舉吐氣，下放回肩前吸氣。",
      mistakes: "身體向對側過度歪斜、折腰挺肚、手腕往後翻折。"
    },
    {
      id: "kb_side", category: "kettlebell", name: "壺鈴側擺", target: 50, color: "#F472B6",
      aliases: ["壺鈴側擺", "側擺"],
      img: "./assets/kettlebell/kb-side.jpg",
      benefit: "訓練腹斜肌、核心與臀部",
      cue: "轉髖帶動、不甩手臂",
      steps: ["雙腳站穩，雙手握壺鈴在身前。", "轉髖帶動壺鈴擺向一側，腳跟可自然跟著轉。", "核心收緊把壺鈴帶回中間，再擺另一側，左右平均分配。"],
      breathing: "擺出吐氣，回中吸氣。",
      mistakes: "只甩手臂、扭腰過大、膝蓋內夾。"
    },
    {
      id: "kb_squat", category: "kettlebell", name: "壺鈴深蹲", target: 40, color: "#A78BFA",
      aliases: ["壺鈴深蹲", "深蹲"],
      img: "./assets/kettlebell/kb-squat.jpg",
      benefit: "訓練股四頭肌、臀大肌與核心",
      cue: "抱壺鈴貼胸、腰背挺直",
      steps: ["雙手抱壺鈴貼胸前，雙腳與肩同寬。", "臀部後坐下蹲，膝蓋方向跟腳尖一致。", "腳掌踩穩站起，臀部收緊。"],
      breathing: "下蹲吸氣，站起吐氣。",
      mistakes: "塌腰、膝蓋內夾、腳跟離地。"
    },
    {
      id: "kb_pull", category: "kettlebell", name: "壺鈴提拉", target: 40, color: "#FB923C",
      aliases: ["壺鈴提拉", "提拉"],
      img: "./assets/kettlebell/kb-pull.jpg",
      benefit: "訓練三角肌與斜方肌上束",
      cue: "雙肘領先、貼身往上提",
      steps: ["站直雙手握把，壺鈴垂在身前。", "雙肘向外上方領先，把壺鈴貼身提至胸口高度。", "肩膀不聳到耳朵，控制速度慢慢下放。"],
      breathing: "上提吐氣，下放吸氣。",
      mistakes: "手腕先彎、用腰後仰借力、提得比胸口高很多。"
    },
    {
      id: "kb_thruster", category: "kettlebell", name: "壺鈴過頭", target: 40, color: "#F87171",
      aliases: ["壺鈴過頭", "過頭", "三頭肌", "三頭", "過頭臂屈伸"],
      img: "./assets/kettlebell/kb-overhead.jpg",
      benefit: "訓練肱三頭肌（手臂後側）與核心穩定",
      cue: "大臂夾緊貼耳、僅前臂伸展上推、核心收緊不折腰",
      steps: ["雙腳與肩同寬站穩，雙手握住壺鈴把手兩側舉過頭頂。", "大臂固定貼近耳旁，慢慢屈肘將壺鈴下放至頭後側，感受三頭肌拉伸。", "吐氣用三頭肌發力將前臂伸直上推回頭頂，過程手肘不外張、腰部不反折。"],
      breathing: "下放吸氣，上推伸直時吐氣。",
      mistakes: "手肘過度外開、聳肩、用腰部挺肚借力。"
    }
  ];

  const CHEERLEADERS = [
    {
      id: 1,
      name: "小晴",
      img: "./assets/cheer/cheer-1.jpg",
      voiceLabel: "🎙️ 開心元氣語調",
      pitch: 1.22,
      rate: 1.06,
      volume: 1.0,
      style: "cheerful"
    },
    {
      id: 2,
      name: "芸希",
      img: "./assets/cheer/cheer-2.jpg",
      voiceLabel: "🎙️ 甜美輕聲語調",
      pitch: 1.14,
      rate: 0.92,
      volume: 0.85,
      style: "gentle"
    },
    {
      id: 3,
      name: "語彤",
      img: "./assets/cheer/cheer-3.jpg",
      voiceLabel: "🎙️ 活潑甜美語調",
      pitch: 1.28,
      rate: 1.08,
      volume: 1.0,
      style: "energetic"
    },
    {
      id: 4,
      name: "知夏",
      img: "./assets/cheer/cheer-4.jpg",
      voiceLabel: "🎙️ 溫柔耳語語調",
      pitch: 1.08,
      rate: 0.88,
      volume: 0.82,
      style: "soft"
    }
  ];

  const DOW_ZH = ["日", "一", "二", "三", "四", "五", "六"];

  // =========================================================================
  // Date Helpers
  // =========================================================================
  function formatDateKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function parseDateKey(key) {
    const [y, m, d] = key.split("-").map(Number);
    return new Date(y, m - 1, d);
  }

  function addDays(key, delta) {
    const d = parseDateKey(key);
    d.setDate(d.getDate() + delta);
    return formatDateKey(d);
  }

  function todayKey() {
    return formatDateKey(new Date());
  }

  function formatDisplayDate(key) {
    const d = parseDateKey(key);
    return `${d.getMonth() + 1}月${d.getDate()}日 (${DOW_ZH[d.getDay()]})`;
  }

  function nowTimeLabel() {
    const n = new Date();
    return `${String(n.getHours()).padStart(2, "0")}:${String(n.getMinutes()).padStart(2, "0")}`;
  }

  // =========================================================================
  // Default State & Persistence
  // =========================================================================
  function createEmptyDay() {
    const empty = {};
    DEFAULT_EXERCISES.forEach((e) => { empty[e.id] = 0; });
    return {
      mingyi: { ...empty },
      weirong: { ...empty }
    };
  }

  function createInitialState() {
    const today = todayKey();
    const day = createEmptyDay();
    // Match the initial screenshot feel: 明翊 18 下, 偉榮 10 下
    day.mingyi.pushup = 10;
    day.mingyi.pullup = 8;
    day.weirong.pushup = 10;

    return {
      users: {
        mingyi: { id: "mingyi", name: "明翊" },
        weirong: { id: "weirong", name: "偉榮" }
      },
      exercises: DEFAULT_EXERCISES.map((e) => ({ ...e })),
      records: {
        [today]: day
      },
      activities: [
        { id: "init-2", date: today, time: nowTimeLabel(), userId: "weirong", text: "偉榮 伏地挺身 +10（10/50）" },
        { id: "init-1", date: today, time: nowTimeLabel(), userId: "mingyi", text: "明翊 完成 伏地挺身 10 下、單槓 8 下" }
      ],
      settings: {
        cheerMode: "every", // "every" | "milestone" | "off"
        voiceEnabled: true,
        ttsEngine: "browser", // "browser" | "gemini-3.8-flash-tts" | "gemini-3.8-pro-tts"
        voiceModel: "random",
        sfxEnabled: true,
        reminderEnabled: false
      }
    };
  }

  let state = createInitialState();
  let activeUser = "weirong";
  let currentAuth = null; // { userId: "mingyi" | "weirong", email: string }
  let selectedDate = todayKey();
  let activeTab = "grid";
  let activeCategory = "base"; // "base" | "kettlebell" | "all"
  let rateMode = "personal"; // "personal" | "compare"
  let rateRange = "day";     // "day" | "week" | "month"
  let rateOffset = 0;        // 0 = today / current week / current month
  let rateFocusKey = null;   // selected point label/date on curve chart
  let serverOnline = false;
  let pendingWrites = 0;
  let lastCheerId = null;
  let lastSpokenText = "";
  let lastCheerProfile = CHEERLEADERS[0];
  let undoSnapshot = null;
  let toastTimer = null;
  let reminderTimer = null;
  let audioCtx = null;
  let currentAudioEl = null;
  let deferredInstallPrompt = null;

  function getSavedGeminiKey() {
    try { return localStorage.getItem(GEMINI_KEY_STORAGE) || ""; } catch (_) { return ""; }
  }

  function saveGeminiKey(key) {
    try {
      const trimmed = String(key || "").trim();
      if (trimmed) localStorage.setItem(GEMINI_KEY_STORAGE, trimmed);
      else localStorage.removeItem(GEMINI_KEY_STORAGE);
    } catch (_) {}
  }

  // =========================================================================
  // State Utilities
  // =========================================================================
  function getTotalTarget() {
    return FULL_SCORE_POINTS; // 任意完成 5 項 = 100 積分 = 100%
  }

  function ensureDayRecord(dateKey) {
    if (!state.records[dateKey]) {
      state.records[dateKey] = createEmptyDay();
    }
    ["mingyi", "weirong"].forEach((uid) => {
      if (!state.records[dateKey][uid]) state.records[dateKey][uid] = {};
      state.exercises.forEach((ex) => {
        if (typeof state.records[dateKey][uid][ex.id] !== "number") {
          state.records[dateKey][uid][ex.id] = 0;
        }
      });
    });
    return state.records[dateKey];
  }

  function getExercisePoints(ex, count) {
    if (!ex || !ex.target) return 0;
    const clamped = Math.min(ex.target, Math.max(0, Number(count || 0)));
    return (clamped / ex.target) * POINTS_PER_EXERCISE;
  }

  function getUserDayTotal(userId, dateKey) {
    const day = state.records[dateKey];
    if (!day || !day[userId]) return 0;
    let pts = 0;
    state.exercises.forEach((ex) => {
      pts += getExercisePoints(ex, day[userId][ex.id] || 0);
    });
    return Math.round(pts);
  }

  function getUserCompletedCount(userId, dateKey) {
    const day = state.records[dateKey];
    if (!day || !day[userId]) return 0;
    return state.exercises.filter((ex) => (day[userId][ex.id] || 0) >= ex.target).length;
  }

  function getUserPct(userId, dateKey) {
    const pts = getUserDayTotal(userId, dateKey);
    return Math.round((pts / FULL_SCORE_POINTS) * 100);
  }

  function saveLocal() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function loadLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.records && parsed.users) {
        state = mergeState(parsed);
        return true;
      }
    } catch (_) {}
    return false;
  }

  function mergeState(incoming) {
    const base = createInitialState();
    const needsKbMigration = Number(incoming.targetsVersion || 0) < TARGETS_VERSION;
    const incomingById = new Map((Array.isArray(incoming.exercises) ? incoming.exercises : []).map((e) => [e.id, e]));
    const mergedExercises = DEFAULT_EXERCISES.map((def) => {
      const inc = incomingById.get(def.id);
      if (!inc) return { ...def };
      const target = (needsKbMigration && def.category === "kettlebell")
        ? def.target
        : Number(inc.target || def.target);
      return { ...def, target };
    });
    return {
      targetsVersion: TARGETS_VERSION,
      users: {
        mingyi: { id: "mingyi", name: incoming.users?.mingyi?.name || "明翊" },
        weirong: { id: "weirong", name: incoming.users?.weirong?.name || "偉榮" }
      },
      exercises: mergedExercises,
      records: incoming.records || base.records,
      activities: Array.isArray(incoming.activities) ? incoming.activities : [],
      settings: { ...base.settings, ...(incoming.settings || {}) }
    };
  }

  async function syncFromServer() {
    if (pendingWrites > 0) return false;
    try {
      const res = await fetch(`${API_BASE}/api/state`, { cache: "no-store" });
      if (!res.ok) throw new Error("offline");
      const data = await res.json();
      if (data && data.state && pendingWrites === 0) {
        // Keep local personal voice/cheer preferences while syncing shared workout records
        const localSettings = { ...(state.settings || {}) };
        state = mergeState(data.state);
        state.settings = { ...state.settings, ...localSettings };
        saveLocal();
        setSyncStatus(true, "即時雲端同步中");
        renderAll();
        return true;
      }
    } catch (_) {
      setSyncStatus(false, "與你分享 · 本機儲存");
    }
    return false;
  }

  function loadAuth() {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.email) {
        const uid = resolveUserByEmail(parsed.email);
        if (uid) {
          currentAuth = { userId: uid, email: parsed.email.trim().toLowerCase() };
          activeUser = uid;
        }
      }
    } catch (_) {}
  }

  function saveAuth() {
    try {
      if (currentAuth) {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(currentAuth));
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch (_) {}
  }

  function resolveUserByEmail(email) {
    const normalized = String(email || "").trim().toLowerCase();
    return AUTHORIZED_EMAILS[normalized] || null;
  }

  function canEditUser(userId) {
    return !!(currentAuth && currentAuth.userId === userId);
  }

  function requireEditPermission(userId) {
    if (canEditUser(userId)) return true;
    const targetName = state.users[userId].name;
    if (!currentAuth) {
      showToast(`🔒 請先用「${targetName}」的 Email 登入才能修改`);
      openAuthModal();
    } else {
      const myName = state.users[currentAuth.userId].name;
      showToast(`🔒 目前登入為「${myName}」，僅能修改${myName}自己的紀錄`);
    }
    return false;
  }

  function openAuthModal() {
    const modal = document.getElementById("auth-modal");
    const errEl = document.getElementById("auth-error");
    const statusBox = document.getElementById("auth-logged-in-box");
    const input = document.getElementById("auth-email-input");

    errEl.classList.add("hidden");
    errEl.textContent = "";

    if (currentAuth) {
      statusBox.classList.remove("hidden");
      document.getElementById("auth-current-name").textContent = state.users[currentAuth.userId].name;
      document.getElementById("auth-current-email").textContent = currentAuth.email;
      input.value = "";
    } else {
      statusBox.classList.add("hidden");
      input.value = "";
    }

    modal.classList.remove("hidden");
    setTimeout(() => input.focus(), 60);
  }

  function closeAuthModal() {
    document.getElementById("auth-modal").classList.add("hidden");
  }

  function loginWithEmail(rawEmail) {
    const normalized = String(rawEmail || "").trim().toLowerCase();
    const uid = resolveUserByEmail(normalized);
    const errEl = document.getElementById("auth-error");

    if (!uid) {
      errEl.textContent = "此 Email 不在授權名單內，請輸入偉榮或明翊的專屬 Email。";
      errEl.classList.remove("hidden");
      return false;
    }

    currentAuth = { userId: uid, email: normalized };
    activeUser = uid;
    saveAuth();
    closeAuthModal();
    renderAll();
    showToast(`✅ 已登入「${state.users[uid].name}」，現在可以記錄你的進度！`);
    return true;
  }

  function logoutAccount() {
    currentAuth = null;
    saveAuth();
    closeAuthModal();
    renderAll();
    showToast("已登出帳號，目前為唯讀檢視模式");
  }

  async function pushToServer(endpoint, payload) {
    saveLocal();
    pendingWrites++;
    try {
      const headers = { "Content-Type": "application/json" };
      if (currentAuth?.email) {
        headers["X-User-Email"] = currentAuth.email;
      }
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        headers,
        body: JSON.stringify({ ...payload, actorEmail: currentAuth?.email || "" })
      });
      if (res.status === 403) {
        showToast("🔒 伺服器拒絕修改：帳號權限不符");
        pendingWrites = Math.max(0, pendingWrites - 1);
        // Preload cheerleader portraits so modal opens instantaneously
    CHEERLEADERS.forEach((c) => {
      const preload = new Image();
      preload.src = c.img;
    });

    await syncFromServer();
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (data && data.state && pendingWrites <= 1) {
          const localSettings = { ...(state.settings || {}) };
          state = mergeState(data.state);
          state.settings = { ...state.settings, ...localSettings };
          saveLocal();
          renderAll();
        }
        setSyncStatus(true, "即時雲端同步中");
      }
    } catch (_) {
      setSyncStatus(false, "與你分享 · 本機儲存");
    } finally {
      pendingWrites = Math.max(0, pendingWrites - 1);
    }
  }

  function setSyncStatus(online, text) {
    serverOnline = online;
    const dot = document.getElementById("sync-dot");
    const label = document.getElementById("sync-status-text");
    if (dot) {
      dot.classList.toggle("online", online);
      dot.classList.toggle("local", !online);
    }
    if (label) label.textContent = text;
  }

  // =========================================================================
  // Audio SFX & Sweet Female Voice Synthesis
  // =========================================================================
  function playChime(type = "tap") {
    if (!state.settings.sfxEnabled) return;
    try {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === "suspended") audioCtx.resume();
      const now = audioCtx.currentTime;

      const notes = type === "full"
        ? [523.25, 659.25, 783.99, 1046.5]
        : type === "done"
          ? [587.33, 880]
          : [660];

      notes.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.24);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.26);
      });
    } catch (_) {}
  }

  function getChineseSystemVoices() {
    if (!("speechSynthesis" in window)) return [];
    const voices = window.speechSynthesis.getVoices() || [];
    return voices.filter((v) => /zh|tw|hk|cmn/i.test(v.lang));
  }

  function pickSweetFemaleVoice() {
    const zhVoices = getChineseSystemVoices();
    const preferred = zhVoices.filter((v) =>
      /hsiao|mei|yaoyao|xiaoxiao|xiaoyi|ting|sinji|female|女/i.test(v.name)
    );
    const pool = preferred.length ? preferred : zhVoices;
    if (!pool.length) return null;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function stopAllSpeech() {
    if ("speechSynthesis" in window) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
    if (currentAudioEl) {
      try {
        currentAudioEl.pause();
        currentAudioEl.currentTime = 0;
      } catch (_) {}
      currentAudioEl = null;
    }
  }

  function speakBrowserTTS(text, profile, overrideModel = null) {
    if (!("speechSynthesis" in window)) return;
    try {
      stopAllSpeech();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "zh-TW";

      const selectedModel = overrideModel || state.settings.voiceModel || "random";
      if (selectedModel.startsWith("sys:")) {
        const voiceName = selectedModel.slice(4);
        const match = getChineseSystemVoices().find((v) => v.name === voiceName);
        if (match) u.voice = match;
        u.pitch = 1.05;
        u.rate = 1.0;
        u.volume = 1.0;
      } else if (selectedModel !== "random") {
        const preset = BROWSER_VOICE_PRESETS.find((p) => p.id === selectedModel);
        const voice = pickSweetFemaleVoice();
        if (voice) u.voice = voice;
        u.pitch = preset ? preset.pitch : profile.pitch;
        u.rate = preset ? preset.rate : profile.rate;
        u.volume = preset ? preset.volume : profile.volume;
      } else {
        const voice = pickSweetFemaleVoice();
        if (voice) u.voice = voice;
        u.pitch = profile.pitch;
        u.rate = profile.rate;
        u.volume = profile.volume;
      }
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }

  async function speakGeminiTTS(text, profile, engineOverride = null, modelOverride = null, keyOverride = null) {
    const apiKey = (keyOverride !== null ? keyOverride : getSavedGeminiKey()).trim();
    if (!apiKey) {
      speakBrowserTTS(text, profile);
      return false;
    }

    const engine = engineOverride || state.settings.ttsEngine || "gemini-3.8-flash-tts";
    let voiceId = modelOverride || state.settings.voiceModel || "random";
    let voiceMeta = GEMINI_VOICES.find((v) => v.id === voiceId);
    if (!voiceMeta || voiceId === "random") {
      const pool = GEMINI_VOICES.filter((v) => v.id !== "random" && v.id !== "Puck" && v.id !== "Fenrir");
      voiceMeta = pool[Math.floor(Math.random() * pool.length)] || GEMINI_VOICES[1];
      voiceId = voiceMeta.id;
    }

    try {
      stopAllSpeech();
      const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          model: engine,
          input: [{
            type: "user_input",
            content: [{
              type: "text",
              text,
              annotations: [{
                type: "speech_metadata",
                style: voiceMeta.style
              }]
            }]
          }],
          response_format: { type: "audio" },
          generation_config: {
            speech_config: [{ voice: voiceId }]
          }
        })
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      // Extract base64 WAV audio from REST response steps[].content[]
      let audioB64 = data?.output_audio?.data || null;
      if (!audioB64 && Array.isArray(data?.steps)) {
        for (const step of data.steps) {
          for (const item of step.content || []) {
            if (item.type === "audio" && item.data) {
              audioB64 = item.data;
            }
          }
        }
      }
      if (!audioB64) throw new Error("No audio data returned");

      const audio = new Audio(`data:audio/wav;base64,${audioB64}`);
      currentAudioEl = audio;
      await audio.play();
      return true;
    } catch (err) {
      console.warn("Gemini TTS fallback to browser TTS:", err);
      speakBrowserTTS(text, profile);
      return false;
    }
  }

  function speakCheer(text, profile) {
    lastSpokenText = text;
    lastCheerProfile = profile;
    if (!state.settings.voiceEnabled) return;

    const engine = state.settings.ttsEngine || "browser";
    if (engine.startsWith("gemini-")) {
      speakGeminiTTS(text, profile);
    } else {
      speakBrowserTTS(text, profile);
    }
  }

  function pickNextCheerleader() {
    const candidates = CHEERLEADERS.filter((c) => c.id !== lastCheerId);
    const chosen = candidates[Math.floor(Math.random() * candidates.length)] || CHEERLEADERS[0];
    lastCheerId = chosen.id;
    return chosen;
  }

  function buildCheerMessage(userId, exName, delta, isExDone, isAllDone) {
    const uName = state.users[userId].name;
    const otherId = userId === "mingyi" ? "weirong" : "mingyi";
    const otherName = state.users[otherId].name;
    const myTotal = getUserDayTotal(userId, selectedDate);
    const otherTotal = getUserDayTotal(otherId, selectedDate);
    const totalTarget = getTotalTarget();
    const rem = Math.max(0, totalTarget - myTotal);

    if (isAllDone) {
      const lines = [
        `${uName}太棒了！今日 ${totalTarget} 下全部滿分達成，你好自律喔，給你一個大大的擁抱！`,
        `哇～${uName}今天直接滿分過關！流汗的你最有魅力了，明天也要繼續保持喔！`
      ];
      return lines[Math.floor(Math.random() * lines.length)];
    }

    if (isExDone) {
      return `${uName}好厲害！「${exName}」全部完成了耶！今天已經累積 ${myTotal} 下，離滿分只剩 ${rem} 下囉，加油！`;
    }

    if (myTotal > otherTotal && myTotal - delta <= otherTotal) {
      return `耶！${uName}剛剛${exName}加了 ${delta} 下，成功反超${otherName}了！保持這個氣勢衝向滿分吧！`;
    }

    const lines = [
      `${uName}辛苦囉～剛剛${exName}又多做了 ${delta} 下，每一格亮起來都超有成就感的，我陪你一起加油！`,
      `做得好棒喔 ${uName}！已經累積 ${myTotal} 下了，慢慢來沒關係，我一直在旁邊幫你打氣喔！`,
      `${uName}超棒的！${exName}再接再厲，還差 ${rem} 下就滿分囉，你一定可以的！`,
      `輕聲跟你說一聲：${uName}今天真的很努力呢，${exName}加 ${delta} 下，繼續加油喔！`
    ];
    return lines[Math.floor(Math.random() * lines.length)];
  }

  function showCheerModal({ userId, exName = "運動", delta = 0, isExDone = false, isAllDone = false, force = false }) {
    const mode = state.settings.cheerMode;
    if (!force) {
      if (mode === "off") return;
      if (mode === "milestone" && !isExDone && !isAllDone) return;
    }

    const profile = pickNextCheerleader();
    const message = buildCheerMessage(userId, exName, delta, isExDone, isAllDone);
    const modal = document.getElementById("cheer-modal");
    const img = document.getElementById("cheer-img");

    img.src = profile.img;
    img.onerror = () => {
      // Graceful fallback SVG avatar if image hasn't loaded
      img.src = `data:image/svg+xml;utf8,${encodeURIComponent(
        `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 300'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0%' stop-color='#1e2948'/><stop offset='100%' stop-color='#0f1526'/></linearGradient></defs><rect width='300' height='300' fill='url(#g)'/><text x='150' y='165' text-anchor='middle' font-size='84'>✨</text></svg>`
      )}`;
    };

    document.getElementById("cheer-name").textContent = `${profile.name} · AI 加油夥伴`;
    document.getElementById("cheer-voice-tag").textContent = profile.voiceLabel;
    document.getElementById("cheer-milestone").textContent = isAllDone
      ? "🏆 今日滿分！"
      : isExDone
        ? `🎉 ${exName}達標`
        : delta > 0
          ? `${exName} +${delta}`
          : "💖 隨時打氣";
    document.getElementById("cheer-message").textContent = message;

    modal.classList.remove("hidden");
    speakCheer(message, profile);
  }

  function closeCheerModal() {
    document.getElementById("cheer-modal").classList.add("hidden");
    stopAllSpeech();
  }

  // =========================================================================
  // Confetti Celebration
  // =========================================================================
  function launchConfetti() {
    const canvas = document.getElementById("confetti-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ["#34D399", "#22D3EE", "#FFD41F", "#FF77B7", "#B49BFF", "#FFFFFF"];
    const pieces = Array.from({ length: 85 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 140,
      w: 6 + Math.random() * 6,
      h: 4 + Math.random() * 5,
      vx: (Math.random() - 0.5) * 4,
      vy: 3 + Math.random() * 5,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.25,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    let frame = 0;
    function tick() {
      frame++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (frame < 110) {
        requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }
    requestAnimationFrame(tick);
  }

  // =========================================================================
  // Toast & Undo
  // =========================================================================
  function showToast(text, allowUndo = false) {
    const toast = document.getElementById("toast");
    const toastText = document.getElementById("toast-text");
    const undoBtn = document.getElementById("toast-undo");
    toastText.textContent = text;
    undoBtn.classList.toggle("hidden", !allowUndo);
    toast.classList.remove("hidden");

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.add("hidden");
      undoSnapshot = null;
    }, allowUndo ? 5500 : 2600);
  }

  // =========================================================================
  // Core Workout Mutations
  // =========================================================================
  function addActivity(userId, text) {
    state.activities.unshift({
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: selectedDate,
      time: nowTimeLabel(),
      userId,
      text
    });
    if (state.activities.length > 60) {
      state.activities = state.activities.slice(0, 60);
    }
  }

  function updateExerciseReps(userId, exId, newVal, sourceLabel = "") {
    if (!requireEditPermission(userId)) return;
    const day = ensureDayRecord(selectedDate);
    const ex = state.exercises.find((e) => e.id === exId);
    if (!ex) return;

    const prev = day[userId][exId] || 0;
    const clamped = Math.max(0, Math.min(ex.target, Math.round(newVal)));
    const delta = clamped - prev;
    if (delta === 0) return;

    const prevTotal = getUserDayTotal(userId, selectedDate);
    day[userId][exId] = clamped;
    const newTotal = getUserDayTotal(userId, selectedDate);
    const totalTarget = getTotalTarget();

    const isExDone = prev < ex.target && clamped >= ex.target;
    const isAllDone = prevTotal < totalTarget && newTotal >= totalTarget;

    const sign = delta > 0 ? `+${delta}` : `${delta}`;
    const uName = state.users[userId].name;
    addActivity(userId, `${uName} ${ex.name} ${sign}（${clamped}/${ex.target}）${sourceLabel ? ` · ${sourceLabel}` : ""}`);

    renderAll(exId);
    pushToServer("/api/record", {
      date: selectedDate,
      userId,
      exerciseId: exId,
      value: clamped,
      activityText: state.activities[0].text
    });

    if (delta > 0) {
      if (isAllDone) {
        playChime("full");
        launchConfetti();
        showCheerModal({ userId, exName: ex.name, delta, isExDone, isAllDone });
      } else if (isExDone) {
        playChime("done");
        showCheerModal({ userId, exName: ex.name, delta, isExDone, isAllDone });
      } else {
        playChime("tap");
        showCheerModal({ userId, exName: ex.name, delta, isExDone: false, isAllDone: false });
      }
    } else {
      playChime("tap");
    }
  }

  function setFullScore(userId, sourceLabel = "") {
    if (!requireEditPermission(userId)) return;
    const day = ensureDayRecord(selectedDate);
    undoSnapshot = {
      date: selectedDate,
      userId,
      prevRecord: { ...day[userId] }
    };

    // Fill 5 exercises from current category (or base 5 if viewing all) to hit 100 points
    const pool = activeCategory === "kettlebell"
      ? state.exercises.filter((e) => e.category === "kettlebell").slice(0, 5)
      : state.exercises.filter((e) => e.category === "base").slice(0, 5);
    const idsToFill = pool.map((e) => e.id);
    pool.forEach((ex) => {
      day[userId][ex.id] = ex.target;
    });

    const uName = state.users[userId].name;
    addActivity(userId, `${uName} 任選 5 項達標！一鍵滿分（100/100 分）${sourceLabel ? ` · ${sourceLabel}` : ""}`);

    renderAll();
    playChime("full");
    launchConfetti();
    showToast(`🎉 ${uName}今日已滿分 100%！`, true);
    showCheerModal({ userId, exName: "5 項滿分", delta: 100, isExDone: true, isAllDone: true });

    pushToServer("/api/full-score", {
      date: selectedDate,
      userId,
      exerciseIds: idsToFill,
      activityText: state.activities[0].text
    });
  }

  function resetUserToday(userId) {
    if (!requireEditPermission(userId)) return;
    const day = ensureDayRecord(selectedDate);
    undoSnapshot = {
      date: selectedDate,
      userId,
      prevRecord: { ...day[userId] }
    };

    state.exercises.forEach((ex) => {
      day[userId][ex.id] = 0;
    });

    const uName = state.users[userId].name;
    addActivity(userId, `${uName} 已將 ${formatDisplayDate(selectedDate)} 進度歸零`);

    renderAll();
    showToast(`已將 ${uName} 進度歸零`, true);

    pushToServer("/api/reset", {
      date: selectedDate,
      userId,
      activityText: state.activities[0].text
    });
  }

  function restoreUndo() {
    if (!undoSnapshot) return;
    const { date, userId, prevRecord } = undoSnapshot;
    const day = ensureDayRecord(date);
    day[userId] = { ...prevRecord };
    undoSnapshot = null;
    document.getElementById("toast").classList.add("hidden");
    renderAll();
    showToast("已復原剛才的操作");
    pushToServer("/api/sync-state", { state });
  }

  // =========================================================================
  // Rendering
  // =========================================================================
  function renderHeaderAndBanner() {
    const nameA = state.users.mingyi.name;
    const nameB = state.users.weirong.name;
    const totalA = getUserDayTotal("mingyi", selectedDate);
    const totalB = getUserDayTotal("weirong", selectedDate);
    const totalTarget = getTotalTarget();

    const d = parseDateKey(selectedDate);
    document.getElementById("date-label").textContent =
      `${d.getMonth() + 1}/${d.getDate()} (${DOW_ZH[d.getDay()]})`;

    const nextBtn = document.getElementById("btn-next-day");
    nextBtn.disabled = selectedDate >= todayKey();

    const pkBanner = document.getElementById("pk-banner");
    if (totalA >= totalTarget && totalB >= totalTarget) {
      pkBanner.textContent = `🏆 雙人皆滿分！`;
    } else if (totalA > totalB) {
      pkBanner.textContent = `${nameA}領先 ${totalA - totalB} 分，${nameB}追上！`;
    } else if (totalB > totalA) {
      pkBanner.textContent = `${nameB}領先 ${totalB - totalA} 分，${nameA}追上！`;
    } else if (totalA === 0) {
      pkBanner.textContent = `任選 5 項即滿分 100%！`;
    } else {
      pkBanner.textContent = `平手（各 ${totalA} 分）！`;
    }

    const switchHint = document.getElementById("switch-hint");
    if (switchHint) {
      switchHint.textContent = `點上面名字切換，下面格子就是記錄那個人的次數；兩人目標一樣，都是 ${totalTarget} 下。`;
    }
    const infoNames = document.querySelector(".info-names");
    if (infoNames) infoNames.textContent = `${nameA} / ${nameB}`;
  }

  function renderUserCards() {
    const totalTarget = getTotalTarget();
    const totalA = getUserDayTotal("mingyi", selectedDate);
    const totalB = getUserDayTotal("weirong", selectedDate);
    const day = ensureDayRecord(selectedDate);

    [
      { id: "mingyi", suffix: "a", total: totalA, otherTotal: totalB },
      { id: "weirong", suffix: "b", total: totalB, otherTotal: totalA }
    ].forEach(({ id, suffix, total, otherTotal }) => {
      const card = document.getElementById(`card-user-${suffix}`);
      card.classList.toggle("active", activeUser === id);

      document.getElementById(`name-user-${suffix}`).textContent = state.users[id].name;
      const pct = getUserPct(id, selectedDate);
      document.getElementById(`pct-user-${suffix}`).textContent = String(pct);
      document.getElementById(`reps-user-${suffix}`).textContent = `${total}/${totalTarget}分`;
      const rem = Math.max(0, totalTarget - total);
      const doneCnt = getUserCompletedCount(id, selectedDate);
      document.getElementById(`rem-user-${suffix}`).textContent = total > totalTarget
        ? `超標+${total - totalTarget}分`
        : rem === 0
          ? `滿分(${doneCnt}項)`
          : `差${rem}分`;

      const badge = document.getElementById(`badge-user-${suffix}`);
      badge.className = "user-badge";
      if (total > totalTarget) {
        badge.textContent = "超標🔥";
        badge.classList.add("completed");
      } else if (total >= totalTarget) {
        badge.textContent = "滿分";
        badge.classList.add("completed");
      } else if (total > otherTotal) {
        badge.textContent = "領先";
        badge.classList.add("leading");
      } else if (activeUser === id) {
        badge.textContent = "記錄中";
        badge.classList.add("recording");
      } else {
        badge.textContent = total === otherTotal ? "平手" : "追趕中";
        badge.classList.add("recording");
      }

      const miniWrap = document.getElementById(`minibars-user-${suffix}`);
      // Show top 5 exercises by progress (or base 5) as the 5 mini bars
      const sortedEx = [...state.exercises].sort((a, b) => {
        const pa = getExercisePoints(a, day[id][a.id] || 0);
        const pb = getExercisePoints(b, day[id][b.id] || 0);
        return pb - pa;
      }).slice(0, 5);
      miniWrap.innerHTML = sortedEx.map((ex) => {
        const val = Math.min(ex.target, day[id][ex.id] || 0);
        const w = ex.target ? Math.round((val / ex.target) * 100) : 0;
        return `<div class="mini-bar-track"><div class="mini-bar-fill" style="width:${w}%;background:${ex.color}"></div></div>`;
      }).join("");
    });
  }

  function openGuideModal(exId) {
    const ex = state.exercises.find((e) => e.id === exId);
    if (!ex || !ex.steps) return;
    document.getElementById("guide-title").textContent = `${ex.name} · 動作教學`;
    document.getElementById("guide-body").innerHTML = `
      ${ex.img ? `<img class="guide-hero-img" src="${ex.img}" alt="${ex.name}" style="border-color:${ex.color}" />` : ""}
      <div class="guide-benefit-tag">🎯 ${ex.benefit || ""}（滿格 ${ex.target} 下 ＝ 20 積分）</div>
      ${ex.cue ? `<div class="guide-p"><strong>動作要訣：</strong>${ex.cue}</div>` : ""}
      <div class="guide-sec-title">動作步驟</div>
      <ol class="guide-ol">${ex.steps.map((s) => `<li>${s}</li>`).join("")}</ol>
      ${ex.breathing ? `<div class="guide-sec-title">呼吸方式</div><p class="guide-p">${ex.breathing}</p>` : ""}
      ${ex.mistakes ? `<div class="guide-sec-title">常見錯誤</div><p class="guide-p">${ex.mistakes}</p>` : ""}
    `;
    document.getElementById("guide-modal").classList.remove("hidden");
  }

  function renderExerciseGrid(animateExId = null) {
    const day = ensureDayRecord(selectedDate);
    const uName = state.users[activeUser].name;
    const total = getUserDayTotal(activeUser, selectedDate);
    const doneCnt = getUserCompletedCount(activeUser, selectedDate);
    const rem = Math.max(0, FULL_SCORE_POINTS - total);

    document.getElementById("active-grid-title").textContent = `${uName}的格子`;
    document.getElementById("active-grid-summary").textContent =
      rem === 0 ? `${total} 分 (${doneCnt}項) · 🎉 滿分` : `${total}/100 分 · 差 ${rem} 分（任選5項）`;

    document.getElementById("btn-full-score").textContent = `${uName}任選 5 項，一鍵滿分`;

    // Category filter active states
    document.getElementById("cat-base").classList.toggle("active", activeCategory === "base");
    document.getElementById("cat-kettlebell").classList.toggle("active", activeCategory === "kettlebell");
    document.getElementById("cat-all").classList.toggle("active", activeCategory === "all");

    const visibleExercises = activeCategory === "all"
      ? state.exercises
      : state.exercises.filter((e) => e.category === activeCategory);

    const container = document.getElementById("exercise-list");
    container.innerHTML = visibleExercises.map((ex) => {
      const cur = Math.min(ex.target, day[activeUser][ex.id] || 0);
      const isDone = cur >= ex.target;
      const pts = Math.round(getExercisePoints(ex, cur));
      const perCell = ex.target / 10;

      const tilesHtml = Array.from({ length: 10 }, (_, idx) => {
        const cellEnd = (idx + 1) * perCell;
        const cellStart = idx * perCell;
        let cls = "grid-tile";
        let style = "";
        if (cur >= cellEnd - 1e-6) {
          cls += " filled";
          if (animateExId === ex.id && cur - cellEnd < perCell * 2) cls += " pop";
        } else if (cur > cellStart) {
          const frac = Math.round(((cur - cellStart) / perCell) * 100);
          cls += " partial";
          style = `--fill-pct:${frac}%`;
        }
        return `<button class="${cls}" style="${style}" data-ex="${ex.id}" data-cell="${idx + 1}" type="button" aria-label="${ex.name} 第 ${idx + 1} 格"></button>`;
      }).join("");

      const thumbHtml = ex.img
        ? `<button class="ex-thumb-btn" data-guide="${ex.id}" type="button" title="查看${ex.name}動作教學"><img class="ex-thumb-img" src="${ex.img}" alt="${ex.name}" /></button>`
        : "";

      return `
        <article class="exercise-card compact-row-card ${isDone ? "done" : ""}" style="--ex-color:${ex.color}">
          <div class="ex-compact-head">
            <div class="ex-compact-left">
              ${thumbHtml}
              <span class="exercise-name">${ex.name}</span>
              ${isDone ? `<span class="exercise-done-pill">✓</span>` : ""}
            </div>
            <div class="ex-compact-right num-font">
              <span class="exercise-counter-cur">${cur}</span><span class="exercise-counter-max">/${ex.target}</span>
              <span class="ex-pts-tag">${pts}分</span>
            </div>
          </div>
          <div class="tile-grid compact">${tilesHtml}</div>
          <div class="ex-five-btns">
            <button class="ex-btn ex-btn-minus" data-ex="${ex.id}" data-delta="-5" ${cur <= 0 ? "disabled" : ""} type="button">-5</button>
            <button class="ex-btn ex-btn-minus" data-ex="${ex.id}" data-delta="-1" ${cur <= 0 ? "disabled" : ""} type="button">-1</button>
            <button class="ex-btn ex-btn-plus0" data-ex="${ex.id}" data-delta="1" type="button">+1</button>
            <button class="ex-btn ex-btn-plus1" data-ex="${ex.id}" data-delta="5" type="button">+5</button>
            <button class="ex-btn ex-btn-plus2" data-ex="${ex.id}" data-delta="10" type="button">+10</button>
          </div>
        </article>
      `;
    }).join("");
  }

  function computeStreak(userId) {
    const totalTarget = getTotalTarget();
    let streak = 0;
    let cursor = todayKey();
    // If today isn't full yet, check starting from yesterday
    if (getUserDayTotal(userId, cursor) < totalTarget) {
      cursor = addDays(cursor, -1);
    }
    while (getUserDayTotal(userId, cursor) >= totalTarget) {
      streak++;
      cursor = addDays(cursor, -1);
      if (streak > 365) break;
    }
    return streak;
  }

  function renderHistory() {
    const uName = state.users[activeUser].name;
    const totalTarget = getTotalTarget();
    document.getElementById("history-title").textContent = `${uName}的歷史紀錄`;
    document.getElementById("streak-pill").textContent = `🔥 連續滿分 ${computeStreak(activeUser)} 天`;

    // 7-day strip ending today
    const tKey = todayKey();
    const stripDays = Array.from({ length: 7 }, (_, i) => addDays(tKey, i - 6));
    const stripEl = document.getElementById("week-strip");
    stripEl.innerHTML = stripDays.map((dk) => {
      const d = parseDateKey(dk);
      const pct = getUserPct(activeUser, dk);
      const ringCls = pct >= 100 ? "full" : pct > 0 ? "partial" : "";
      const selCls = dk === selectedDate ? "selected" : "";
      return `
        <button class="week-day-cell ${selCls}" data-date="${dk}" type="button">
          <div class="week-day-dow">${DOW_ZH[d.getDay()]}</div>
          <div class="week-day-ring num-font ${ringCls}">${pct > 100 ? `${pct}%` : pct >= 100 ? "✓" : `${pct}%`}</div>
          <div class="week-day-num num-font">${d.getMonth() + 1}/${d.getDate()}</div>
        </button>
      `;
    }).join("");

    // Past history rows (exclude today if user hasn't any past records, or show past days with > 0)
    const pastKeys = Object.keys(state.records)
      .filter((dk) => dk !== tKey && getUserDayTotal(activeUser, dk) > 0)
      .sort((a, b) => (a < b ? 1 : -1));

    const listEl = document.getElementById("history-list");
    if (!pastKeys.length) {
      listEl.innerHTML = `<div class="history-empty">${uName}還沒有歷史紀錄，今天開始第一天！</div>`;
      return;
    }

    listEl.innerHTML = pastKeys.map((dk) => {
      const total = getUserDayTotal(activeUser, dk);
      const pct = getUserPct(activeUser, dk);
      const isFull = total >= totalTarget;
      const rec = state.records[dk][activeUser] || {};
      const chips = state.exercises.map((ex) => {
        const v = rec[ex.id] || 0;
        return `<span class="history-dot-chip"><span class="history-dot" style="background:${ex.color}"></span>${ex.name} ${v}/${ex.target}</span>`;
      }).join("");

      return `
        <div class="history-item" data-date="${dk}">
          <div class="history-item-top">
            <span class="history-date">${formatDisplayDate(dk)}</span>
            <span class="history-score num-font ${isFull ? "full" : ""}">${isFull ? "🏆 滿分 " : ""}${total} / 100 分 (${pct}%)</span>
          </div>
          <div class="history-dots">${chips}</div>
        </div>
      `;
    }).join("");
  }

  function getIntradayCurvePoints(userId, dateKey) {
    const curPct = getUserPct(userId, dateKey);
    const totalTarget = getTotalTarget();
    const isToday = dateKey === todayKey();
    const endLabel = isToday ? nowTimeLabel() : "23:59";

    // Build chronological steps from activities for this user & date
    const acts = state.activities
      .filter((a) => a.date === dateKey && a.userId === userId)
      .slice()
      .reverse();

    if (!acts.length) {
      return {
        startLabel: "00:00",
        endLabel,
        points: [
          { label: "00:00", pct: 0 },
          { label: endLabel, pct: curPct }
        ]
      };
    }

    const startTime = acts[0].time || "00:00";
    const pts = [{ label: startTime, pct: 0 }];
    let running = 0;
    acts.forEach((a) => {
      if (/一鍵滿分|全部做完/.test(a.text)) {
        running = totalTarget;
      } else if (/歸零/.test(a.text)) {
        running = 0;
      } else {
        const m = a.text.match(/([+-]\d+)/);
        if (m) running = Math.max(0, Math.min(totalTarget, running + parseInt(m[1], 10)));
      }
      const p = totalTarget ? Math.round((running / totalTarget) * 100) : 0;
      pts.push({ label: a.time || endLabel, pct: p });
    });

    // Ensure final point matches actual current percentage
    if (pts[pts.length - 1].pct !== curPct) {
      pts.push({ label: endLabel, pct: curPct });
    }
    return { startLabel: startTime, endLabel, points: pts };
  }

  function getRatePeriodDates() {
    const today = new Date();
    const tKey = todayKey();
    if (rateRange === "day") {
      const dk = addDays(tKey, rateOffset);
      const d = parseDateKey(dk);
      const label = rateOffset === 0 ? "今日" : `${d.getMonth() + 1}/${d.getDate()}`;
      return { dates: [dk], label };
    }
    if (rateRange === "week") {
      const endKey = addDays(tKey, rateOffset * 7);
      const dates = Array.from({ length: 7 }, (_, i) => addDays(endKey, i - 6));
      const dStart = parseDateKey(dates[0]);
      const dEnd = parseDateKey(dates[6]);
      const label = `${dStart.getMonth() + 1}/${dStart.getDate()}-${dEnd.getMonth() + 1}/${dEnd.getDate()}`;
      return { dates, label };
    }
    const targetMonthDate = new Date(today.getFullYear(), today.getMonth() + rateOffset, 1);
    const y = targetMonthDate.getFullYear();
    const m = targetMonthDate.getMonth();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const dates = Array.from({ length: daysInMonth }, (_, i) => formatDateKey(new Date(y, m, i + 1)));
    const label = `${y}/${m + 1}月`;
    return { dates, label, year: y, month: m };
  }

  function buildSmoothSplinePath(points, minY, maxY) {
    if (!points.length) return "";
    if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    const clampY = (y) => Math.max(minY, Math.min(maxY, y));
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[Math.max(0, i - 1)];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[Math.min(points.length - 1, i + 2)];
      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = clampY(p1.y + (p2.y - p0.y) / 6);
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = clampY(p2.y - (p3.y - p1.y) / 6);
      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return d;
  }

  function renderPKTab() {
    const nameA = state.users.mingyi.name;
    const nameB = state.users.weirong.name;
    const tKey = todayKey();
    const period = getRatePeriodDates();
    const { dates, label } = period;

    document.getElementById("rate-range-day").classList.toggle("active", rateRange === "day");
    document.getElementById("rate-range-week").classList.toggle("active", rateRange === "week");
    document.getElementById("rate-range-month").classList.toggle("active", rateRange === "month");
    document.getElementById("rate-mode-personal").classList.toggle("active", rateMode === "personal");
    document.getElementById("rate-mode-compare").classList.toggle("active", rateMode === "compare");
    document.getElementById("rate-period-label").textContent = label;
    document.getElementById("btn-rate-next").disabled = rateOffset >= 0;

    // Ultra-Compact SVG geometry for one-screen dashboard
    const svgW = 400;
    const svgH = 114;
    const padL = 12;
    const padR = 40;
    const padT = 10;
    const padB = 20;
    const plotW = svgW - padL - padR;
    const plotH = svgH - padT - padB;
    const baseY = padT + plotH;
    const yAt = (pct) => padT + plotH * (1 - Math.max(0, Math.min(100, pct)) / 100);

    // Zone horizontal dotted lines + right-aligned Y-axis labels
    const zones = [
      { pct: 100, color: "#F87171", text: "100%" },
      { pct: 75,  color: "#F59E0B", text: "75%" },
      { pct: 50,  color: "#34D399", text: "50%" },
      { pct: 25,  color: "#22D3EE", text: "25%" }
    ];
    let gridSvg = "";
    zones.forEach((z) => {
      const yy = yAt(z.pct).toFixed(1);
      gridSvg += `
        <line x1="${padL}" y1="${yy}" x2="${svgW - padR - 6}" y2="${yy}" stroke="${z.color}" stroke-opacity="0.72" stroke-width="1.5" stroke-dasharray="1.6 7" stroke-linecap="round" />
        <text x="${svgW - padR + 4}" y="${(Number(yy) + 4).toFixed(1)}" text-anchor="start" fill="#9AA6C0" font-size="11" font-family="Chakra Petch, monospace">${z.text}</text>
      `;
    });
    // 0% right label
    gridSvg += `<text x="${svgW - padR + 4}" y="${(baseY + 4).toFixed(1)}" text-anchor="start" fill="#6E7A9A" font-size="11" font-family="Chakra Petch, monospace">0%</text>`;

    let startAxisText = "";
    let endAxisText = "";
    let seriesSvg = "";
    let hitColsSvg = "";
    let metaSummary = "";
    let legendHtml = "";

    const renderSeries = (rawPts, strokeRef) => {
      if (!rawPts.length) return "";
      const n = rawPts.length;
      const mapped = rawPts.map((pt, i) => ({
        x: padL + (n > 1 ? (plotW * i) / (n - 1) : plotW / 2),
        y: yAt(pt.pct),
        label: pt.label,
        pct: pt.pct
      }));
      const pathD = buildSmoothSplinePath(mapped, padT, baseY);
      const last = mapped[mapped.length - 1];
      return `
        <path d="${pathD}" fill="none" stroke="${strokeRef}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
        <circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="3.4" fill="${strokeRef}" />
      `;
    };

    if (rateRange === "day") {
      const dk = dates[0];
      if (rateMode === "personal") {
        const uName = state.users[activeUser].name;
        const intra = getIntradayCurvePoints(activeUser, dk);
        startAxisText = intra.startLabel;
        endAxisText = intra.endLabel;
        seriesSvg = renderSeries(intra.points, "url(#zoneLineGrad)");
        metaSummary = `${uName} · ${label}完成 ${getUserPct(activeUser, dk)}%（${getUserDayTotal(activeUser, dk)}/100 分）`;
      } else {
        const intraA = getIntradayCurvePoints("mingyi", dk);
        const intraB = getIntradayCurvePoints("weirong", dk);
        startAxisText = intraA.startLabel < intraB.startLabel ? intraA.startLabel : intraB.startLabel;
        endAxisText = intraA.endLabel;
        seriesSvg = renderSeries(intraA.points, "#FFD41F") + renderSeries(intraB.points, "#22D3EE");
        metaSummary = `${label} · ${nameA} ${getUserPct("mingyi", dk)}% ｜ ${nameB} ${getUserPct("weirong", dk)}%`;
      }
    } else {
      // Week or Month
      const elapsed = dates.filter((dk) => dk <= tKey);
      const d0 = parseDateKey(dates[0]);
      const dLast = parseDateKey(dates[dates.length - 1]);
      startAxisText = rateRange === "week" ? `${d0.getMonth() + 1}/${d0.getDate()}` : "1日";
      endAxisText = rateRange === "week" ? `${dLast.getMonth() + 1}/${dLast.getDate()}` : `${dLast.getDate()}日`;

      const count = dates.length;
      const xAt = (i) => padL + (count > 1 ? (plotW * i) / (count - 1) : plotW / 2);
      const activeIdx = dates.map((dk, i) => (dk <= tKey ? i : -1)).filter((i) => i >= 0);

      const mapUserPts = (uid) => activeIdx.map((i) => ({
        x: xAt(i),
        y: yAt(getUserPct(uid, dates[i])),
        dk: dates[i],
        pct: getUserPct(uid, dates[i])
      }));

      const drawDatedLine = (pts, strokeRef) => {
        if (!pts.length) return "";
        const d = buildSmoothSplinePath(pts, padT, baseY);
        const focusPt = pts.find((p) => p.dk === rateFocusKey) || pts[pts.length - 1];
        return `
          <path d="${d}" fill="none" stroke="${strokeRef}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
          ${focusPt ? `<circle cx="${focusPt.x.toFixed(1)}" cy="${focusPt.y.toFixed(1)}" r="4" fill="#0D111A" stroke="${strokeRef}" stroke-width="2.2" />` : ""}
        `;
      };

      const avgFor = (uid) => {
        if (!elapsed.length) return 0;
        const s = elapsed.reduce((acc, dk) => acc + getUserPct(uid, dk), 0);
        return Math.round(s / elapsed.length);
      };

      const focusDk = rateFocusKey && dates.includes(rateFocusKey) ? rateFocusKey : null;

      if (rateMode === "personal") {
        const uName = state.users[activeUser].name;
        seriesSvg = drawDatedLine(mapUserPts(activeUser), "url(#zoneLineGrad)");
        if (focusDk) {
          const fd = parseDateKey(focusDk);
          metaSummary = `${uName} · ${fd.getMonth() + 1}/${fd.getDate()} 達成 ${getUserPct(activeUser, focusDk)}%`;
        } else {
          metaSummary = `${uName} · ${rateRange === "week" ? "本週" : "本月"}平均 ${avgFor(activeUser)}%`;
        }
      } else {
        seriesSvg = drawDatedLine(mapUserPts("mingyi"), "#FFD41F") + drawDatedLine(mapUserPts("weirong"), "#22D3EE");
        if (focusDk) {
          const fd = parseDateKey(focusDk);
          metaSummary = `${fd.getMonth() + 1}/${fd.getDate()} · ${nameA} ${getUserPct("mingyi", focusDk)}% ｜ ${nameB} ${getUserPct("weirong", focusDk)}%`;
        } else {
          metaSummary = `${rateRange === "week" ? "本週" : "本月"}平均 · ${nameA} ${avgFor("mingyi")}% ｜ ${nameB} ${avgFor("weirong")}%`;
        }
      }

      // Interactive tap columns
      const colW = count > 1 ? plotW / (count - 1) : plotW;
      hitColsSvg = dates.map((dk, i) => {
        const rx = Math.max(padL, xAt(i) - colW / 2);
        return `<rect class="curve-hit-col" data-curve-date="${dk}" x="${rx.toFixed(1)}" y="${padT}" width="${colW.toFixed(1)}" height="${plotH + 14}" fill="transparent" />`;
      }).join("");
    }

    // Bottom start & end tick marks (exact style from reference image)
    const xEndLine = svgW - padR - 6;
    const axisTicksSvg = `
      <line x1="${padL}" y1="${baseY + 4}" x2="${padL}" y2="${baseY + 9}" stroke="#9AA6C0" stroke-width="1.6" />
      <text x="${padL}" y="${svgH - 4}" text-anchor="start" fill="#9AA6C0" font-size="11" font-family="Chakra Petch, monospace">${startAxisText}</text>
      <line x1="${xEndLine}" y1="${baseY + 4}" x2="${xEndLine}" y2="${baseY + 9}" stroke="#9AA6C0" stroke-width="1.6" />
      <text x="${xEndLine}" y="${svgH - 4}" text-anchor="end" fill="#9AA6C0" font-size="11" font-family="Chakra Petch, monospace">${endAxisText}</text>
    `;

    document.getElementById("curve-tooltip-text").textContent = metaSummary;

    document.getElementById("rate-curve-wrap").innerHTML = `
      <svg class="rate-curve-svg" viewBox="0 0 ${svgW} ${svgH}" role="img" aria-label="運動達標進度分區曲線圖">
        <defs>
          <linearGradient id="zoneLineGrad" gradientUnits="userSpaceOnUse" x1="0" y1="${baseY}" x2="0" y2="${padT}">
            <stop offset="0%" stop-color="#22D3EE" />
            <stop offset="47%" stop-color="#22D3EE" />
            <stop offset="53%" stop-color="#34D399" />
            <stop offset="72%" stop-color="#34D399" />
            <stop offset="78%" stop-color="#F59E0B" />
            <stop offset="94%" stop-color="#F59E0B" />
            <stop offset="100%" stop-color="#F87171" />
          </linearGradient>
        </defs>
        ${gridSvg}
        ${seriesSvg}
        ${axisTicksSvg}
        ${hitColsSvg}
      </svg>
    `;

    // Bottom legend
    if (rateMode === "personal") {
      legendHtml = `
        <span class="zone-leg-item"><span class="zone-dots" style="color:#22D3EE">·</span>起步</span>
        <span class="zone-leg-item"><span class="zone-dots" style="color:#34D399">··</span>穩定</span>
        <span class="zone-leg-item"><span class="zone-dots" style="color:#F59E0B">···</span>衝刺</span>
        <span class="zone-leg-item"><span class="zone-dots" style="color:#F87171">····</span>滿分</span>
      `;
    } else {
      legendHtml = `
        <span class="zone-leg-item" style="color:#FFD41F"><span class="curve-legend-dot" style="background:#FFD41F"></span>${nameA}</span>
        <span class="zone-leg-item" style="color:#22D3EE"><span class="curve-legend-dot" style="background:#22D3EE"></span>${nameB}</span>
      `;
    }
    document.getElementById("curve-legend").innerHTML = legendHtml;

    // Per-exercise compare
    document.getElementById("pk-today-tag").textContent = formatDisplayDate(selectedDate);
    const day = ensureDayRecord(selectedDate);
    document.getElementById("pk-exercise-compare").innerHTML = state.exercises.map((ex) => {
      const va = Math.min(ex.target, day.mingyi[ex.id] || 0);
      const vb = Math.min(ex.target, day.weirong[ex.id] || 0);
      const wa = ex.target ? Math.round((va / ex.target) * 100) : 0;
      const wb = ex.target ? Math.round((vb / ex.target) * 100) : 0;
      return `
        <div class="pk-compare-row">
          <div class="pk-compare-head">
            <span style="color:${ex.color};font-weight:700">${ex.name}</span>
            <span class="num-font">${nameA} ${va} vs ${vb} ${nameB}</span>
          </div>
          <div class="pk-compare-bars">
            <div class="pk-mini-track"><div class="pk-mini-fill" style="width:${wa}%;background:var(--user-a)"></div></div>
            <div class="pk-mini-track"><div class="pk-mini-fill" style="width:${wb}%;background:var(--user-b)"></div></div>
          </div>
        </div>
      `;
    }).join("");

    // Activity feed
    const feedEl = document.getElementById("activity-feed");
    if (!state.activities.length) {
      feedEl.innerHTML = `<div class="history-empty">還沒有動態紀錄，點一格開始吧！</div>`;
    } else {
      feedEl.innerHTML = state.activities.slice(0, 20).map((act) => `
        <div class="activity-item">
          <span>${act.text}</span>
          <span class="activity-time num-font">${act.time}</span>
        </div>
      `).join("");
    }
  }

  function buildReminderText() {
    const nameA = state.users.mingyi.name;
    const nameB = state.users.weirong.name;
    const totalTarget = getTotalTarget();
    const totalA = getUserDayTotal("mingyi", todayKey());
    const totalB = getUserDayTotal("weirong", todayKey());
    const pctA = getUserPct("mingyi", todayKey());
    const pctB = getUserPct("weirong", todayKey());

    let line = "";
    if (totalA >= totalTarget && totalB >= totalTarget) {
      line = `🎉 兩位都已經達成今日 100 分滿分！今晚可以安心休息啦！`;
    } else if (totalA > totalB) {
      line = `🔥 ${nameA}目前領先 ${totalA - totalB} 分，${nameB}快來做一組追上！`;
    } else if (totalB > totalA) {
      line = `🔥 ${nameB}目前領先 ${totalB - totalA} 分，${nameA}快來做一組追上！`;
    } else {
      line = `⚡ 兩人目前平手，快趁現在點亮幾格拉開差距！`;
    }

    return `【每日運動滿分格 · 半小時督促】\n${nameA}：${totalA}/100 分（${pctA}%）\n${nameB}：${totalB}/100 分（${pctB}%）\n${line}`;
  }

  function renderBotTab() {
    document.getElementById("toggle-reminder").checked = !!state.settings.reminderEnabled;
    document.getElementById("reminder-preview-text").textContent = buildReminderText();
    const now = new Date();
    const next = new Date(now);
    if (now.getMinutes() < 30) {
      next.setMinutes(30, 0, 0);
    } else {
      next.setHours(now.getHours() + 1, 0, 0, 0);
    }
    document.getElementById("next-reminder-time").textContent =
      `${String(next.getHours()).padStart(2, "0")}:${String(next.getMinutes()).padStart(2, "0")}`;
  }

  function renderVoiceToggleIcon() {
    const on = !!state.settings.voiceEnabled;
    document.getElementById("icon-sound-on").classList.toggle("hidden", !on);
    document.getElementById("icon-sound-off").classList.toggle("hidden", on);
    document.getElementById("btn-voice-toggle").title = on ? "語音加油：開啟" : "語音加油：靜音";
  }

  function renderAuthUI() {
    const btn = document.getElementById("btn-auth");
    const txt = document.getElementById("auth-pill-text");
    btn.classList.remove("logged-mingyi", "logged-weirong");

    if (currentAuth) {
      const uName = state.users[currentAuth.userId].name;
      txt.textContent = `👤 ${uName}`;
      btn.classList.add(currentAuth.userId === "mingyi" ? "logged-mingyi" : "logged-weirong");
      btn.title = `已登入：${uName} (${currentAuth.email})，點擊管理帳號`;
    } else {
      txt.textContent = "🔑 登入";
      btn.title = "登入你的 Email 帳號以修改紀錄";
    }

    const editable = canEditUser(activeUser);
    const banner = document.getElementById("readonly-banner");
    const bannerText = document.getElementById("readonly-banner-text");
    const bannerBtn = document.getElementById("btn-readonly-action");
    const listEl = document.getElementById("exercise-list");
    const fullBtn = document.getElementById("btn-full-score");
    const resetBtn = document.getElementById("btn-reset-today");

    listEl.classList.toggle("is-locked", !editable);
    fullBtn.disabled = !editable;
    if (resetBtn) resetBtn.disabled = !editable;

    if (editable) {
      banner.classList.add("hidden");
    } else {
      banner.classList.remove("hidden");
      const activeName = state.users[activeUser].name;
      if (!currentAuth) {
        bannerText.textContent = `🔒 唯讀模式：請先用「${activeName}」的 Email 登入才能修改格子`;
        bannerBtn.textContent = "立即登入";
      } else {
        const myName = state.users[currentAuth.userId].name;
        bannerText.textContent = `🔒 唯讀檢視中：目前登入「${myName}」，僅能查看${activeName}的進度`;
        bannerBtn.textContent = `切回${myName}`;
      }
    }
  }

  function renderAll(animateExId = null) {
    renderHeaderAndBanner();
    renderUserCards();
    renderExerciseGrid(animateExId);
    renderAuthUI();
    renderHistory();
    renderPKTab();
    renderBotTab();
    renderVoiceToggleIcon();
  }

  // =========================================================================
  // AI教練 LINE Bot Natural Language Command Parser
  // =========================================================================
  function appendChatBubble(role, text) {
    const log = document.getElementById("bot-chat-log");
    const div = document.createElement("div");
    div.className = `chat-bubble ${role}`;
    div.textContent = text;
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
  }

  function handleXiaoHuangCommand(rawInput) {
    const text = rawInput.trim();
    if (!text) return;
    appendChatBubble("user", text);

    const nameA = state.users.mingyi.name;
    const nameB = state.users.weirong.name;

    // Detect target user
    let targetUser = activeUser;
    if (text.includes(nameA) || text.includes("明翊")) targetUser = "mingyi";
    else if (text.includes(nameB) || text.includes("偉榮")) targetUser = "weirong";

    const uName = state.users[targetUser].name;

    // 1. Check progress
    if (/進度|狀態|戰況|幾下|查詢/.test(text)) {
      appendChatBubble("bot", `AI教練回報：\n${buildReminderText()}`);
      return;
    }

    // 2. Full score: "做完了", "偉榮做完了", "滿分"
    if (/做完了|全部完成|一鍵滿分|滿分/.test(text)) {
      if (!canEditUser(targetUser)) {
        const hint = currentAuth
          ? `你目前登入的是「${state.users[currentAuth.userId].name}」，只能修改自己的紀錄喔！`
          : `請先點右上角「🔑 登入」並輸入「${uName}」的授權 Email 才能修改喔！`;
        appendChatBubble("bot", `🔒 權限不足：${hint}`);
        return;
      }
      selectedDate = todayKey();
      activeUser = targetUser;
      setFullScore(targetUser, "AI教練記錄");
      appendChatBubble("bot", `收到！AI教練已經幫「${uName}」把今天全部 5 項點亮滿分（${getTotalTarget()}/${getTotalTarget()} 下）囉！🎉`);
      return;
    }

    // 3. Reset
    if (/歸零|重置|清空/.test(text)) {
      if (!canEditUser(targetUser)) {
        const hint = currentAuth
          ? `你目前登入的是「${state.users[currentAuth.userId].name}」，只能歸零自己的紀錄喔！`
          : `請先登入「${uName}」的授權 Email 才能操作喔！`;
        appendChatBubble("bot", `🔒 權限不足：${hint}`);
        return;
      }
      selectedDate = todayKey();
      activeUser = targetUser;
      resetUserToday(targetUser);
      appendChatBubble("bot", `好的，AI教練已將「${uName}」今日進度歸零。`);
      return;
    }

    // 4. Specific exercise increment: e.g., "伏地挺身+10", "單槓 4 下", "仰臥起坐 -10"
    const matchedEx = state.exercises.find((ex) =>
      (ex.aliases || [ex.name]).some((alias) => text.toLowerCase().includes(alias.toLowerCase()))
    );
    const numMatch = text.match(/([+-]?\s*\d+)/);

    if (matchedEx && numMatch) {
      if (!canEditUser(targetUser)) {
        const hint = currentAuth
          ? `你目前登入的是「${state.users[currentAuth.userId].name}」，不能幫「${uName}」修改次數喔！`
          : `請先登入「${uName}」的授權 Email 才能記錄喔！`;
        appendChatBubble("bot", `🔒 權限不足：${hint}`);
        return;
      }
      const delta = parseInt(numMatch[1].replace(/\s+/g, ""), 10);
      selectedDate = todayKey();
      activeUser = targetUser;
      const day = ensureDayRecord(selectedDate);
      const cur = day[targetUser][matchedEx.id] || 0;
      updateExerciseReps(targetUser, matchedEx.id, cur + delta, "AI教練記錄");
      const updated = day[targetUser][matchedEx.id];
      appendChatBubble("bot", `已幫「${uName}」記錄 ${matchedEx.name} ${delta >= 0 ? "+" + delta : delta} 下，目前 ${updated}/${matchedEx.target} 下！💪`);
      return;
    }

    appendChatBubble(
      "bot",
      `AI教練聽不太懂這句～你可以試試看：\n• 「做完了」或「${nameB}做完了」\n• 「${nameA}伏地挺身+10」\n• 「單槓 4 下」\n• 「進度」`
    );
  }

  // =========================================================================
  // Half-Hour Reminder Scheduler
  // =========================================================================
  function setupReminderTimer() {
    clearInterval(reminderTimer);
    if (!state.settings.reminderEnabled) return;

    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }

    reminderTimer = setInterval(() => {
      const now = new Date();
      if (now.getMinutes() === 0 || now.getMinutes() === 30) {
        triggerReminderNotification();
      }
      renderBotTab();
    }, 60 * 1000);
  }

  function triggerReminderNotification() {
    const msg = buildReminderText();
    showToast("⏰ 半小時運動督促提醒已觸發！");
    playChime("done");
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("每日運動滿分格 · 半小時督促", { body: msg });
    }
  }

  // =========================================================================
  // Settings Drawer
  // =========================================================================
  function renderVoiceModelOptions(engine, selectedVal) {
    const select = document.getElementById("setting-voice-model");
    const keyGroup = document.getElementById("gemini-key-group");
    const isGemini = String(engine || "browser").startsWith("gemini-");
    keyGroup.classList.toggle("hidden", !isGemini);

    if (isGemini) {
      select.innerHTML = GEMINI_VOICES.map((v) =>
        `<option value="${v.id}">${v.label}</option>`
      ).join("");
      const valid = GEMINI_VOICES.some((v) => v.id === selectedVal);
      select.value = valid ? selectedVal : "random";
    } else {
      const sysVoices = getChineseSystemVoices();
      const presetOpts = BROWSER_VOICE_PRESETS.map((p) =>
        `<option value="${p.id}">${p.label}</option>`
      ).join("");
      const sysOpts = sysVoices.length
        ? `<optgroup label="裝置內建中文語音">${sysVoices.map((v) => `<option value="sys:${v.name}">${v.name} (${v.lang})</option>`).join("")}</optgroup>`
        : "";
      select.innerHTML = presetOpts + sysOpts;
      const exists = Array.from(select.options).some((o) => o.value === selectedVal);
      select.value = exists ? selectedVal : "random";
    }
  }

  function openSettings() {
    document.getElementById("setting-cheer-mode").value = state.settings.cheerMode;
    document.getElementById("setting-voice-enabled").checked = !!state.settings.voiceEnabled;
    document.getElementById("setting-sfx-enabled").checked = !!state.settings.sfxEnabled;

    const engine = state.settings.ttsEngine || "browser";
    document.getElementById("setting-tts-engine").value = engine;
    renderVoiceModelOptions(engine, state.settings.voiceModel || "random");
    document.getElementById("setting-gemini-key").value = getSavedGeminiKey();

    document.getElementById("input-name-a").value = state.users.mingyi.name;
    document.getElementById("input-name-b").value = state.users.weirong.name;

    const list = document.getElementById("settings-targets-list");
    list.innerHTML = state.exercises.map((ex) => `
      <div class="target-edit-row">
        <span style="color:${ex.color};font-weight:700">${ex.name}</span>
        <input class="setting-input num-font target-num-input" data-ex="${ex.id}" type="number" min="10" max="500" step="10" value="${ex.target}" />
      </div>
    `).join("");

    updateSettingsTargetSum();
    document.getElementById("settings-drawer").classList.remove("hidden");
  }

  function updateSettingsTargetSum() {
    let sum = 0;
    document.querySelectorAll(".target-num-input").forEach((inp) => {
      sum += Math.max(10, parseInt(inp.value, 10) || 0);
    });
    document.getElementById("settings-total-target").textContent = String(sum);
  }

  function saveSettings() {
    state.settings.cheerMode = document.getElementById("setting-cheer-mode").value;
    state.settings.voiceEnabled = document.getElementById("setting-voice-enabled").checked;
    state.settings.ttsEngine = document.getElementById("setting-tts-engine").value;
    state.settings.voiceModel = document.getElementById("setting-voice-model").value;
    state.settings.sfxEnabled = document.getElementById("setting-sfx-enabled").checked;
    saveGeminiKey(document.getElementById("setting-gemini-key").value);

    const na = document.getElementById("input-name-a").value.trim();
    const nb = document.getElementById("input-name-b").value.trim();
    if (na) state.users.mingyi.name = na;
    if (nb) state.users.weirong.name = nb;

    document.querySelectorAll(".target-num-input").forEach((inp) => {
      const ex = state.exercises.find((e) => e.id === inp.dataset.ex);
      if (ex) {
        const val = Math.max(10, Math.min(500, parseInt(inp.value, 10) || ex.target));
        ex.target = val;
      }
    });

    document.getElementById("settings-drawer").classList.add("hidden");
    renderAll();
    showToast("設定已儲存！");
    pushToServer("/api/sync-state", { state });
  }

  function seedDemoHistory() {
    const tKey = todayKey();
    const presets = [
      { offset: -1, a: [50, 20, 100, 100, 50], b: [50, 20, 100, 100, 50] },
      { offset: -2, a: [50, 20, 80, 100, 50],  b: [50, 20, 100, 100, 50] },
      { offset: -3, a: [50, 20, 100, 100, 50], b: [40, 16, 80, 60, 40] },
      { offset: -4, a: [35, 14, 60, 80, 30],   b: [50, 20, 100, 80, 50] },
      { offset: -5, a: [50, 20, 100, 100, 50], b: [50, 20, 100, 100, 50] }
    ];
    presets.forEach((p) => {
      const dk = addDays(tKey, p.offset);
      const day = ensureDayRecord(dk);
      state.exercises.forEach((ex, i) => {
        day.mingyi[ex.id] = Math.min(ex.target, p.a[i]);
        day.weirong[ex.id] = Math.min(ex.target, p.b[i]);
      });
    });
    document.getElementById("settings-drawer").classList.add("hidden");
    renderAll();
    showToast("已載入近 5 天示範歷史紀錄！");
    pushToServer("/api/sync-state", { state });
  }

  function exportBackup() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `daily-workout-grid-${todayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("已匯出 JSON 備份檔");
  }

  // =========================================================================
  // Event Binding
  // =========================================================================
  function bindEvents() {
    // Switch users
    document.getElementById("card-user-a").addEventListener("click", () => {
      activeUser = "mingyi";
      renderAll();
    });
    document.getElementById("card-user-b").addEventListener("click", () => {
      activeUser = "weirong";
      renderAll();
    });

    // Date navigation
    document.getElementById("btn-prev-day").addEventListener("click", () => {
      selectedDate = addDays(selectedDate, -1);
      renderAll();
    });
    document.getElementById("btn-next-day").addEventListener("click", () => {
      if (selectedDate < todayKey()) {
        selectedDate = addDays(selectedDate, 1);
        renderAll();
      }
    });

    // Collapsible History & Bot panels (keeps home screen 1-page compact)
    const btnHist = document.getElementById("btn-toggle-history");
    const btnBot = document.getElementById("btn-toggle-bot");
    const panelHist = document.getElementById("panel-history");
    const panelBot = document.getElementById("panel-bot");

    btnHist.addEventListener("click", () => {
      const opening = panelHist.classList.contains("hidden");
      panelHist.classList.toggle("hidden", !opening);
      panelBot.classList.add("hidden");
      btnHist.classList.toggle("active", opening);
      btnBot.classList.remove("active");
      if (opening) panelHist.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    btnBot.addEventListener("click", () => {
      const opening = panelBot.classList.contains("hidden");
      panelBot.classList.toggle("hidden", !opening);
      panelHist.classList.add("hidden");
      btnBot.classList.toggle("active", opening);
      btnHist.classList.remove("active");
      if (opening) panelBot.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    // Category filter tabs (Base 5 / Kettlebell 7 / All 12)
    document.querySelectorAll(".cat-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCategory = btn.dataset.cat;
        renderExerciseGrid();
      });
    });

    // Kettlebell guide modal close
    document.getElementById("btn-close-guide").addEventListener("click", () => {
      document.getElementById("guide-modal").classList.add("hidden");
    });
    document.getElementById("guide-modal").addEventListener("click", (e) => {
      if (e.target.id === "guide-modal") {
        document.getElementById("guide-modal").classList.add("hidden");
      }
    });

    // Exercise Grid delegation (guide thumb, tiles & buttons)
    document.getElementById("exercise-list").addEventListener("click", (e) => {
      const guideBtn = e.target.closest("[data-guide]");
      if (guideBtn) {
        openGuideModal(guideBtn.dataset.guide);
        return;
      }

      const tile = e.target.closest(".grid-tile");
      if (tile) {
        const exId = tile.dataset.ex;
        const cellIdx = Number(tile.dataset.cell);
        const ex = state.exercises.find((x) => x.id === exId);
        if (!ex) return;
        const day = ensureDayRecord(selectedDate);
        const cur = day[activeUser][exId] || 0;
        const perCell = ex.target / 10;
        const targetVal = Math.round(cellIdx * perCell);
        // If clicking the exact current top filled tile, step down by 1 cell
        const nextVal = cur === targetVal ? Math.round((cellIdx - 1) * perCell) : targetVal;
        updateExerciseReps(activeUser, exId, nextVal);
        return;
      }

      const btn = e.target.closest(".ex-btn");
      if (btn && !btn.disabled) {
        const exId = btn.dataset.ex;
        const delta = Number(btn.dataset.delta);
        const day = ensureDayRecord(selectedDate);
        const cur = day[activeUser][exId] || 0;
        updateExerciseReps(activeUser, exId, cur + delta);
      }
    });

    // Bulk actions
    document.getElementById("btn-full-score").addEventListener("click", () => {
      setFullScore(activeUser);
    });

    const resetBtnEl = document.getElementById("btn-reset-today");
    if (resetBtnEl) {
      resetBtnEl.addEventListener("click", () => {
        if (!requireEditPermission(activeUser)) return;
        const uName = state.users[activeUser].name;
        document.getElementById("confirm-title").textContent = `確認將「${uName}」歸零？`;
        document.getElementById("confirm-desc").textContent =
          `這會清除 ${uName} 在 ${formatDisplayDate(selectedDate)} 的全部 5 項紀錄（歸零後 5 秒內仍可點擊復原）。`;
        document.getElementById("confirm-modal").classList.remove("hidden");
      });
    }

    // PK Day/Week/Month & Personal/Dual controls
    document.getElementById("rate-range-day").addEventListener("click", () => {
      rateRange = "day";
      rateOffset = 0;
      rateFocusKey = null;
      renderPKTab();
    });
    document.getElementById("rate-range-week").addEventListener("click", () => {
      rateRange = "week";
      rateOffset = 0;
      rateFocusKey = null;
      renderPKTab();
    });
    document.getElementById("rate-range-month").addEventListener("click", () => {
      rateRange = "month";
      rateOffset = 0;
      rateFocusKey = null;
      renderPKTab();
    });
    document.getElementById("rate-mode-personal").addEventListener("click", () => {
      rateMode = "personal";
      renderPKTab();
    });
    document.getElementById("rate-mode-compare").addEventListener("click", () => {
      rateMode = "compare";
      renderPKTab();
    });
    document.getElementById("btn-rate-prev").addEventListener("click", () => {
      rateOffset--;
      rateFocusKey = null;
      renderPKTab();
    });
    document.getElementById("btn-rate-next").addEventListener("click", () => {
      if (rateOffset < 0) {
        rateOffset++;
        rateFocusKey = null;
        renderPKTab();
      }
    });
    document.getElementById("rate-curve-wrap").addEventListener("click", (e) => {
      const col = e.target.closest("[data-curve-date]");
      if (!col) return;
      rateFocusKey = col.dataset.curveDate;
      renderPKTab();
    });

    document.getElementById("btn-confirm-cancel").addEventListener("click", () => {
      document.getElementById("confirm-modal").classList.add("hidden");
    });
    document.getElementById("btn-confirm-ok").addEventListener("click", () => {
      document.getElementById("confirm-modal").classList.add("hidden");
      resetUserToday(activeUser);
    });

    // Undo toast
    document.getElementById("toast-undo").addEventListener("click", restoreUndo);

    // History & 7-day strip date jump
    document.getElementById("week-strip").addEventListener("click", (e) => {
      const cell = e.target.closest(".week-day-cell");
      if (cell) {
        selectedDate = cell.dataset.date;
        renderAll();
      }
    });
    document.getElementById("history-list").addEventListener("click", (e) => {
      const item = e.target.closest(".history-item");
      if (item) {
        selectedDate = item.dataset.date;
        renderAll();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });

    // Cheer modal
    document.getElementById("btn-test-cheer").addEventListener("click", () => {
      showCheerModal({ userId: activeUser, exName: "今日運動", delta: 0, force: true });
    });
    document.getElementById("btn-close-cheer").addEventListener("click", closeCheerModal);
    document.getElementById("btn-cheer-ok").addEventListener("click", closeCheerModal);
    document.getElementById("cheer-modal").addEventListener("click", (e) => {
      if (e.target.id === "cheer-modal") closeCheerModal();
    });
    const replayBtn = document.getElementById("btn-replay-voice");
    if (replayBtn) {
      replayBtn.addEventListener("click", () => {
        if (lastSpokenText) speakCheer(lastSpokenText, lastCheerProfile);
      });
    }

    // Auth modal & readonly banner action
    document.getElementById("btn-auth").addEventListener("click", openAuthModal);
    document.getElementById("btn-close-auth").addEventListener("click", closeAuthModal);
    document.getElementById("auth-modal").addEventListener("click", (e) => {
      if (e.target.id === "auth-modal") closeAuthModal();
    });
    document.getElementById("auth-form").addEventListener("submit", (e) => {
      e.preventDefault();
      loginWithEmail(document.getElementById("auth-email-input").value);
    });
    document.querySelectorAll(".auth-quick-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        loginWithEmail(btn.dataset.email);
      });
    });
    document.getElementById("btn-logout").addEventListener("click", logoutAccount);
    document.getElementById("btn-readonly-action").addEventListener("click", () => {
      if (!currentAuth) {
        openAuthModal();
      } else {
        activeUser = currentAuth.userId;
        renderAll();
      }
    });

    // Header actions
    document.getElementById("btn-back").addEventListener("click", () => {
      syncFromServer().then((ok) => {
        showToast(ok ? "已重新同步最新進度" : "目前為本機離線模式");
      });
    });

    document.getElementById("btn-voice-toggle").addEventListener("click", () => {
      state.settings.voiceEnabled = !state.settings.voiceEnabled;
      renderVoiceToggleIcon();
      saveLocal();
      showToast(state.settings.voiceEnabled ? "🎙️ 甜美語音加油已開啟" : "🔇 已暫時靜音語音加油");
    });

    document.getElementById("btn-menu").addEventListener("click", openSettings);
    document.getElementById("btn-close-settings").addEventListener("click", () => {
      document.getElementById("settings-drawer").classList.add("hidden");
    });
    document.getElementById("settings-drawer").addEventListener("click", (e) => {
      if (e.target.id === "settings-drawer") {
        document.getElementById("settings-drawer").classList.add("hidden");
      }
    });
    document.getElementById("settings-targets-list").addEventListener("input", updateSettingsTargetSum);
    document.getElementById("setting-tts-engine").addEventListener("change", (e) => {
      renderVoiceModelOptions(e.target.value, "random");
    });
    document.getElementById("btn-test-voice").addEventListener("click", async () => {
      const engine = document.getElementById("setting-tts-engine").value;
      const model = document.getElementById("setting-voice-model").value;
      const key = document.getElementById("setting-gemini-key").value.trim();
      const sampleText = `哈囉！這是目前的朗讀語音模型試聽，今天也要一起達成滿分目標喔！`;
      if (engine.startsWith("gemini-")) {
        if (!key) {
          showToast("請先貼上 Google Gemini API Key，或切換成「本機瀏覽器語音」試聽");
          return;
        }
        showToast("🎙️ 正在生成 Gemini AI 語音試聽…");
        const ok = await speakGeminiTTS(sampleText, CHEERLEADERS[0], engine, model, key);
        if (!ok) showToast("⚠️ Gemini 語音呼叫失敗（請檢查金鑰），已自動改用本機語音");
      } else {
        speakBrowserTTS(sampleText, CHEERLEADERS[0], model);
        showToast("🔊 正在播放本機語音試聽");
      }
    });
    document.getElementById("btn-save-settings").addEventListener("click", saveSettings);
    document.getElementById("btn-open-install").addEventListener("click", () => {
      document.getElementById("settings-drawer").classList.add("hidden");
      document.getElementById("btn-native-install").classList.toggle("hidden", !deferredInstallPrompt);
      document.getElementById("install-modal").classList.remove("hidden");
    });
    document.getElementById("btn-close-install").addEventListener("click", () => {
      document.getElementById("install-modal").classList.add("hidden");
    });
    document.getElementById("install-modal").addEventListener("click", (e) => {
      if (e.target.id === "install-modal") {
        document.getElementById("install-modal").classList.add("hidden");
      }
    });
    document.getElementById("btn-native-install").addEventListener("click", async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      if (choice?.outcome === "accepted") {
        showToast("🎉 已開始安裝到手機桌面！");
        document.getElementById("install-modal").classList.add("hidden");
      }
      deferredInstallPrompt = null;
      document.getElementById("btn-native-install").classList.add("hidden");
    });
    document.getElementById("btn-seed-demo").addEventListener("click", seedDemoHistory);
    document.getElementById("btn-export-data").addEventListener("click", exportBackup);

    // Bot & Reminder tab
    document.getElementById("toggle-reminder").addEventListener("change", (e) => {
      state.settings.reminderEnabled = e.target.checked;
      saveLocal();
      setupReminderTimer();
      showToast(state.settings.reminderEnabled ? "⏰ 已開啟每半小時督促提醒" : "已關閉半小時提醒");
    });

    document.getElementById("btn-preview-reminder").addEventListener("click", triggerReminderNotification);
    document.getElementById("btn-copy-reminder").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(buildReminderText());
        showToast("已複製進度文案，可直接貼到 LINE 群組！");
      } catch (_) {
        showToast("複製失敗，請手動選取上方文字");
      }
    });

    document.querySelectorAll(".cmd-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        handleXiaoHuangCommand(chip.dataset.cmd);
      });
    });

    document.getElementById("bot-chat-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("bot-chat-input");
      handleXiaoHuangCommand(input.value);
      input.value = "";
    });
  }

  // =========================================================================
  // Bootstrap
  // =========================================================================
  async function init() {
    loadLocal();
    loadAuth();
    bindEvents();
    appendChatBubble("bot", "哈囉！我是 AI教練 🤖\n直接跟我說「做完了」、「偉榮做完了」或「伏地挺身+10」，我就馬上幫你們更新格子！");
    renderAll();
    setupReminderTimer();

    if ("speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }

    // PWA Install Prompt & Service Worker registration
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
    });
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }

    // Preload cheerleader portraits so modal opens instantaneously
    CHEERLEADERS.forEach((c) => {
      const preload = new Image();
      preload.src = c.img;
    });

    await syncFromServer();

    // Poll every 5s and on app resume so both phones stay live-synced
    setInterval(() => {
      if (!document.hidden) {
        syncFromServer();
      }
    }, 5000);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) syncFromServer();
    });
    window.addEventListener("focus", () => {
      syncFromServer();
    });
  }

  init();
})();
