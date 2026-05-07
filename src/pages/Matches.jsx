import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Heart, MessageCircle, UserX, ShieldAlert } from "lucide-react";
import { useUser } from "../App";
import { getMatchesForUser, fetchMatches, fetchUser, blockUser, unblockUser, reportUser, fetchBlocks } from "../lib/store";
import { supabase } from "../lib/supabase";

export default function Matches() {
  const { user } = useUser();
  const navigate = useNavigate();
  const [matches, setMatches] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [blocked, setBlocked] = useState(new Set());
  const [confirmBlock, setConfirmBlock] = useState(null);
  const [reporting, setReporting] = useState(null);

  useEffect(() => {
    async function load() {
      let data;
      if (supabase) {
        data = await fetchMatches(user.id);
        const b = await fetchBlocks(user.id);
        setBlocked(new Set(b));
      } else {
        data = getMatchesForUser(user.id);
        const b = lsLoadBlocks();
        setBlocked(new Set(b.map((x) => x.blockedId)));
      }
      const resolved = await Promise.all(
        (data || []).map(async (m) => {
          const otherId = m.userA === user.id ? m.userB : m.userA;
          const other = await fetchUser(otherId);
          return { ...m, otherUser: other };
        })
      );
      setMatches(resolved);
      setLoaded(true);
    }
    load();
  }, [user.id]);

  function lsLoadBlocks() {
    try { return JSON.parse(localStorage.getItem("gs_blocks")) || []; } catch { return []; }
  }

  async function handleBlock(match) {
    const otherId = match.otherUser.id;
    if (confirmBlock !== otherId) {
      setConfirmBlock(otherId);
      return;
    }
    await blockUser(user.id, otherId, "unwanted");
    setBlocked(new Set([...blocked, otherId]));
    setMatches(matches.filter((m) => m.otherUser.id !== otherId));
    setConfirmBlock(null);
  }

  async function handleUnblock(otherId) {
    await unblockUser(user.id, otherId);
    const next = new Set(blocked);
    next.delete(otherId);
    setBlocked(next);
  }

  async function handleReport(match) {
    const otherId = match.otherUser.id;
    if (reporting !== otherId) {
      setReporting(otherId);
      return;
    }
    await reportUser(user.id, otherId, "inappropriate");
    await handleBlock(match);
    setReporting(null);
  }

  return (
    <div className="page fade-in">
      <h1 className="page-title">我的匹配</h1>

      {!loaded && (
        <div className="empty-state">
          <p>加载中...</p>
        </div>
      )}

      {loaded && matches.length === 0 && (
        <div className="empty-state">
          <Heart />
          <p>还没有匹配</p>
          <p style={{ fontSize: 12, marginTop: 4 }}>
            在"记录"页给同时段训练的人发信号<br />
            对方也给你发信号 → 匹配成功
          </p>
        </div>
      )}

      {matches.map((match) => (
        <div
          key={match.id}
          className="card fade-in"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 36 }}>{match.otherUser.emoji}</span>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>
                {match.otherUser.username}
              </div>
              <div style={{ fontSize: 13, color: "var(--text-dim)" }}>
                {match.otherUser.slogan}
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: "var(--text-dim)",
                  marginTop: 2,
                }}
              >
                {match.otherUser.gym} ·{" "}
                {new Date(match.createdAt).toLocaleDateString("zh-CN")}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            {blocked.has(match.otherUser.id) ? (
              <button
                className="btn btn-sm btn-outline"
                style={{ width: "auto" }}
                onClick={() => handleUnblock(match.otherUser.id)}
              >
                已屏蔽（取消）
              </button>
            ) : (
              <>
                <button
                  className="btn btn-sm btn-primary"
                  style={{ width: "auto" }}
                  title="发消息"
                  onClick={() => navigate(`/chat/${match.id}/${match.otherUser.id}`)}
                >
                  <MessageCircle size={16} />
                </button>
                <button
                  className="btn btn-sm btn-outline"
                  style={{ width: "auto", color: "var(--danger)", borderColor: "var(--danger)" }}
                  title={confirmBlock === match.otherUser.id ? "再点一次确认屏蔽" : "屏蔽并解除匹配"}
                  onClick={() => handleBlock(match)}
                >
                  <UserX size={16} />
                  {confirmBlock === match.otherUser.id ? "确认?" : ""}
                </button>
                <button
                  className="btn btn-sm btn-outline"
                  style={{ width: "auto", color: "#fbbf24", borderColor: "#fbbf24" }}
                  title={reporting === match.otherUser.id ? "再点一次确认举报" : "举报用户"}
                  onClick={() => handleReport(match)}
                >
                  <ShieldAlert size={14} />
                  {reporting === match.otherUser.id ? "确认?" : ""}
                </button>
              </>
            )}
          </div>
        </div>
      ))}

      <div
        className="card"
        style={{
          marginTop: 24,
          background: "transparent",
          border: "1px dashed var(--border)",
        }}
      >
        <div style={{ fontSize: 12, color: "var(--text-dim)", lineHeight: 1.8 }}>
          <strong>怎么匹配？</strong>
          <br />
          1. 去健身房完成训练并记录
          <br />
          2. 在"记录"页看到同时段训练的人
          <br />
          3. 给感兴趣的人发信号（对方看不到你是谁）
          <br />
          4. 对方也发了信号 → 双向匹配成功，身份解锁！
          <br />
          <br />
          你的真实头像和名字只有匹配后才暴露。
        </div>
      </div>
    </div>
  );
}
