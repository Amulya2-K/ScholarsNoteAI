import { useEffect, useRef, useState } from "react";
import { Sparkles, Send, FileText, Layers } from "lucide-react";
import { askTutor } from "../../services/api";

const MODE_NOTE = {
  extractive: "AI is busy — showing the closest passage from your notes instead.",
  "no-match": "",
};

export default function ChatPanel({ notebook, weakTopics, onOpenPage }) {
  const [messages, setMessages] = useState([
    {
      intro: true,
      sender: "ai",
      text: `Hi! Ask me anything about "${notebook.title}". I answer only from your uploaded material and cite the page.`,
    },
  ]);
  const [input, setInput] = useState("");
  const [scope, setScope] = useState("notebook");
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, busy]);

  const send = async (raw) => {
    const message = (raw ?? input).trim();
    if (!message || busy) return;

    const history = messages.filter((m) => !m.intro);
    setMessages((prev) => [...prev, { sender: "user", text: message }]);
    setInput("");
    setBusy(true);

    try {
      const res = await askTutor(notebook.id, message, history, scope);
      setMessages((prev) => [
        ...prev,
        { sender: "ai", text: res.answer, sources: res.sources, mode: res.mode },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { sender: "ai", text: `Sorry, I couldn't answer that: ${err.message}`, mode: "error" },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const suggestions = weakTopics.slice(0, 3).map((t) => `Explain "${t.title}" simply`);

  return (
    <div className="chat-workspace">
      <div className="sn-chat-toolbar">
        <div className="sn-segmented">
          <button className={scope === "notebook" ? "active" : ""} onClick={() => setScope("notebook")}>
            <FileText size={13} /> This notebook
          </button>
          <button className={scope === "project" ? "active" : ""} onClick={() => setScope("project")}>
            <Layers size={13} /> Whole project
          </button>
        </div>
      </div>

      <div className="chat-messages-box">
        {messages.map((msg, idx) => (
          <div key={idx} className={`chat-bubble-wrapper ${msg.sender}`}>
            <div className="chat-bubble">
              {msg.sender === "ai" && <Sparkles size={14} className="ai-icon-small" />}
              <p style={{ whiteSpace: "pre-wrap" }}>{msg.text}</p>

              {msg.mode && MODE_NOTE[msg.mode] && <p className="sn-muted sn-small">{MODE_NOTE[msg.mode]}</p>}

              {msg.sources?.length > 0 && (
                <div className="sn-sources">
                  <span>Sources:</span>
                  {msg.sources.map((s, i) => {
                    const sameNotebook = !s.notebookId || s.notebookId === notebook.id;
                    return (
                      <button
                        key={i}
                        className="sn-source-chip"
                        disabled={!sameNotebook}
                        title={sameNotebook ? "Open this page" : s.notebookTitle}
                        onClick={() => sameNotebook && onOpenPage(s.pageNumber)}
                      >
                        {s.notebookTitle && !sameNotebook ? `${s.notebookTitle} · ` : ""}
                        Page {s.pageNumber}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ))}
        {busy && (
          <div className="chat-bubble-wrapper ai">
            <div className="chat-bubble sn-typing">
              <Sparkles size={14} className="ai-icon-small" /> Searching your notes…
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {suggestions.length > 0 && messages.length === 1 && (
        <div className="sn-suggestions">
          {suggestions.map((s) => (
            <button key={s} onClick={() => send(s)}>
              {s}
            </button>
          ))}
        </div>
      )}

      <form
        className="chat-input-form"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <input
          type="text"
          placeholder={`Ask about "${notebook.title}"…`}
          value={input}
          maxLength={1000}
          onChange={(e) => setInput(e.target.value)}
        />
        <button type="submit" disabled={busy} aria-label="Send">
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}
