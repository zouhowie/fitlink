import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Send } from "lucide-react";
import { useUser } from "../App";
import { fetchUser, getMessages, sendMessage } from "../lib/store";

export default function Chat() {
  const { matchId, otherId } = useParams();
  const { user } = useUser();
  const navigate = useNavigate();
  const [other, setOther] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [loaded, setLoaded] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    async function load() {
      const u = await fetchUser(otherId);
      setOther(u);
      const msgs = await getMessages(matchId);
      setMessages(msgs);
      setLoaded(true);
    }
    load();
  }, [matchId, otherId]);

  useEffect(() => {
    // Poll for new messages every 2s
    if (!loaded) return;
    const interval = setInterval(async () => {
      const msgs = await getMessages(matchId);
      setMessages(msgs);
    }, 2000);
    return () => clearInterval(interval);
  }, [loaded, matchId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSend(e) {
    e.preventDefault();
    if (!text.trim()) return;
    await sendMessage({
      id: crypto.randomUUID(),
      matchId,
      senderId: user.id,
      text: text.trim(),
      createdAt: new Date().toISOString(),
    });
    setText("");
    const msgs = await getMessages(matchId);
    setMessages(msgs);
  }

  if (!loaded) {
    return (
      <div className="page" style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ color: "var(--text-dim)" }}>加载中...</p>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100dvh" }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "12px 16px",
          background: "var(--surface)",
          borderBottom: "1px solid var(--border)",
          position: "sticky",
          top: 0,
          zIndex: 10,
        }}
      >
        <button
          onClick={() => navigate("/matches")}
          style={{ background: "none", color: "var(--text)", padding: 4 }}
        >
          <ArrowLeft size={20} />
        </button>
        <span style={{ fontSize: 36 }}>{other.emoji}</span>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15 }}>{other.username}</div>
          <div style={{ fontSize: 12, color: "var(--text-dim)" }}>
            {other.gym}
          </div>
        </div>
      </div>

      {/* Messages */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "16px",
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        {messages.length === 0 && (
          <div style={{ textAlign: "center", color: "var(--text-dim)", marginTop: 60, fontSize: 14 }}>
            匹配成功！发第一句话吧
          </div>
        )}
        {messages.map((msg) => {
          const isMe = msg.senderId === user.id;
          return (
            <div
              key={msg.id}
              style={{
                alignSelf: isMe ? "flex-end" : "flex-start",
                maxWidth: "75%",
                padding: "10px 14px",
                borderRadius: 16,
                background: isMe ? "var(--accent)" : "var(--surface)",
                color: isMe ? "#0f0f0f" : "var(--text)",
                fontSize: 14,
                lineHeight: 1.5,
              }}
            >
              {msg.text}
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSend}
        style={{
          display: "flex",
          gap: 8,
          padding: "12px 16px",
          paddingBottom: "calc(12px + env(safe-area-inset-bottom, 0px))",
          background: "var(--surface)",
          borderTop: "1px solid var(--border)",
        }}
      >
        <input
          className="input"
          placeholder="输入消息..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          style={{ flex: 1 }}
          autoFocus
        />
        <button
          type="submit"
          className="btn btn-primary"
          style={{ width: 48, height: 48, padding: 0, flexShrink: 0 }}
          disabled={!text.trim()}
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  );
}
