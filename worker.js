/**
 * Cloudflare Worker for 每日運動滿分格 (明翊 × 偉榮)
 * - Serves static frontend assets from ./public via env.ASSETS
 * - Persists shared state in KV (env.WORKOUT_KV)
 * - Handles LINE Bot 「AI教練」 Webhook (/api/line/webhook)
 * - Runs 30-minute Cron Trigger to push mutual progress reminders to LINE
 */

const STATE_KEY = "workout_grid_state_v2";
const AUTHORIZED_EMAILS = {
  "denniswa@gmail.com": "weirong",
  "denniswa@gamil.com": "weirong",
  "supper889988@gmail.com": "mingyi"
};

function isAuthorizedActor(request, body, targetUserId) {
  const email = String(request.headers.get("x-user-email") || body?.actorEmail || "").trim().toLowerCase();
  return AUTHORIZED_EMAILS[email] === targetUserId;
}
const DEFAULT_EXERCISES = [
  { id: "pushup",      category: "base",       name: "伏地挺身",   target: 50,  color: "#34D399" },
  { id: "pullup",      category: "base",       name: "單槓",       target: 20,  color: "#22D3EE" },
  { id: "jacks",       category: "base",       name: "慢速開合跳", target: 100, color: "#FFD41F" },
  { id: "situps",      category: "base",       name: "仰臥起坐",   target: 100, color: "#FF77B7" },
  { id: "dumbbell",    category: "base",       name: "啞鈴高舉",   target: 50,  color: "#B49BFF" },
  { id: "kb_around",   category: "kettlebell", name: "壺鈴環繞",   target: 60,  color: "#2EE6A8" },
  { id: "kb_swing",    category: "kettlebell", name: "壺鈴搖擺",   target: 60,  color: "#22D3EE" },
  { id: "kb_clean",    category: "kettlebell", name: "壺鈴高翻",   target: 30,  color: "#FACC15" },
  { id: "kb_side",     category: "kettlebell", name: "壺鈴側擺",   target: 50,  color: "#F472B6" },
  { id: "kb_squat",    category: "kettlebell", name: "壺鈴深蹲",   target: 40,  color: "#A78BFA" },
  { id: "kb_pull",     category: "kettlebell", name: "壺鈴提拉",   target: 40,  color: "#FB923C" },
  { id: "kb_thruster", category: "kettlebell", name: "壺鈴過頭",   target: 40,  color: "#F87171" }
];
const TARGETS_VERSION = 3;
const POINTS_PER_EXERCISE = 20;
const FULL_SCORE_POINTS = 100;

function taipeiNow() {
  return new Date(Date.now() + 8 * 60 * 60 * 1000);
}

function todayKey() {
  const d = taipeiNow();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

function nowTime() {
  const d = taipeiNow();
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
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
        mingyi:  { pushup: 0, pullup: 0, jacks: 0, situps: 0, dumbbell: 0 },
        weirong: { pushup: 0, pullup: 0, jacks: 0, situps: 0, dumbbell: 0 }
      }
    },
    activities: [],
    settings: {
      cheerMode: "every",
      voiceEnabled: true,
      sfxEnabled: true,
      reminderEnabled: true
    }
  };
}

function ensureExercises(state) {
  const byId = new Map((state.exercises || []).map((e) => [e.id, e]));
  const needsMigration = Number(state.targetsVersion || 0) < TARGETS_VERSION;
  state.exercises = DEFAULT_EXERCISES.map((def) => {
    const existing = byId.get(def.id);
    if (!existing) return { ...def };
    const target = (needsMigration && def.category === "kettlebell") ? def.target : existing.target;
    return { ...def, ...existing, name: def.name, category: def.category, target };
  });
  state.targetsVersion = TARGETS_VERSION;
  return state;
}

async function getState(env) {
  if (env.WORKOUT_KV) {
    const raw = await env.WORKOUT_KV.get(STATE_KEY);
    if (raw) return ensureExercises(JSON.parse(raw));
  }
  return createInitialState();
}

async function putState(env, state) {
  if (env.WORKOUT_KV) {
    await env.WORKOUT_KV.put(STATE_KEY, JSON.stringify(state));
  }
}

function ensureDay(state, date) {
  if (!state.records[date]) {
    const empty = {};
    state.exercises.forEach((e) => { empty[e.id] = 0; });
    state.records[date] = { mingyi: { ...empty }, weirong: { ...empty } };
  }
  return state.records[date];
}

function getUserPoints(state, userId, date) {
  const day = ensureDay(state, date);
  let pts = 0;
  state.exercises.forEach((ex) => {
    const cur = Math.min(ex.target, Number(day[userId]?.[ex.id] || 0));
    if (ex.target > 0) pts += (cur / ex.target) * POINTS_PER_EXERCISE;
  });
  return Math.round(pts);
}

function buildReminderSummary(state) {
  const date = todayKey();
  const a = getUserPoints(state, "mingyi", date);
  const b = getUserPoints(state, "weirong", date);
  const nameA = state.users.mingyi.name;
  const nameB = state.users.weirong.name;

  let status = "兩人目前平手，快搶先點亮格子！";
  if (a >= FULL_SCORE_POINTS && b >= FULL_SCORE_POINTS) status = `🎉 ${nameA}與${nameB}今日都滿分了！`;
  else if (a > b) status = `🔥 ${nameA}領先 ${a - b} 分，${nameB}加油追上！`;
  else if (b > a) status = `🔥 ${nameB}領先 ${b - a} 分，${nameA}加油追上！`;

  return `【每日運動滿分格 · 半小時督促】\n${nameA}：${a}/${FULL_SCORE_POINTS} 分（${Math.min(100, a)}%）\n${nameB}：${b}/${FULL_SCORE_POINTS} 分（${Math.min(100, b)}%）\n${status}`;
}

async function replyLine(env, replyToken, text) {
  if (!env.LINE_CHANNEL_ACCESS_TOKEN) return;
  await fetch("https://api.line.me/v2/bot/message/reply", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.LINE_CHANNEL_ACCESS_TOKEN}`
    },
    body: JSON.stringify({
      replyToken,
      messages: [{ type: "text", text }]
    })
  });
}

async function pushLine(env, to, text) {
  if (!env.LINE_CHANNEL_ACCESS_TOKEN || !to) return;
  await fetch("https://api.line.me/v2/bot/message/push", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.LINE_CHANNEL_ACCESS_TOKEN}`
    },
    body: JSON.stringify({
      to,
      messages: [{ type: "text", text }]
    })
  });
}

function corsHeaders(request) {
  const origin = request?.headers?.get("Origin") || "*";
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-User-Email",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin"
  };
}

function jsonResponse(data, status = 200, request = null) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...corsHeaders(request)
    }
  });
}

export default {
  async fetch(request, env) {
    try {
    const url = new URL(request.url);
    const { pathname } = url;

    if (request.method === "OPTIONS" && pathname.startsWith("/api/")) {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    if (pathname === "/api/state" && request.method === "GET") {
      const state = await getState(env);
      return jsonResponse({ ok: true, state }, 200, request);
    }

    if (pathname === "/api/record" && request.method === "POST") {
      const state = await getState(env);
      const body = await request.json();
      const { date = todayKey(), userId, exerciseId, value, activityText } = body;
      if (!isAuthorizedActor(request, body, userId)) {
        return jsonResponse({ ok: false, error: "Forbidden: account mismatch" }, 403, request);
      }
      const day = ensureDay(state, date);
      const ex = state.exercises.find((e) => e.id === exerciseId);
      if (ex && day[userId]) {
        day[userId][exerciseId] = Math.max(0, Math.min(ex.target, Number(value || 0)));
        if (activityText) {
          state.activities.unshift({ id: `act-${Date.now()}`, date, time: nowTime(), userId, text: activityText });
          state.activities = state.activities.slice(0, 60);
        }
        await putState(env, state);
      }
      return jsonResponse({ ok: true, state }, 200, request);
    }

    if (pathname === "/api/full-score" && request.method === "POST") {
      const state = await getState(env);
      const body = await request.json();
      const { date = todayKey(), userId, exerciseIds, activityText } = body;
      if (!isAuthorizedActor(request, body, userId)) {
        return jsonResponse({ ok: false, error: "Forbidden: account mismatch" }, 403, request);
      }
      const day = ensureDay(state, date);
      const idsToFill = Array.isArray(exerciseIds) && exerciseIds.length
        ? exerciseIds
        : state.exercises.filter((e) => e.category === "base").map((e) => e.id);
      state.exercises.forEach((ex) => {
        if (idsToFill.includes(ex.id)) day[userId][ex.id] = ex.target;
      });
      if (activityText) {
        state.activities.unshift({ id: `act-${Date.now()}`, date, time: nowTime(), userId, text: activityText });
        state.activities = state.activities.slice(0, 60);
      }
      await putState(env, state);
      return jsonResponse({ ok: true, state }, 200, request);
    }

    if (pathname === "/api/reset" && request.method === "POST") {
      const state = await getState(env);
      const body = await request.json();
      const { date = todayKey(), userId, activityText } = body;
      if (!isAuthorizedActor(request, body, userId)) {
        return jsonResponse({ ok: false, error: "Forbidden: account mismatch" }, 403, request);
      }
      const day = ensureDay(state, date);
      state.exercises.forEach((ex) => { day[userId][ex.id] = 0; });
      if (activityText) {
        state.activities.unshift({ id: `act-${Date.now()}`, date, time: nowTime(), userId, text: activityText });
        state.activities = state.activities.slice(0, 60);
      }
      await putState(env, state);
      return jsonResponse({ ok: true, state }, 200, request);
    }

    if (pathname === "/api/sync-state" && request.method === "POST") {
      const body = await request.json();
      if (body && body.state) {
        const current = await getState(env);
        // Merge settings, user names, exercise targets without clobbering records blindly
        current.users = body.state.users || current.users;
        current.exercises = body.state.exercises || current.exercises;
        current.settings = { ...(current.settings || {}), ...(body.state.settings || {}) };
        if (body.mergeRecords && body.state.records) {
          current.records = { ...current.records, ...body.state.records };
        }
        await putState(env, current);
        return jsonResponse({ ok: true, state: current }, 200, request);
      }
      return jsonResponse({ ok: false, error: "Missing state" }, 400, request);
    }

    // LINE Webhook for AI教練
    if (pathname === "/api/line/webhook" && request.method === "POST") {
      const body = await request.json();
      const state = await getState(env);
      const date = todayKey();
      const day = ensureDay(state, date);

      for (const event of body.events || []) {
        if (event.type !== "message" || event.message?.type !== "text") continue;
        const text = (event.message.text || "").trim();
        let userId = "mingyi";
        if (text.includes(state.users.weirong.name) || text.includes("偉榮")) userId = "weirong";
        else if (text.includes(state.users.mingyi.name) || text.includes("明翊")) userId = "mingyi";

        if (/做完了|全部完成|滿分/.test(text)) {
          state.exercises.forEach((ex) => { day[userId][ex.id] = ex.target; });
          state.activities.unshift({
            id: `line-${Date.now()}`,
            date,
            time: nowTime(),
            userId,
            text: `${state.users[userId].name} 透過 AI教練 回報全部做完（滿分！）`
          });
          await putState(env, state);
          await replyLine(env, event.replyToken, `收到！AI教練已幫 ${state.users[userId].name} 記錄今日滿分！🎉\n\n${buildReminderSummary(state)}`);
        } else if (/進度|戰況/.test(text)) {
          await replyLine(env, event.replyToken, buildReminderSummary(state));
        }
      }
      return jsonResponse({ ok: true });
    }

    // Serve static frontend files
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response("Not Found", { status: 404 });
    } catch (err) {
      return jsonResponse({ ok: false, error: String(err && err.stack ? err.stack : err) }, 500, request);
    }
  },

  // 30-Minute Mutual Progress Reminder Cron
  async scheduled(_event, env) {
    const state = await getState(env);
    if (!state.settings?.reminderEnabled) return;
    const hour = taipeiNow().getUTCHours();
    // Only remind during waking hours (08:00 - 23:00 Taipei time)
    if (hour < 8 || hour > 23) return;
    if (env.LINE_GROUP_ID) {
      await pushLine(env, env.LINE_GROUP_ID, buildReminderSummary(state));
    }
  }
};
