import { useState, useEffect } from "react";
import { Clock, Users, Heart, Send, MapPin } from "lucide-react";
import { useUser } from "../App";
import { fetchWorkouts, getWorkoutsByGym, sendSignal, filterNearby, distanceBetween } from "../lib/store";
import { supabase } from "../lib/supabase";

const WINDOW_LABELS = { morning: "上午", afternoon: "下午", evening: "晚上" };

export default function SessionHistory() {
  const { user } = useUser();
  const [workouts, setWorkouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedWindow, setSelectedWindow] = useState(null);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    async function load() {
      let data;
      if (supabase) {
        data = await fetchWorkouts(user.gym);
      } else {
        data = getWorkoutsByGym(user.gym);
      }
      // Filter by GPS proximity if user has location
      data = filterNearby(data, user.lat, user.lng, 300);
      setWorkouts(data);
      setLoading(false);
    }
    load();
  }, [user.gym, user.lat, user.lng]);

  // Group workouts by date + time window
  const sessions = {};
  workouts.forEach((w) => {
    const key = `${w.date}|${w.timeWindow}`;
    if (!sessions[key]) {
      sessions[key] = { date: w.date, timeWindow: w.timeWindow, workouts: [] };
    }
    sessions[key].workouts.push(w);
  });

  const sessionList = Object.values(sessions).sort(
    (a, b) => b.date.localeCompare(a.date) || b.timeWindow.localeCompare(a.timeWindow)
  );

  function getSessionStats(session) {
    const userIds = new Set(session.workouts.map((w) => w.userId));
    const totalSets = session.workouts.reduce(
      (sum, w) => sum + w.exercises.reduce((s, e) => s + e.sets.length, 0),
      0
    );
    return { userCount: userIds.size, totalSets };
  }

  function getUsersInSession(session) {
    const seen = new Set();
    return session.workouts
      .filter((w) => {
        if (seen.has(w.userId)) return false;
        seen.add(w.userId);
        return true;
      })
      .map((w) => ({
        userId: w.userId,
        workoutId: w.id,
      }));
  }

  async function handleSendSignal(workoutId) {
    const { signal, match } = await sendSignal(user.id, workoutId);
    if (!signal) {
      setFeedback({ type: "info", msg: "你已经给这个人发过信号了" });
    } else if (match) {
      setFeedback({ type: "match", msg: "配对成功！去匹配页聊天吧" });
    } else {
      setFeedback({ type: "sent", msg: "信号已发送——如果对方也发，你们就匹配" });
    }
    setTimeout(() => setFeedback(null), 3000);
  }

  return (
    <div className="page fade-in">
      <h1 className="page-title">训练记录</h1>

      {feedback && (
        <div
          className="card fade-in"
          style={{
            borderColor: feedback.type === "match" ? "var(--accent)" : "var(--border)",
            background: feedback.type === "match" ? "var(--accent-dim)" : "var(--surface)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {feedback.type === "match" ? (
              <Heart size={18} color="var(--accent)" />
            ) : (
              <Send size={18} />
            )}
            <span style={{ fontSize: 14 }}>{feedback.msg}</span>
          </div>
        </div>
      )}

      {loading && (
        <div className="empty-state">
          <p>加载中...</p>
        </div>
      )}

      {!loading && sessionList.length === 0 && (
        <div className="empty-state">
          <Clock />
          <p>还没有训练记录</p>
          <p style={{ fontSize: 12, marginTop: 4 }}>完成一次训练后会出现在这里</p>
        </div>
      )}

      {sessionList.map((session) => {
        const stats = getSessionStats(session);
        const myWorkoutInSession = session.workouts.find(
          (w) => w.userId === user.id
        );
        const otherUsers = getUsersInSession(session).filter(
          (u) => u.userId !== user.id
        );

        return (
          <div key={`${session.date}-${session.timeWindow}`} className="card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 8,
              }}
              onClick={() =>
                setSelectedWindow(
                  selectedWindow === `${session.date}-${session.timeWindow}`
                    ? null
                    : `${session.date}-${session.timeWindow}`
                )
              }
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Clock size={16} color="var(--text-dim)" />
                <span style={{ fontWeight: 600 }}>
                  {session.date} {WINDOW_LABELS[session.timeWindow]}
                </span>
              </div>
              <div style={{ display: "flex", gap: 12, fontSize: 13, color: "var(--text-dim)" }}>
                <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <Users size={14} /> {stats.userCount}
                </span>
                <span>{stats.totalSets} 组</span>
              </div>
            </div>

            {selectedWindow === `${session.date}-${session.timeWindow}` && (
              <div className="fade-in" style={{ marginTop: 8 }}>
                {myWorkoutInSession && (
                  <div
                    style={{
                      padding: "8px 12px",
                      borderRadius: 8,
                      background: "var(--accent-dim)",
                      marginBottom: 12,
                      fontSize: 13,
                    }}
                  >
                    你在这个时段完成了{" "}
                    {myWorkoutInSession.exercises.reduce(
                      (s, e) => s + e.sets.length,
                      0
                    )}{" "}
                    组训练
                  </div>
                )}

                {otherUsers.length > 0 ? (
                  <div style={{ fontSize: 13, color: "var(--text-dim)", marginBottom: 8 }}>
                    同时段训练的人（匿名）：
                  </div>
                ) : (
                  <div style={{ fontSize: 13, color: "var(--text-dim)", marginBottom: 8 }}>
                    这个时段还没有其他人在你的健身房训练
                  </div>
                )}

                {otherUsers.map((u) => (
                  <div
                    key={u.userId}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "10px 12px",
                      background: "var(--bg)",
                      borderRadius: 8,
                      marginBottom: 6,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontSize: 20 }}>❓</span>
                      <span style={{ fontSize: 14 }}>训练搭子</span>
                    </div>
                    <button
                      className="btn btn-sm btn-primary"
                      style={{ width: "auto" }}
                      onClick={() => handleSendSignal(u.workoutId)}
                    >
                      <Send size={14} />
                      发信号
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
