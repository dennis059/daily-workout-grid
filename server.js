const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, "public");
const DATA_DIR = path.join(__dirname, "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

const AUTHORIZED_EMAILS = {
  "denniswa@gmail.com": "weirong",
  "denniswa@gamil.com": "weirong",
  "supper889988@gmail.com": "mingyi"
};

function isAuthorizedActor(req, body, targetUserId) {
  const email = String(req.headers["x-user-email"] || body?.actorEmail || "").trim().toLowerCase();
  return AUTHORIZED_EMAILS[email] === targetUserId;
}

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

const DEFAULT_EXERCISES = [
  { id: "pushup",   name: "伏地挺身",   target: 50,  color: "#34D399", minus: 5,  plus1: 5,  plus2: 10 },
  { id: "pullup",   name: "單槓",       target: 20,  color: "#22D3EE", minus: 2,  plus1: 2,  plus2: 4  },
  { id: "jacks",    name: "慢速開合跳", target: 100, color: "#FFD41F", minus: 10, plus1: 20, plus2: 30 },
  { id: "situps",   name: "仰臥起坐",   target: 100, color: "#FF77B7", minus: 10, plus1: 20, plus2: 30 },
  { id: "dumbbell", name: "啞鈴高舉",   target: 50,  color: "#B49BFF", minus: 5,  plus1: 5,  plus2: 10 }
];

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function nowTime() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function createInitialState() {
  const today = todayKey();
  return {
    users: {
      mingyi: { id: "mingyi", name: "明翊" },
      weirong: { id: "weirong", name: "偉榮" }
    },
    exercises: DEFAULT_EXERCISES,
    records: {
      [today]: {
        mingyi:  { pushup: 10, pullup: 8, jacks: 0, situps: 0, dumbbell: 0 },
        weirong: { pushup: 10, pullup: 0, jacks: 0, situps: 0, dumbbell: 0 }
      }
    },
    activities: [
      { id: "init-2", date: today, time: nowTime(), userId: "weirong", text: "偉榮 伏地挺身 +10（10/50）" },
      { id: "init-1", date: today, time: nowTime(), userId: "mingyi", text: "明翊 完成 伏地挺身 10 下、單槓 8 下" }
    ],
    settings: {
      cheerMode: "every",
      voiceEnabled: true,
      sfxEnabled: true,
      reminderEnabled: false
    }
  };
}

function loadStore() {
  try {
    if (fs.existsSync(STORE_PATH)) {
      return JSON.parse(fs.readFileSync(STORE_PATH, "utf-8"));
    }
  } catch (err) {
    console.error("Failed to read store.json:", err);
  }
  const initial = createInitialState();
  saveStore(initial);
  return initial;
}

function saveStore(state) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(state, null, 2), "utf-8");
}

function ensureDay(state, date) {
  if (!state.records[date]) {
    const empty = {};
    state.exercises.forEach((e) => { empty[e.id] = 0; });
    state.records[date] = { mingyi: { ...empty }, weirong: { ...empty } };
  }
  return state.records[date];
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => { body += chunk; });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = urlObj.pathname;

  // API Routes
  if (pathname.startsWith("/api/")) {
    try {
      const state = loadStore();

      if (req.method === "GET" && pathname === "/api/state") {
        return sendJson(res, 200, { ok: true, state });
      }

      if (req.method === "POST" && pathname === "/api/record") {
        const body = await readJsonBody(req);
        const { date = todayKey(), userId, exerciseId, value, activityText } = body;
        if (!userId || !exerciseId) return sendJson(res, 400, { ok: false, error: "Missing fields" });
        if (!isAuthorizedActor(req, body, userId)) return sendJson(res, 403, { ok: false, error: "Forbidden: account mismatch" });
        const day = ensureDay(state, date);
        const ex = state.exercises.find((e) => e.id === exerciseId);
        if (!ex) return sendJson(res, 404, { ok: false, error: "Unknown exercise" });
        day[userId][exerciseId] = Math.max(0, Math.min(ex.target, Number(value || 0)));
        if (activityText) {
          state.activities.unshift({ id: `act-${Date.now()}`, date, time: nowTime(), userId, text: activityText });
          state.activities = state.activities.slice(0, 60);
        }
        saveStore(state);
        return sendJson(res, 200, { ok: true, state });
      }

      if (req.method === "POST" && pathname === "/api/full-score") {
        const body = await readJsonBody(req);
        const { date = todayKey(), userId, activityText } = body;
        if (!isAuthorizedActor(req, body, userId)) return sendJson(res, 403, { ok: false, error: "Forbidden: account mismatch" });
        const day = ensureDay(state, date);
        state.exercises.forEach((ex) => { day[userId][ex.id] = ex.target; });
        if (activityText) {
          state.activities.unshift({ id: `act-${Date.now()}`, date, time: nowTime(), userId, text: activityText });
          state.activities = state.activities.slice(0, 60);
        }
        saveStore(state);
        return sendJson(res, 200, { ok: true, state });
      }

      if (req.method === "POST" && pathname === "/api/reset") {
        const body = await readJsonBody(req);
        const { date = todayKey(), userId, activityText } = body;
        if (!isAuthorizedActor(req, body, userId)) return sendJson(res, 403, { ok: false, error: "Forbidden: account mismatch" });
        const day = ensureDay(state, date);
        state.exercises.forEach((ex) => { day[userId][ex.id] = 0; });
        if (activityText) {
          state.activities.unshift({ id: `act-${Date.now()}`, date, time: nowTime(), userId, text: activityText });
          state.activities = state.activities.slice(0, 60);
        }
        saveStore(state);
        return sendJson(res, 200, { ok: true, state });
      }

      if (req.method === "POST" && pathname === "/api/sync-state") {
        const body = await readJsonBody(req);
        if (body && body.state) {
          saveStore(body.state);
          return sendJson(res, 200, { ok: true, state: body.state });
        }
        return sendJson(res, 400, { ok: false, error: "Missing state" });
      }

      return sendJson(res, 404, { ok: false, error: "Not found" });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  // Static Files
  const safePath = pathname === "/" ? "/index.html" : pathname;
  const fullPath = path.normalize(path.join(PUBLIC_DIR, safePath));
  if (!fullPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  fs.readFile(fullPath, (err, content) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("Not Found");
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    res.end(content);
  });
});

server.listen(PORT, () => {
  console.log(`每日運動滿分格伺服器已啟動：http://localhost:${PORT}`);
});
