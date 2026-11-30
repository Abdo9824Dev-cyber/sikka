"use client";

// المساعد الذكي العائم: متاح في كل صفحات التطبيق.

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Loader2, MessageCircle, Send, Sparkles, X } from "lucide-react";
import { applyProposal } from "@/lib/actions";
import { api, setState, useAppState } from "@/lib/store";
import type { AssistantReply, ChatMessage } from "@/lib/types";

const AGENT_LABEL: Record<NonNullable<ChatMessage["agent"]>, string> = {
  profile: "وكيل الملف المهني",
  readiness: "وكيل الجاهزية",
  learning: "وكيل التعلّم والمتابعة",
  opportunities: "وكيل الفرص",
  master: "المساعد الذكي",
};

const PAGE_LABEL: Record<string, string> = {
  "/journey": "رحلتي",
  "/plan": "خطتي",
  "/opportunities": "الفرص",
  "/profile": "ملفي",
};

const SUGGESTIONS = ["ما الذي ينقصني؟", "ما خطوتي التالية؟", "خفّف خطتي، عندي اختبارات"];

export function AssistantButton({ onOpen }: { onOpen: () => void }) {
  return (
    <button className="nav-item assistant" onClick={onOpen} aria-label="المساعد الذكي">
      <MessageCircle size={20} />
    </button>
  );
}

export function AssistantPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const { profile, plan, chat } = useAppState();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat.length, open, busy]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !profile) return null;

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || busy) return;
    setInput("");
    setError("");
    const history = chat;
    setState({ chat: [...history, { role: "user", text: message }] });
    setBusy(true);
    try {
      const reply: AssistantReply = await api.assistant({ message, history, page: PAGE_LABEL[pathname] ?? pathname, profile, plan });
      setState((s) => ({
        chat: [
          ...s.chat,
          { role: "assistant", text: reply.text, agent: reply.agent, proposal: reply.proposal, proposalState: reply.proposal ? "pending" : undefined },
        ],
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر الرد");
    } finally {
      setBusy(false);
    }
  };

  const decide = async (index: number, accept: boolean) => {
    const msg = chat[index];
    if (!msg?.proposal) return;
    setState((s) => ({ chat: s.chat.map((m, i) => (i === index ? { ...m, proposalState: accept ? "accepted" : "declined" } : m)) }));
    if (accept) {
      try {
        await applyProposal(msg.proposal);
      } catch (e) {
        setError(e instanceof Error ? e.message : "تعذّر تطبيق التعديل");
      }
    }
  };

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="المساعد الذكي" onClick={(e) => e.stopPropagation()} style={{ display: "flex", flexDirection: "column", height: "88dvh" }}>
        <div className="sheet-handle" />
        <div className="row between" style={{ marginBottom: 12 }}>
          <div className="row">
            <span className="icon-btn" style={{ background: "var(--mustard)", color: "var(--black)" }}>
              <MessageCircle size={18} />
            </span>
            <div>
              <h3>المساعد الذكي</h3>
              <span className="muted tiny">يرى صفحتك الحالية: {PAGE_LABEL[pathname] ?? "—"}</span>
            </div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="إغلاق">
            <X size={18} />
          </button>
        </div>

        <div className="chat grow" style={{ overflowY: "auto", paddingBottom: 8 }}>
          {chat.length === 0 && (
            <div className="bubble assistant">
              أهلًا {profile.name.split(" ")[0]}! أنا مساعدك في سِكّة. اسألني عن جاهزيتك أو خطتك، وأي تعديل أقترحه لن يُطبَّق إلا بموافقتك.
            </div>
          )}
          {chat.map((m, i) => (
            <div key={i} style={{ display: "contents" }}>
              {m.role === "assistant" && m.agent && m.agent !== "master" && (
                <span className="tiny muted row" style={{ alignSelf: "flex-end", gap: 4 }}>
                  <Sparkles size={12} /> استشرتُ {AGENT_LABEL[m.agent]}
                </span>
              )}
              <div className={`bubble ${m.role}`}>{m.text}</div>
              {m.proposal && (
                <div className="proposal">
                  <strong className="small">التعديل المقترح</strong>
                  <ul className="small">
                    {m.proposal.summary.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                  {m.proposalState === "pending" ? (
                    <div className="row">
                      <button className="btn sm" onClick={() => decide(i, true)}>أكّد التعديل</button>
                      <button className="btn soft sm" onClick={() => decide(i, false)}>أبقها كما هي</button>
                    </div>
                  ) : (
                    <span className="small accent-text">{m.proposalState === "accepted" ? "✓ طُبّق التعديل" : "أُبقيت كما هي"}</span>
                  )}
                </div>
              )}
            </div>
          ))}
          {busy && (
            <div className="bubble assistant row">
              <Loader2 size={16} className="spin" /> يفكّر…
            </div>
          )}
          {error && <p className="error">{error}</p>}
          <div ref={endRef} />
        </div>

        <div className="row wrap" style={{ gap: 6, margin: "8px 0" }}>
          {SUGGESTIONS.map((s) => (
            <button key={s} className="chip" style={{ border: "1px solid var(--line)" }} onClick={() => send(s)} disabled={busy}>
              {s}
            </button>
          ))}
        </div>
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <input className="input grow" value={input} onChange={(e) => setInput(e.target.value)} placeholder="اسأل عن مسارك أو خطتك…" aria-label="رسالتك" />
          <button className="icon-btn dark" type="submit" disabled={busy || !input.trim()} aria-label="إرسال">
            <Send size={18} style={{ transform: "scaleX(-1)" }} />
          </button>
        </form>
      </div>
    </div>
  );
}
