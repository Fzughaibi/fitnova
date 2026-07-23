"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { clearCoachHistoryAction } from "@/actions/coach";
import { useUploadThing } from "@/lib/uploads/client";
import { useI18n } from "./I18nProvider";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  imageUrl?: string | null;
}

export default function CoachChat({ initialMessages }: { initialMessages: Message[] }) {
  const { dict } = useI18n();
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [pendingImage, setPendingImage] = useState<string | null>(null);
  const [imageError, setImageError] = useState("");
  const logRef = useRef<HTMLDivElement>(null);

  const { startUpload, isUploading } = useUploadThing("coachImage", {
    onClientUploadComplete: (res) => {
      if (res?.[0]) setPendingImage(res[0].serverData.imageUrl);
    },
    onUploadError: (err) => setImageError(err.message),
  });

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if ((!text && !pendingImage) || sending) return;

    setError("");
    setInput("");
    const imageUrl = pendingImage;
    setPendingImage(null);
    const userMsg: Message = { id: `u-${Date.now()}`, role: "user", content: text, imageUrl };
    const assistantId = `a-${Date.now()}`;
    setMessages((prev) => [...prev, userMsg, { id: assistantId, role: "assistant", content: "" }]);
    setSending(true);

    try {
      const res = await fetch("/api/coach/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, imageUrl }),
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Something went wrong.");
        setMessages((prev) => prev.filter((m) => m.id !== assistantId));
        setSending(false);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        setMessages((prev) => prev.map((m) => (m.id === assistantId ? { ...m, content: m.content + chunk } : m)));
      }
    } catch {
      setError("Connection lost. Please try again.");
    } finally {
      setSending(false);
    }
  }

  async function handleClear() {
    if (!window.confirm(dict.coach.confirmClear)) return;
    await clearCoachHistoryAction();
    setMessages([]);
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h1>{dict.coach.title}</h1>
        {messages.length > 0 && (
          <button type="button" className="btn-secondary" onClick={handleClear}>
            {dict.coach.clearConversation}
          </button>
        )}
      </div>
      <p className="stat-label">{dict.coach.disclaimer}</p>

      <div className="chat-log" ref={logRef}>
        {messages.length === 0 && <p>{dict.coach.emptyState}</p>}
        {messages.map((m) => (
          <div key={m.id} className={`chat-bubble ${m.role}`}>
            {m.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={m.imageUrl} alt="" className="chat-image" />
            )}
            {m.content || (m.role === "assistant" && !m.imageUrl ? dict.coach.thinking : "")}
          </div>
        ))}
      </div>

      {error && <p className="error">{error}</p>}
      {imageError && <p className="error">{imageError}</p>}

      {pendingImage && (
        <div className="chat-attach-preview">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={pendingImage} alt="" />
          <button type="button" className="btn-secondary" onClick={() => setPendingImage(null)}>
            {dict.common.remove}
          </button>
        </div>
      )}

      <form className="form" onSubmit={handleSend} style={{ flexDirection: "row", gap: 8, maxWidth: "none" }}>
        <label
          className="btn-secondary chat-attach-btn"
          title={isUploading ? dict.coach.uploadingPhoto : dict.coach.attachPhoto}
          aria-label={isUploading ? dict.coach.uploadingPhoto : dict.coach.attachPhoto}
          style={{
            cursor: isUploading ? "default" : "pointer",
            opacity: isUploading ? 0.6 : 1,
          }}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
            <circle cx="12" cy="13" r="4" />
          </svg>
          <input
            type="file"
            accept="image/*"
            hidden
            disabled={sending || isUploading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) startUpload([file]);
            }}
          />
        </label>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={dict.coach.placeholder}
          style={{ flex: 1 }}
          disabled={sending}
        />
        <button type="submit" disabled={sending || (!input.trim() && !pendingImage)}>
          {sending ? dict.coach.sending : dict.coach.send}
        </button>
      </form>
    </div>
  );
}
