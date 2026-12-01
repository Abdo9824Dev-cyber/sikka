"use client";

// بطاقة «طابق الفرص بسيرتك»: رفع PDF مع التحقق من حجمه في المتصفح قبل الرفع.

import { useRef, useState } from "react";
import { FileText, Loader2, Upload, X } from "lucide-react";
import { LEVEL_LABEL } from "@/lib/data/skills";
import { CV_MAX_LABEL } from "@/lib/opportunities";
import { opportunitiesApi, validateCvFile, type CvMatchResponse } from "@/lib/opportunities-client";
import type { Profile } from "@/lib/types";

export function CvMatchCard({
  profile,
  active,
  onResult,
  onReset,
}: {
  profile: Profile;
  active: CvMatchResponse | null;
  onResult: (r: CvMatchResponse) => void;
  onReset: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const pick = async (file: File | undefined) => {
    if (fileRef.current) fileRef.current.value = ""; // يسمح باختيار الملف نفسه مرة أخرى
    if (!file) return;
    setError("");
    // التحقق في المتصفح قبل أي رفع: الملف الكبير لا يُرسل أبدًا
    const invalid = validateCvFile(file);
    if (invalid) return setError(invalid);
    setBusy(true);
    try {
      onResult(await opportunitiesApi.matchCv(profile, file));
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّرت قراءة السيرة");
    } finally {
      setBusy(false);
    }
  };

  if (active) {
    return (
      <div className="card next stack" style={{ gap: 8 }}>
        <div className="row between">
          <strong className="row small" style={{ gap: 6 }}>
            <FileText size={16} /> النتائج الآن حسب سيرتك
          </strong>
          <button className="icon-btn" style={{ width: 32, height: 32, background: "transparent" }} onClick={onReset} aria-label="العودة لنتائج ملفي">
            <X size={16} />
          </button>
        </div>
        <span className="small ltr" style={{ textAlign: "right", wordBreak: "break-all" }}>{active.fileName}</span>
        {active.warning && <p className="small" role="alert">{active.warning}</p>}
        {active.added.length > 0 ? (
          <div className="stack" style={{ gap: 6 }}>
            <span className="small">وجدنا في سيرتك مهارات ليست في ملفك (أو بمستوى أعلى):</span>
            <div className="row wrap" style={{ gap: 6 }}>
              {active.added.map((s) => (
                <span key={s.id} className="chip tiny">
                  {s.name} · {LEVEL_LABEL[s.level]}
                </span>
              ))}
            </div>
          </div>
        ) : (
          !active.warning && <span className="small">لم نجد في السيرة مهارات جديدة غير الموجودة في ملفك.</span>
        )}
        <span className="tiny">هذه المطابقة مؤقتة ولا تغيّر ملفك. لإضافة المهارات لملفك استخدم «ملفي» أو اسأل المساعد.</span>
        <button className="btn sm" style={{ alignSelf: "flex-start" }} onClick={onReset}>
          العودة لنتائج ملفي
        </button>
      </div>
    );
  }

  return (
    <div className="card stack" style={{ gap: 8 }}>
      <div className="row between" style={{ alignItems: "flex-start" }}>
        <div>
          <h3>طابق الفرص بسيرتك</h3>
          <p className="muted small">ارفع سيرة محدّثة (PDF) لترى الفرص حسبها. الحد الأقصى {CV_MAX_LABEL}.</p>
        </div>
        <span className="icon-btn" style={{ background: "var(--bg)", flex: "none" }} aria-hidden="true">
          <FileText size={18} />
        </span>
      </div>
      <input ref={fileRef} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => pick(e.target.files?.[0])} aria-label="ملف السيرة الذاتية" />
      <button className="btn soft block" onClick={() => fileRef.current?.click()} disabled={busy}>
        {busy ? (
          <>
            <Loader2 size={18} className="spin" /> وكيل الملف المهني يقرأ سيرتك…
          </>
        ) : (
          <>
            <Upload size={18} /> اختر ملف PDF
          </>
        )}
      </button>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
