// Data store — Supabase when configured, localStorage fallback for solo dev.
import { supabase } from "./supabase";

const USE_SUPABASE = !!supabase;

// ─── localStorage fallback ──────────────────────────────────

const KEYS = {
  USER: "gs_user",
  WORKOUTS: "gs_workouts",
  SIGNALS: "gs_signals",
  MATCHES: "gs_matches",
  GYM: "gs_gym",
};

function lsLoad(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
function lsSave(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

// ─── User ───────────────────────────────────────────────────

export function getUser() {
  return lsLoad(KEYS.USER);
}

export async function saveUser(user) {
  if (USE_SUPABASE) {
    const { error } = await supabase.from("users").insert({
      id: user.id,
      username: user.username,
      emoji: user.emoji,
      slogan: user.slogan,
      gym: user.gym,
      lat: user.lat || null,
      lng: user.lng || null,
      created_at: user.createdAt,
    });
    if (error) throw error;
  }
  lsSave(KEYS.USER, user);
}

export function logout() {
  [KEYS.USER, KEYS.WORKOUTS, KEYS.SIGNALS, KEYS.MATCHES].forEach((k) =>
    localStorage.removeItem(k)
  );
}

export function saveGym(gym) {
  lsSave(KEYS.GYM, gym);
}

export function getGym() {
  return lsLoad(KEYS.GYM);
}

// ─── Workouts ───────────────────────────────────────────────

export async function fetchWorkouts(gym) {
  if (!USE_SUPABASE) return lsLoad(KEYS.WORKOUTS) || [];

  let query = supabase.from("workouts").select("*");
  if (gym) query = query.eq("gym", gym);
  const { data, error } = await query.order("created_at", { ascending: false });
  if (error) throw error;
  // Map DB columns to camelCase for frontend
  return (data || []).map((w) => ({
    id: w.id,
    userId: w.user_id,
    gym: w.gym,
    date: w.date,
    timeWindow: w.time_window,
    exercises: w.exercises,
    createdAt: w.created_at,
  }));
}

let _workoutsCache = null;

export function getWorkouts() {
  if (USE_SUPABASE) return _workoutsCache || [];
  return lsLoad(KEYS.WORKOUTS) || [];
}

// Haversine distance in meters
export function distanceBetween(lat1, lng1, lat2, lng2) {
  if (!lat1 || !lng1 || !lat2 || !lng2) return Infinity;
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Filter workouts by proximity (within 300m if GPS available)
export function filterNearby(workouts, lat, lng, radius = 300) {
  if (!lat || !lng) return workouts;
  return workouts.filter((w) => {
    if (!w.lat || !w.lng) return true; // keep workouts without GPS
    return distanceBetween(lat, lng, w.lat, w.lng) <= radius;
  });
}

export async function saveWorkout(workout) {
  if (USE_SUPABASE) {
    const { error } = await supabase.from("workouts").insert({
      id: workout.id,
      user_id: workout.userId,
      gym: workout.gym,
      date: workout.date,
      time_window: workout.timeWindow,
      exercises: workout.exercises,
      lat: workout.lat || null,
      lng: workout.lng || null,
      created_at: workout.createdAt,
    });
    if (error) throw error;
    _workoutsCache = await fetchWorkouts(workout.gym);
    return workout;
  }

  const workouts = getWorkouts();
  workouts.unshift(workout);
  lsSave(KEYS.WORKOUTS, workouts);
  return workout;
}

export function getWorkoutsByUser(userId) {
  return getWorkouts().filter((w) => w.userId === userId);
}

export function getWorkoutsByGym(gym) {
  return getWorkouts().filter((w) => w.gym === gym);
}

// ─── Signals ────────────────────────────────────────────────

let _signalsCache = null;
let _matchesCache = null;

export function getSignals() {
  if (USE_SUPABASE) return _signalsCache || [];
  return lsLoad(KEYS.SIGNALS) || [];
}

export async function sendSignal(fromUserId, toWorkoutId) {
  if (USE_SUPABASE) {
    // Dedup check
    const { data: existing } = await supabase
      .from("signals")
      .select("id")
      .eq("from_user_id", fromUserId)
      .eq("to_workout_id", toWorkoutId)
      .maybeSingle();

    if (existing) return { signal: null, match: null };

    const signalId = crypto.randomUUID();
    const { error } = await supabase.from("signals").insert({
      id: signalId,
      from_user_id: fromUserId,
      to_workout_id: toWorkoutId,
      created_at: new Date().toISOString(),
    });
    if (error) throw error;

    // Check for mutual match
    const { data: targetWorkout } = await supabase
      .from("workouts")
      .select("user_id")
      .eq("id", toWorkoutId)
      .maybeSingle();

    let match = null;
    if (targetWorkout) {
      const { data: myWorkouts } = await supabase
        .from("workouts")
        .select("id")
        .eq("user_id", fromUserId);

      if (myWorkouts && myWorkouts.length > 0) {
        const myIds = myWorkouts.map((w) => w.id);
        const { data: reverse } = await supabase
          .from("signals")
          .select("id")
          .eq("from_user_id", targetWorkout.user_id)
          .in("to_workout_id", myIds)
          .maybeSingle();

        if (reverse) {
          const matchId = crypto.randomUUID();
          await supabase.from("matches").insert({
            id: matchId,
            user_a: fromUserId,
            user_b: targetWorkout.user_id,
            created_at: new Date().toISOString(),
          });
          match = {
            id: matchId,
            userA: fromUserId,
            userB: targetWorkout.user_id,
            createdAt: new Date().toISOString(),
          };
        }
      }
    }

    return {
      signal: { id: signalId, fromUserId, toWorkoutId, createdAt: new Date().toISOString() },
      match,
    };
  }

  // localStorage mode
  const signals = getSignals();
  if (signals.find((s) => s.fromUserId === fromUserId && s.toWorkoutId === toWorkoutId)) {
    return { signal: null, match: null };
  }
  const signal = {
    id: crypto.randomUUID(),
    fromUserId,
    toWorkoutId,
    createdAt: new Date().toISOString(),
  };
  signals.push(signal);
  lsSave(KEYS.SIGNALS, signals);

  const workouts = getWorkouts();
  const tw = workouts.find((w) => w.id === toWorkoutId);
  let match = null;
  if (tw) {
    const fw = workouts.filter((w) => w.userId === fromUserId);
    for (const w of fw) {
      const rev = signals.find((s) => s.fromUserId === tw.userId && s.toWorkoutId === w.id);
      if (rev) {
        match = {
          id: crypto.randomUUID(),
          userA: signal.fromUserId,
          userB: tw.userId,
          createdAt: new Date().toISOString(),
        };
        const matches = getMatches();
        matches.push(match);
        lsSave(KEYS.MATCHES, matches);
        break;
      }
    }
  }
  return { signal, match };
}

// ─── Matches ────────────────────────────────────────────────

export function getMatches() {
  if (USE_SUPABASE) return _matchesCache || [];
  return lsLoad(KEYS.MATCHES) || [];
}

export function getMatchesForUser(userId) {
  return getMatches().filter((m) => m.userA === userId || m.userB === userId);
}

export async function fetchMatches(userId) {
  if (!USE_SUPABASE) return lsLoad(KEYS.MATCHES) || [];
  const { data, error } = await supabase
    .from("matches")
    .select("*")
    .or(`user_a.eq.${userId},user_b.eq.${userId}`)
    .order("created_at", { ascending: false });
  if (error) throw error;
  _matchesCache = (data || []).map((m) => ({
    id: m.id,
    userA: m.user_a,
    userB: m.user_b,
    createdAt: m.created_at,
  }));
  return _matchesCache;
}

// ─── Other users (for display) ──────────────────────────────

export async function fetchUser(userId) {
  if (!USE_SUPABASE) {
    const u = getUser();
    if (u && u.id === userId) return u;
    return { id: userId, username: "训练搭子", emoji: "🏋", slogan: "", gym: "" };
  }
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("id", userId)
    .maybeSingle();
  if (error || !data) return { id: userId, username: "训练搭子", emoji: "🏋", slogan: "", gym: "" };
  return {
    id: data.id,
    username: data.username,
    emoji: data.emoji,
    slogan: data.slogan,
    gym: data.gym,
  };
}

// ─── Gym list ──────────────────────────────────────────────

export async function fetchGyms() {
  if (!USE_SUPABASE) {
    const gym = getGym();
    return gym ? [gym] : [];
  }
  const { data, error } = await supabase
    .from("users")
    .select("gym");
  if (error) return [];
  const gyms = [...new Set((data || []).map((u) => u.gym))].sort();
  return gyms;
}

// ─── Messages ──────────────────────────────────────────────

export async function getMessages(matchId) {
  if (!USE_SUPABASE) {
    return lsLoad(`gs_msgs_${matchId}`) || [];
  }
  const { data, error } = await supabase
    .from("messages")
    .select("*")
    .eq("match_id", matchId)
    .order("created_at", { ascending: true });
  if (error) return [];
  return (data || []).map((m) => ({
    id: m.id,
    matchId: m.match_id,
    senderId: m.sender_id,
    text: m.text,
    createdAt: m.created_at,
  }));
}

export async function sendMessage(msg) {
  if (!USE_SUPABASE) {
    const msgs = lsLoad(`gs_msgs_${msg.matchId}`) || [];
    msgs.push(msg);
    lsSave(`gs_msgs_${msg.matchId}`, msgs);
    return msg;
  }
  const { error } = await supabase.from("messages").insert({
    id: msg.id,
    match_id: msg.matchId,
    sender_id: msg.senderId,
    text: msg.text,
    created_at: msg.createdAt,
  });
  if (error) throw error;
  return msg;
}

// ─── Block / Report ────────────────────────────────────────

export async function fetchBlocks(userId) {
  if (!USE_SUPABASE) return lsLoad("gs_blocks") || [];
  const { data, error } = await supabase
    .from("blocks")
    .select("blocked_id")
    .eq("user_id", userId);
  if (error) return [];
  return (data || []).map((b) => b.blocked_id);
}

export async function blockUser(userId, blockedId, reason) {
  if (!USE_SUPABASE) {
    const blocks = lsLoad("gs_blocks") || [];
    if (!blocks.find((b) => b.userId === userId && b.blockedId === blockedId)) {
      blocks.push({ userId, blockedId, reason, createdAt: new Date().toISOString() });
      lsSave("gs_blocks", blocks);
    }
    // Also remove any matches between them
    const matches = getMatches().filter(
      (m) => !((m.userA === userId && m.userB === blockedId) || (m.userA === blockedId && m.userB === userId))
    );
    lsSave(KEYS.MATCHES, matches);
    return;
  }
  await supabase.from("blocks").insert({
    user_id: userId,
    blocked_id: blockedId,
    reason: reason || null,
    created_at: new Date().toISOString(),
  });
  // Remove matches between blocked users
  await supabase.from("matches").delete().or(
    `and(user_a.eq.${userId},user_b.eq.${blockedId}),and(user_a.eq.${blockedId},user_b.eq.${userId})`
  );
}

export async function unblockUser(userId, blockedId) {
  if (!USE_SUPABASE) {
    const blocks = (lsLoad("gs_blocks") || []).filter(
      (b) => !(b.userId === userId && b.blockedId === blockedId)
    );
    lsSave("gs_blocks", blocks);
    return;
  }
  await supabase.from("blocks").delete()
    .eq("user_id", userId)
    .eq("blocked_id", blockedId);
}

export async function reportUser(reporterId, reportedId, reason) {
  if (!USE_SUPABASE) {
    const reports = lsLoad("gs_reports") || [];
    reports.push({ reporterId, reportedId, reason, createdAt: new Date().toISOString() });
    lsSave("gs_reports", reports);
    return;
  }
  await supabase.from("reports").insert({
    reporter_id: reporterId,
    reported_id: reportedId,
    reason,
    created_at: new Date().toISOString(),
  });
}

// ─── Init ───────────────────────────────────────────────────

export async function init(gym) {
  if (USE_SUPABASE) {
    _workoutsCache = await fetchWorkouts(gym);
    const user = getUser();
    if (user) {
      _matchesCache = await fetchMatches(user.id);
    }
  }
}
