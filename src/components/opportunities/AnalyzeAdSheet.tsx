"use client";

// نافذة «حلّل إعلانًا خارجيًا»: يلصق الطالب نص إعلان، فيرى تطابقه والناقص ويضيفه لخطته.

import { useState } from "react";
import { Loader2, Plus, Search } from "lucide-react";
import { Sheet } from "@/components/Sheet";
import { AD_MAX_CHARS, AD_MIN_CHARS, type ExternalAdDetail } from "@/lib/opportunities";
import { addSkillsToPlan, opportunitiesApi, skillInPlan } from "@/lib/opportunities-client";
import { useAppState } from "@/lib/store";
import { MatchMeter } from "./MatchMeter";
import { RequirementList } from "./RequirementList";

const ONLY_URL = /^https?:\/\/\S+$/i;

export function AnalyzeAdSheet({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: (msg: string) => void }) {
  const { profile, plan } = useAppState();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ExternalAdDetail | null>(null);

  if (!profile) return null;

  const analyze = async () => {
    const t = text.trim();
    setError("");
    if (ONLY_URL.test(t)) return setError("لا نستطيع فتح الروابط. افتح الإعلان وانسخ نصه (المسمى والمتطلبات) والصقه هنا.");
    if (t.length < AD_MIN_CHARS) return setError("الصق نص الإعلان كاملًا: المسمى والمتطلبات على الأقل.");
    if (t.length > AD_MAX_CHARS) return setError(`النص أطول من ${AD_MAX_CHARS} حرف. احذف الأجزاء غير المتعلقة بالمتطلبات.`);
    setBusy(true);
    try {
      setResult(await opportunitiesApi.analyzeAd(profile, t));
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر التحليل");
    } finally {
      setBusy(false);
    }
  };

  const toLearn = result?.missingSkills.filter((r) => !skillInPlan(r.skillId, plan)) ?? [];
  const add = () => {
    if (!result) return;
    const n = addSkillsToPlan(
      toLearn.map((r) => ({ skillId: r.skillId, target: r.required })),
      `مطلوبة في إعلان «${result.title}»${result.org ? ` لدى ${result.org}` : ""} الذي حلّلته.`,
    );
    if (n > 0) onAdded(`✓ أضفنا ${n} ${n === 1 ? "مهمة" : "مهام"} لخطتك`);
    else setError(plan ? "المهارات الناقصة موجودة في خطتك بالفعل." : "ابنِ خطتك أولًا من صفحة «خطتي».");
  };

  const close = () => {
    setError("");
    onClose();
  };

  return (
    <Sheet open={open} onClose={close} title="حلّل إعلانًا خارجيًا" subtitle="اعرف تطابقك قبل أن تتقدّم">
      <div className="stack">
        {!result ? (
          <>
            <div className="field">
              <label htmlFor="ad-text">نص الإعلان</label>
              <textarea
                id="ad-text"
                className="input"
                style={{ minHeight: 180 }}
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={AD_MAX_CHARS + 500}
                placeholder={"مثال:\nمطوّر Backend مبتدئ\nالمتطلبات: Python، SQL، Git\nيفضّل: Docker"}
              />
              <span className="muted tiny">{text.trim().length} / {AD_MAX_CHARS} حرف · الصق النص، لا الرابط</span>
            </div>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="btn block" onClick={analyze} disabled={busy || !text.trim()}>
              {busy ? <Loader2 size={18} className="spin" /> : <Search size={18} />} حلّل الإعلان
            </button>
          </>
        ) : (
          <>
            <div className="card row between" style={{ alignItems: "center" }}>
              <div className="grow">
                <h3>{result.title}</h3>
                {result.org && <span className="muted small">{result.org}</span>}
                <p className="small" style={{ marginTop: 6 }}>{result.summary}</p>
              </div>
              {result.requirements.length > 0 && <MatchMeter match={result.match} size="lg" />}
            </div>
            <RequirementList rows={result.requirements} inPlan={(id) => skillInPlan(id, plan)} />
            {toLearn.length > 0 && (
              <button className="btn block" onClick={add}>
                <Plus size={18} /> أضف الناقص لخطتي ({toLearn.length})
              </button>
            )}
            {error && <p className="error" role="alert">{error}</p>}
            <button
              className="btn soft block"
              onClick={() => {
                setResult(null);
                setText("");
                setError("");
              }}
            >
              حلّل إعلانًا آخر
            </button>
          </>
        )}
      </div>
    </Sheet>
  );
}
