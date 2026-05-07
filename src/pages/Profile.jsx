import { useState } from "react";
import { LogOut, Shield, Dumbbell, Clock } from "lucide-react";
import { useUser } from "../App";
import { logout, getWorkoutsByUser } from "../lib/store";

export default function Profile() {
  const { user, setUser } = useUser();
  const myWorkouts = getWorkoutsByUser(user.id);
  const totalSessions = new Set(myWorkouts.map((w) => `${w.date}|${w.timeWindow}`)).size;
  const totalSets = myWorkouts.reduce(
    (sum, w) => sum + w.exercises.reduce((s, e) => s + e.sets.length, 0),
    0
  );
  const today = new Date().toISOString().split("T")[0];
  const todayWorkouts = myWorkouts.filter((w) => w.date === today);

  function handleLogout() {
    logout();
    setUser(null);
  }

  return (
    <div className="page fade-in">
      <h1 className="page-title">我的</h1>

      {/* Profile Card */}
      <div className="card" style={{ textAlign: "center", padding: "24px 16px" }}>
        <span style={{ fontSize: 56, display: "block", marginBottom: 12 }}>{user.emoji}</span>
        <div style={{ fontSize: 22, fontWeight: 700 }}>{user.username}</div>
        <div style={{ fontSize: 13, color: "var(--text-dim)", marginTop: 4 }}>
          {user.slogan}
        </div>
        <div style={{ fontSize: 12, color: "var(--text-dim)", marginTop: 8 }}>
          {user.gym}
        </div>
      </div>

      {/* Stats */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 10,
          marginBottom: 16,
        }}
      >
        <div className="card" style={{ textAlign: "center" }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: "var(--accent)" }}>
            {totalSessions}
          </div>
          <div style={{ fontSize: 12, color: "var(--text-dim)", marginTop: 4 }}>
            训练次数
          </div>
        </div>
        <div className="card" style={{ textAlign: "center" }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: "var(--accent)" }}>
            {totalSets}
          </div>
          <div style={{ fontSize: 12, color: "var(--text-dim)", marginTop: 4 }}>
            总组数
          </div>
        </div>
      </div>

      {/* Safety Info */}
      <div className="card" style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
          <Shield size={16} color="var(--accent)" />
          <span style={{ fontWeight: 600, fontSize: 14 }}>隐私与安全</span>
        </div>
        <div style={{ fontSize: 12, color: "var(--text-dim)", lineHeight: 1.8 }}>
          你的真实头像和名字只在双向匹配后才对对方可见。
          所有信号都是匿名的——对方无法在收到信号时看到你是谁。
          Block 后对方永久看不到你。
          没有实时位置追踪——只有健身房+时间段。
        </div>
      </div>

      {/* Today's training */}
      {todayWorkouts.length > 0 && (
        <div className="card" style={{ marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <Dumbbell size={16} color="var(--accent)" />
            <span style={{ fontWeight: 600, fontSize: 14 }}>今日训练</span>
          </div>
          {todayWorkouts.map((w) => (
            <div key={w.id} style={{ marginTop: 8 }}>
              {w.exercises.map((ex) => (
                <div
                  key={ex.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "4px 0",
                    fontSize: 13,
                  }}
                >
                  <span>{ex.name}</span>
                  <span style={{ color: "var(--text-dim)" }}>
                    {ex.sets.length} 组
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Logout */}
      <button className="btn btn-danger" onClick={handleLogout}>
        <LogOut size={16} />
        退出登录
      </button>
    </div>
  );
}
