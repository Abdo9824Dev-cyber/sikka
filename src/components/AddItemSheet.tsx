"use client";

// نافذة إضافة مشروع أو شهادة يدويًا (بدون الخطة).

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Sheet } from "./Sheet";
import { CATEGORIES, SKILLS, SKILL_BY_ID } from "@/lib/data/skills";
import type { ManualItem } from "@/lib/actions";

const URL_RE = /^https?:\/\/\S+$/i;

export function AddItemSheet({
  kind,
  open,
  onClose,
  onSave,
}: {
  kind: "project" | "certificate";
  open: boolean;
  onClose: () => void;
  onSave: (item: ManualItem) => void;
}) {
  const isProject = kind === "project";
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  const [url, setUrl] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [pick, setPick] = useState("");
  const [error, setError] = useState("");

  const reset = () => {
    setTitle("");
    setDetail("");
    setUrl("");
    setSkills([]);
    setPick("");
    setError("");
  };

  const save = () => {
    if (title.trim().length < 3) return setError(isProject ? "اكتب اسم المشروع." : "اكتب اسم الشهادة.");
    if (url.trim() && !URL_RE.test(url.trim())) return setError("الرابط يجب أن يبدأ بـ https://");
    if (skills.length === 0) return setError("اختر مهارة واحدة على الأقل، حتى نعرف أثرها على مؤشرك.");
    onSave({
      title,
      url,
      skills,
      ...(isProject ? { description: detail } : { issuer: detail }),
    });
    reset();
  };

  return (
    <Sheet
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title={isProject ? "أضف مشروعًا" : "أضف شهادة"}
      subtitle="يُحسب في مؤشرك فورًا"
    >
      <div className="stack">
        <div className="field">
          <label htmlFor="item-title">{isProject ? "اسم المشروع" : "اسم الشهادة"}</label>
          <input
            id="item-title"
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={isProject ? "نظام حجز مواعيد" : "Google Data Analytics"}
          />
        </div>
        <div className="field">
          <label htmlFor="item-detail">{isProject ? "وصف قصير (اختياري)" : "الجهة المانحة (اختياري)"}</label>
          {isProject ? (
            <textarea id="item-detail" className="input" style={{ minHeight: 70 }} value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="ماذا بنيت، وما النتيجة؟" />
          ) : (
            <input id="item-detail" className="input" value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="Coursera، Microsoft، AWS…" />
          )}
        </div>
        <div className="field">
          <label htmlFor="item-url">{isProject ? "رابط المشروع (اختياري)" : "رابط التحقق (اختياري)"}</label>
          <input id="item-url" className="input ltr" style={{ textAlign: "right" }} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://github.com/…" />
        </div>
        <div className="field">
          <label htmlFor="item-skill">المهارات التي يثبتها</label>
          <div className="row">
            <select id="item-skill" className="input grow" value={pick} onChange={(e) => setPick(e.target.value)}>
              <option value="">اختر مهارة…</option>
              {Object.values(CATEGORIES).map((cat) => (
                <optgroup key={cat} label={cat}>
                  {SKILLS.filter((s) => s.category === cat && !skills.includes(s.id)).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <button
              type="button"
              className="icon-btn"
              disabled={!pick}
              aria-label="أضف المهارة"
              onClick={() => {
                setSkills([...skills, pick]);
                setPick("");
                setError("");
              }}
            >
              <Plus size={18} />
            </button>
          </div>
          <div className="row wrap" style={{ gap: 6 }}>
            {skills.map((id) => (
              <span key={id} className="chip outline">
                {SKILL_BY_ID[id]?.name}
                <button type="button" onClick={() => setSkills(skills.filter((x) => x !== id))} style={{ border: 0, background: "none", display: "inline-flex" }} aria-label={`إزالة ${SKILL_BY_ID[id]?.name}`}>
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        </div>
        {error && <p className="error">{error}</p>}
        <button className="btn block" onClick={save}>
          حفظ
        </button>
      </div>
    </Sheet>
  );
}
