import { useState } from "react";
import { Plus, Trash2, Check, Timer } from "lucide-react";
import { useUser } from "../App";
import { saveWorkout } from "../lib/store";

const EXERCISE_PRESETS = [
  "杠铃卧推", "哑铃飞鸟", "上斜卧推",
  "深蹲", "硬拉", "腿举", "腿弯举",
  "引体向上", "杠铃划船", "高位下拉", "坐姿划船",
  "杠铃弯举", "绳索下压", "锤式弯举",
  "哑铃推举", "侧平举", "面拉",
  "卷腹", "平板支撑", "悬垂举腿",
];

const TIME_WINDOWS = [
  { value: "morning", label: "上午 (6-12点)" },
  { value: "afternoon", label: "下午 (12-18点)" },
  { value: "evening", label: "晚上 (18-24点)" },
];

function getTimeWindow() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 18) return "afternoon";
  return "evening";
}

export default function TrainingLog() {
  const { user } = useUser();
  const [exercises, setExercises] = useState([]);
  const [showPresets, setShowPresets] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  function addExercise(name) {
    setExercises([
      ...exercises,
      { id: crypto.randomUUID(), name, sets: [{ reps: "", weight: "" }] },
    ]);
    setShowPresets(false);
  }

  function removeExercise(id) {
    setExercises(exercises.filter((e) => e.id !== id));
  }

  function addSet(exerciseId) {
    setExercises(
      exercises.map((e) =>
        e.id === exerciseId
          ? { ...e, sets: [...e.sets, { reps: "", weight: "" }] }
          : e
      )
    );
  }

  function updateSet(exerciseId, setIdx, field, value) {
    setExercises(
      exercises.map((e) =>
        e.id === exerciseId
          ? {
              ...e,
              sets: e.sets.map((s, i) =>
                i === setIdx ? { ...s, [field]: value } : s
              ),
            }
          : e
      )
    );
  }

  function removeSet(exerciseId, setIdx) {
    setExercises(
      exercises.map((e) =>
        e.id === exerciseId
          ? { ...e, sets: e.sets.filter((_, i) => i !== setIdx) }
          : e
      )
    );
  }

  async function handleSubmit() {
    const valid = exercises
      .map((e) => ({
        ...e,
        sets: e.sets.filter((s) => s.reps || s.weight),
      }))
      .filter((e) => e.sets.length > 0);

    if (valid.length === 0) return;

    // Try to get GPS
    let lat = null, lng = null;
    if (navigator.geolocation) {
      try {
        const pos = await new Promise((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 })
        );
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
      } catch {}
    }

    const today = new Date().toISOString().split("T")[0];
    await saveWorkout({
      id: crypto.randomUUID(),
      userId: user.id,
      gym: user.gym,
      date: today,
      timeWindow: getTimeWindow(),
      exercises: valid,
      lat,
      lng,
      createdAt: new Date().toISOString(),
    });

    setExercises([]);
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 2000);
  }

  if (submitted) {
    return (
      <div className="page fade-in">
        <div
          style={{
            textAlign: "center",
            marginTop: 120,
          }}
        >
          <div
            style={{
              width: 80,
              height: 80,
              borderRadius: "50%",
              background: "var(--accent-dim)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 20px",
            }}
          >
            <Check size={40} color="var(--accent)" />
          </div>
          <h2 style={{ fontSize: 22, marginBottom: 8 }}>训练已记录</h2>
          <p style={{ color: "var(--text-dim)", fontSize: 14 }}>
            离开健身房后查看你的匹配
          </p>
          <button
            className="btn btn-outline"
            style={{ marginTop: 24 }}
            onClick={() => setSubmitted(false)}
          >
            继续记录
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page fade-in">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h1 className="page-title" style={{ margin: 0 }}>训练记录</h1>
        <div style={{ fontSize: 12, color: "var(--text-dim)" }}>{user.gym}</div>
      </div>

      {exercises.map((ex) => (
        <div key={ex.id} className="card">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            <span style={{ fontWeight: 700, fontSize: 16 }}>{ex.name}</span>
            <button
              onClick={() => removeExercise(ex.id)}
              style={{
                background: "none",
                color: "var(--text-dim)",
                padding: 4,
              }}
            >
              <Trash2 size={16} />
            </button>
          </div>

          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ color: "var(--text-dim)", fontSize: 12 }}>
                <th style={{ textAlign: "left", padding: "4px 0", fontWeight: 400, width: 40 }}>组</th>
                <th style={{ textAlign: "left", padding: "4px 0", fontWeight: 400 }}>次数</th>
                <th style={{ textAlign: "left", padding: "4px 0", fontWeight: 400 }}>重量(kg)</th>
                <th style={{ width: 36 }}></th>
              </tr>
            </thead>
            <tbody>
              {ex.sets.map((s, i) => (
                <tr key={i}>
                  <td style={{ padding: "4px 0", color: "var(--text-dim)", fontSize: 13 }}>{i + 1}</td>
                  <td style={{ padding: "4px 4px 4px 0" }}>
                    <input
                      className="input"
                      type="number"
                      placeholder="12"
                      value={s.reps}
                      onChange={(e) => updateSet(ex.id, i, "reps", e.target.value)}
                      style={{ padding: "8px 10px", fontSize: 14 }}
                    />
                  </td>
                  <td style={{ padding: "4px 4px 4px 0" }}>
                    <input
                      className="input"
                      type="number"
                      placeholder="60"
                      value={s.weight}
                      onChange={(e) => updateSet(ex.id, i, "weight", e.target.value)}
                      style={{ padding: "8px 10px", fontSize: 14 }}
                    />
                  </td>
                  <td style={{ padding: "4px 0" }}>
                    <button
                      onClick={() => removeSet(ex.id, i)}
                      style={{ background: "none", color: "var(--text-dim)", padding: 4 }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <button
            className="btn btn-outline btn-sm"
            style={{ marginTop: 8 }}
            onClick={() => addSet(ex.id)}
          >
            <Plus size={14} /> 加一组
          </button>
        </div>
      ))}

      {showPresets && (
        <div className="card fade-in">
          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 12, color: "var(--text-dim)" }}>
            选择动作
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {EXERCISE_PRESETS.map((name) => (
              <button
                key={name}
                className="btn btn-outline btn-sm"
                onClick={() => addExercise(name)}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
        <button
          className="btn btn-outline"
          style={{ flex: 1 }}
          onClick={() => setShowPresets(!showPresets)}
        >
          <Plus size={18} />
          {showPresets ? "收起" : "加动作"}
        </button>
        <button
          className="btn btn-primary"
          style={{ flex: 2 }}
          onClick={handleSubmit}
          disabled={exercises.length === 0}
        >
          <Check size={18} />
          完成训练
        </button>
      </div>
    </div>
  );
}
