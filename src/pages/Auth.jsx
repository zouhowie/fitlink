import { useState, useEffect } from "react";
import { UserPlus, MapPin, Navigation } from "lucide-react";
import { useUser } from "../App";
import { saveUser, saveGym, fetchGyms } from "../lib/store";

const EMOJI_OPTIONS = ["💪", "🏋", "🦵", "🏃", "🧘", "🔥", "⚡", "🦍", "🐺", "🦁"];
const SLOGAN_OPTIONS = [
  "练到力竭是跟自己对话",
  "今天也比昨天强一点点",
  "肌肉不会背叛你",
  "没有借口只有练",
  "铁不回答但它听",
];

export default function Auth() {
  const { setUser } = useUser();
  const [step, setStep] = useState(1);
  const [username, setUsername] = useState("");
  const [emoji, setEmoji] = useState("💪");
  const [slogan, setSlogan] = useState(SLOGAN_OPTIONS[0]);
  const [gym, setGym] = useState("");
  const [lat, setLat] = useState(null);
  const [lng, setLng] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState(null);

  const [saving, setSaving] = useState(false);
  const [existingGyms, setExistingGyms] = useState([]);
  const [showGyms, setShowGyms] = useState(false);

  useEffect(() => {
    fetchGyms().then(setExistingGyms);
  }, []);

  useEffect(() => {
    if (step === 2 && !lat) {
      requestLocation();
    }
  }, [step]);

  function requestLocation() {
    if (!navigator.geolocation) {
      setLocError("你的浏览器不支持定位");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude);
        setLng(pos.coords.longitude);
        setLocating(false);
      },
      () => {
        setLocError("定位失败——请手动输入健身房名");
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  }

  const filteredGyms = gym.trim()
    ? existingGyms.filter((g) => g.includes(gym.trim()))
    : existingGyms;

  async function handleSubmit() {
    if (!username.trim() || !gym.trim()) return;
    setSaving(true);
    const user = {
      id: crypto.randomUUID(),
      username: username.trim(),
      emoji,
      slogan,
      gym: gym.trim(),
      lat,
      lng,
      createdAt: new Date().toISOString(),
    };
    await saveUser(user);
    saveGym(gym.trim());
    setUser(user);
  }

  return (
    <div className="page fade-in">
      <div style={{ textAlign: "center", marginTop: 40, marginBottom: 32 }}>
        <div style={{ fontSize: 48, marginBottom: 8 }}>💪</div>
        <h1 style={{ fontSize: 28, fontWeight: 800 }}>FitLink</h1>
        <p style={{ color: "var(--text-dim)", marginTop: 8 }}>
          记录训练 · 发现搭子
        </p>
      </div>

      {step === 1 && (
        <div>
          <div className="form-group">
            <label className="label">你的训练代号</label>
            <input
              className="input"
              placeholder="比如：深蹲侠"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              maxLength={12}
            />
          </div>

          <div className="form-group">
            <label className="label">选一个头像</label>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {EMOJI_OPTIONS.map((e) => (
                <button
                  key={e}
                  onClick={() => setEmoji(e)}
                  style={{
                    fontSize: 28,
                    padding: 8,
                    borderRadius: 12,
                    background: e === emoji ? "var(--accent-dim)" : "var(--surface)",
                    border: e === emoji ? "2px solid var(--accent)" : "2px solid transparent",
                  }}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="label">训练格言</label>
            <select
              className="select"
              value={slogan}
              onChange={(e) => setSlogan(e.target.value)}
            >
              {SLOGAN_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <button
            className="btn btn-primary"
            disabled={!username.trim()}
            onClick={() => setStep(2)}
          >
            下一步
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="fade-in">
          <div className="card" style={{ marginBottom: 20 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ fontSize: 36 }}>{emoji}</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 18 }}>{username || "深蹲侠"}</div>
                <div style={{ color: "var(--text-dim)", fontSize: 13 }}>
                  {slogan}
                </div>
              </div>
            </div>
          </div>

          <div className="form-group">
            <label className="label">你的健身房</label>
            {locating && (
              <div style={{ fontSize: 13, color: "var(--accent)", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
                <Navigation size={14} /> 正在定位...
              </div>
            )}
            {lat && !locating && (
              <div className="badge badge-green" style={{ marginBottom: 8 }}>
                <Navigation size={12} /> 已定位 ({lat.toFixed(2)}, {lng.toFixed(2)})
              </div>
            )}
            {locError && (
              <div style={{ fontSize: 12, color: "var(--danger)", marginBottom: 8 }}>
                {locError}
              </div>
            )}
            <input
              className="input"
              placeholder="搜索或输入健身房名"
              value={gym}
              onChange={(e) => { setGym(e.target.value); setShowGyms(true); }}
              onFocus={() => setShowGyms(true)}
            />
            {showGyms && filteredGyms.length > 0 && (
              <div style={{
                background: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: "var(--radius)",
                marginTop: 4,
                maxHeight: 180,
                overflowY: "auto",
              }}>
                {filteredGyms.map((g) => (
                  <button
                    key={g}
                    onClick={() => { setGym(g); setShowGyms(false); }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      width: "100%",
                      padding: "10px 12px",
                      background: "none",
                      color: "var(--text)",
                      fontSize: 14,
                      borderRadius: 0,
                      textAlign: "left",
                      borderBottom: "1px solid var(--border)",
                    }}
                  >
                    <MapPin size={14} color="var(--accent)" />
                    {g}
                  </button>
                ))}
              </div>
            )}
            {gym.trim() && !existingGyms.includes(gym.trim()) && (
              <div style={{ fontSize: 12, color: "var(--accent)", marginTop: 6 }}>
                新健身房——第一个在这训练的人就是你！
              </div>
            )}
            <div style={{ fontSize: 12, color: "var(--text-dim)", marginTop: 6 }}>
              GPS 自动定位 + 同健身房匹配。可在设置中关闭定位
            </div>
          </div>

          <button
            className="btn btn-primary"
            disabled={!gym.trim() || saving}
            onClick={handleSubmit}
            style={{ marginTop: 12 }}
          >
            <UserPlus size={18} />
            {saving ? "注册中..." : "开始训练"}
          </button>
        </div>
      )}
    </div>
  );
}
