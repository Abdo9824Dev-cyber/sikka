"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, FileText, FolderGit2, Loader2, Pencil, Plus, X } from "lucide-react";
import { Sheet } from "@/components/Sheet";
import { CATEGORIES, LEVEL_LABEL, SKILLS, SKILL_BY_ID } from "@/lib/data/skills";
import { TRACKS } from "@/lib/data/tracks";
import { rankTracks } from "@/lib/readiness";
import { api, setState, useAppState } from "@/lib/store";
import type { Level, ProfileExtraction, SkillEntry, TrackMatch } from "@/lib/types";

const SOURCE_LABEL: Record<string, string> = { cv: "السيرة", github: "GitHub", manual: "يدوي", project: "مشروع", certificate: "شهادة", task: "مهمة" };
const ANALYSIS_STEPS = ["قراءة السيرة الذاتية", "قراءة مستودعات GitHub", "استخراج المهارات", "تقدير مستوى كل مهارة"];

export default function Onboarding() {
  const router = useRouter();
  const { profile, hydrated } = useAppState();
  const [step, setStep] = useState<1 | 2>(1);

  // المصادر
  const [cv, setCv] = useState<File | null>(null);
  const [github, setGithub] = useState("");
  const [githubOpen, setGithubOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualSkills, setManualSkills] = useState<{ name: string; level: Level }[]>([]);
  const [manualNotes, setManualNotes] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  // التحليل
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [extraction, setExtraction] = useState<ProfileExtraction | null>(null);

  // المراجعة
  const [skills, setSkills] = useState<SkillEntry[]>([]);
  const [trackId, setTrackId] = useState<string>("");
  const [showAllTracks, setShowAllTracks] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [finishing, setFinishing] = useState(false);

  useEffect(() => {
    if (hydrated && !profile) router.replace("/signup");
  }, [hydrated, profile, router]);

  const hasManual = manualSkills.length > 0 || manualNotes.trim().length > 0;
  const hasSource = Boolean(cv || github.trim() || hasManual);

  const analyze = async () => {
    setError("");
    setWarnings([]);
    setAnalyzing(true);
    setProgress(8);
    const timer = setInterval(() => setProgress((p) => Math.min(p + 6, 90)), 700);
    try {
      const fd = new FormData();
      if (cv) fd.append("cv", cv);
      if (github.trim()) fd.append("github", github.trim());
      if (hasManual) fd.append("manual", JSON.stringify({ skills: manualSkills, notes: manualNotes }));
      const res = await fetch("/api/agents/profile", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "تعذّر التحليل");
      const ex = data.extraction as ProfileExtraction;
      setProgress(100);
      setExtraction(ex);
      setWarnings(data.warnings ?? []);
      setSkills(ex.skills);
      const ranked = data.tracks as TrackMatch[];
      setTrackId(ranked[0]?.trackId ?? TRACKS[0].id);
      if (profile && data.github) setState({ profile: { ...profile, github: data.github } });
      setTimeout(() => setStep(2), 500);
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر التحليل");
      setProgress(0);
    } finally {
      clearInterval(timer);
      setAnalyzing(false);
    }
  };

  // ترتيب المسارات يتحدّث مع كل تعديل في المهارات
  const ranked = useMemo(
    () =>
      extraction
        ? rankTracks({ skills, projects: extraction.projects, certificates: extraction.certificates, experiences: extraction.experiences })
        : [],
    [skills, extraction],
  );

  const grouped = useMemo(() => {
    const g = new Map<string, SkillEntry[]>();
    for (const s of skills) g.set(s.category, [...(g.get(s.category) ?? []), s]);
    return [...g.entries()];
  }, [skills]);

  const cycleLevel = (id: string) =>
    setSkills((list) => list.map((s) => (s.id === id ? { ...s, level: ((s.level % 3) + 1) as Level } : s)));
  const removeSkill = (id: string) => setSkills((list) => list.filter((s) => s.id !== id));
  const addSkill = (id: string, level: Level) => {
    const def = SKILL_BY_ID[id];
    setSkills((list) =>
      list.some((s) => s.id === id)
        ? list.map((s) => (s.id === id ? { ...s, level } : s))
        : [...list, { id, name: def.name, category: def.category, level, sources: ["manual"] }],
    );
  };

  const finish = async () => {
    if (!profile || !extraction || !trackId) return;
    setFinishing(true);
    setError("");
    const updated = {
      ...profile,
      cvFileName: cv?.name ?? profile.cvFileName,
      skills,
      projects: extraction.projects,
      certificates: extraction.certificates,
      experiences: extraction.experiences,
      trackId,
    };
    try {
      const [readiness, plan] = await Promise.all([api.readiness(updated, trackId), api.plan(updated, trackId, updated.weeklyHours)]);
      setState({ profile: updated, readiness, plan, previousScore: undefined });
      router.push("/journey");
    } catch (e) {
      setError(e instanceof Error ? e.message : "حدث خطأ");
      setFinishing(false);
    }
  };

  const visibleTracks = showAllTracks ? ranked : ranked.slice(0, 3);
  const doneSteps = Math.floor((progress / 100) * ANALYSIS_STEPS.length);

  return (
    <main className="screen">
      <header className="topbar">
        <span className="muted small">الخطوة {step} من 2</span>
        <button
          className="icon-btn dark"
          aria-label="رجوع"
          onClick={() => (step === 2 ? setStep(1) : router.push("/"))}
        >
          <ArrowRight size={18} />
        </button>
      </header>
      <div className="steps" style={{ marginBottom: 20 }}>
        <span className="on" />
        <span className={step === 2 ? "on" : ""} />
      </div>

      {step === 1 && (
        <section className="stack">
          <div>
            <h1>أضف بياناتك</h1>
            <p className="muted">مصدر واحد على الأقل يكفي للبدء</p>
          </div>

          <SourceCard
            icon={<FileText size={20} />}
            title="السيرة الذاتية"
            subtitle={cv ? `${cv.name} · ${(cv.size / 1024).toFixed(0)} KB` : "ملف PDF"}
            done={Boolean(cv)}
            onClick={() => fileRef.current?.click()}
          />
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf,.pdf"
            hidden
            onChange={(e) => setCv(e.target.files?.[0] ?? null)}
          />
          <SourceCard
            icon={<FolderGit2 size={20} />}
            title="ربط GitHub"
            subtitle={github.trim() ? <span className="ltr">@{github.trim().replace(/^@/, "")}</span> : "نقرأ مستودعاتك العامة فقط"}
            done={Boolean(github.trim())}
            onClick={() => setGithubOpen(true)}
          />
          <SourceCard
            icon={<Pencil size={20} />}
            title="إدخال يدوي"
            subtitle={hasManual ? `${manualSkills.length} مهارة` : "أسئلة قصيرة إن لم تكن لديك سيرة"}
            done={hasManual}
            onClick={() => setManualOpen(true)}
            action="إضافة"
          />

          {(analyzing || progress > 0) && (
            <div className="card">
              <div className="row between">
                <span className="row small" style={{ fontWeight: 700 }}>
                  <span className="dot" style={{ background: "var(--accent)" }} /> وكيل الملف المهني يحلّل الآن
                </span>
                <span className="small accent-text">{progress}%</span>
              </div>
              <div className="progress" style={{ margin: "10px 0" }}>
                <span style={{ width: `${progress}%` }} />
              </div>
              {ANALYSIS_STEPS.map((s, i) => (
                <div key={s} className="row small" style={{ padding: "3px 0", color: i <= doneSteps ? "var(--text)" : "var(--muted)" }}>
                  {i < doneSteps ? <Check size={16} /> : i === doneSteps && analyzing ? <Loader2 size={16} className="spin" /> : <span style={{ width: 16 }} />}
                  {s}
                </div>
              ))}
            </div>
          )}

          {error && <p className="error">{error}</p>}

          <button className="btn block" disabled={!hasSource || analyzing} onClick={analyze}>
            {analyzing ? "جارٍ التحليل…" : "حلّل"}
          </button>
          <p className="muted tiny" style={{ textAlign: "center" }}>
            لن نعدّل شيئًا في ملفك قبل موافقتك
          </p>
        </section>
      )}

      {step === 2 && extraction && (
        <section className="stack">
          <div>
            <h1>راجع مهاراتك</h1>
            <p className="muted">
              وجدنا {skills.length} مهارة. اضغط على المستوى لتعديله، أو احذف وأضف.
            </p>
            {extraction.engine === "local" && (
              <p className="engine-tag">حُلّلت بالمنطق المحلي (أضف مفتاح Claude لتحليل أدق)</p>
            )}
            {warnings.map((w) => (
              <p key={w} className="error small">{w}</p>
            ))}
          </div>

          <div className="card stack">
            {grouped.length === 0 && <p className="muted">لم نجد مهارات. أضفها يدويًا.</p>}
            {grouped.map(([cat, list]) => (
              <div key={cat}>
                <div className="muted tiny" style={{ marginBottom: 6 }}>{cat}</div>
                <div className="row wrap" style={{ gap: 8 }}>
                  {list.map((s) => (
                    <span key={s.id} className="chip" style={{ paddingInlineEnd: 6 }}>
                      <strong className="ltr">{s.name}</strong>
                      <button
                        type="button"
                        onClick={() => cycleLevel(s.id)}
                        className="chip accent tiny"
                        style={{ border: 0, padding: "1px 8px" }}
                        aria-label={`مستوى ${s.name}: ${LEVEL_LABEL[s.level]}. اضغط للتغيير`}
                      >
                        {LEVEL_LABEL[s.level]} · {s.sources.map((x) => SOURCE_LABEL[x]).join("، ")}
                      </button>
                      <button type="button" onClick={() => removeSkill(s.id)} aria-label={`حذف ${s.name}`} style={{ border: 0, background: "none", padding: 2, display: "inline-flex" }}>
                        <X size={14} />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            ))}
            <button className="btn soft sm" style={{ alignSelf: "flex-start" }} onClick={() => setAddOpen(true)}>
              <Plus size={14} /> أضف مهارة
            </button>
          </div>

          <div className="row between" style={{ marginTop: 6 }}>
            <h3>أقرب 3 مسارات لك</h3>
            <button className="btn ghost sm" onClick={() => setShowAllTracks((v) => !v)}>
              {showAllTracks ? "أقرب 3" : `كل المسارات (${ranked.length})`}
            </button>
          </div>
          {visibleTracks.map((t) => (
            <button
              key={t.trackId}
              className={`card tight row between ${trackId === t.trackId ? "selected" : ""}`}
              style={{ border: 0, textAlign: "start" }}
              onClick={() => setTrackId(t.trackId)}
              aria-pressed={trackId === t.trackId}
            >
              <span className="row">
                <span className="task-check" style={trackId === t.trackId ? { borderColor: "var(--accent)" } : undefined}>
                  {trackId === t.trackId && <span className="dot" style={{ background: "var(--accent)", width: 12, height: 12 }} />}
                </span>
                <span>
                  <strong>{t.name}</strong>
                  <span className="muted tiny" style={{ display: "block" }}>{TRACKS.find((x) => x.id === t.trackId)?.summary}</span>
                </span>
              </span>
              <span className="small accent-text" style={{ fontWeight: 800 }}>
                {t.match}% <span className="muted tiny">تطابق</span>
              </span>
            </button>
          ))}

          {error && <p className="error">{error}</p>}
          <button className="btn block" disabled={!trackId || finishing} onClick={finish}>
            {finishing ? (
              <>
                <Loader2 size={18} className="spin" /> نحسب مؤشرك ونبني خطتك…
              </>
            ) : (
              <>
                اعرف جاهزيتك <ArrowLeft size={18} />
              </>
            )}
          </button>
        </section>
      )}

      <Sheet open={githubOpen} onClose={() => setGithubOpen(false)} title="ربط GitHub" subtitle="نقرأ المستودعات العامة ولغاتها وموضوعاتها">
        <div className="stack">
          <div className="field">
            <label htmlFor="gh">اسم المستخدم أو رابط الحساب</label>
            <input id="gh" className="input ltr" style={{ textAlign: "right" }} value={github} onChange={(e) => setGithub(e.target.value)} placeholder="sara-dev" autoFocus />
          </div>
          <button className="btn block" onClick={() => setGithubOpen(false)}>تم</button>
        </div>
      </Sheet>

      <ManualSheet
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        skills={manualSkills}
        setSkills={setManualSkills}
        notes={manualNotes}
        setNotes={setManualNotes}
      />

      <AddSkillSheet open={addOpen} onClose={() => setAddOpen(false)} onAdd={addSkill} existing={skills.map((s) => s.id)} />
    </main>
  );
}

function SourceCard({ icon, title, subtitle, done, onClick, action }: { icon: React.ReactNode; title: string; subtitle: React.ReactNode; done: boolean; onClick: () => void; action?: string }) {
  return (
    <button className={`card tight row ${done ? "selected" : ""}`} style={{ border: 0, textAlign: "start", width: "100%" }} onClick={onClick}>
      <span className="icon-btn" style={{ background: done ? "var(--accent-soft)" : "var(--bg)" }}>{icon}</span>
      <span className="grow">
        <strong>{title}</strong>
        <span className="muted tiny" style={{ display: "block" }}>{subtitle}</span>
      </span>
      {done ? (
        <span className="task-check done"><Check size={14} /></span>
      ) : (
        <span className="small accent-text">{action ?? "إضافة"}</span>
      )}
    </button>
  );
}

function LevelPicker({ value, onChange }: { value: Level; onChange: (l: Level) => void }) {
  return (
    <div className="segmented" style={{ minWidth: 200 }}>
      {([1, 2, 3] as Level[]).map((l) => (
        <button key={l} type="button" aria-pressed={value === l} onClick={() => onChange(l)}>
          {LEVEL_LABEL[l]}
        </button>
      ))}
    </div>
  );
}

function SkillSelect({ value, onChange, exclude = [] }: { value: string; onChange: (id: string) => void; exclude?: string[] }) {
  return (
    <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">اختر مهارة…</option>
      {Object.values(CATEGORIES).map((cat) => (
        <optgroup key={cat} label={cat}>
          {SKILLS.filter((s) => s.category === cat && !exclude.includes(s.id)).map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

function ManualSheet({
  open,
  onClose,
  skills,
  setSkills,
  notes,
  setNotes,
}: {
  open: boolean;
  onClose: () => void;
  skills: { name: string; level: Level }[];
  setSkills: (s: { name: string; level: Level }[]) => void;
  notes: string;
  setNotes: (n: string) => void;
}) {
  const [pick, setPick] = useState("");
  const [level, setLevel] = useState<Level>(2);
  return (
    <Sheet open={open} onClose={onClose} title="إدخال يدوي" subtitle="أخبرنا بمهاراتك ومشاريعك باختصار">
      <div className="stack">
        <div className="field">
          <label>ما المهارات التي تعرفها؟</label>
          <SkillSelect value={pick} onChange={setPick} exclude={skills.map((s) => SKILLS.find((x) => x.name === s.name)?.id ?? "")} />
          <LevelPicker value={level} onChange={setLevel} />
          <button
            type="button"
            className="btn soft sm"
            style={{ alignSelf: "flex-start" }}
            disabled={!pick}
            onClick={() => {
              setSkills([...skills, { name: SKILL_BY_ID[pick].name, level }]);
              setPick("");
            }}
          >
            <Plus size={14} /> أضف
          </button>
          <div className="row wrap" style={{ gap: 6 }}>
            {skills.map((s) => (
              <span key={s.name} className="chip">
                {s.name} · {LEVEL_LABEL[s.level]}
                <button type="button" onClick={() => setSkills(skills.filter((x) => x.name !== s.name))} style={{ border: 0, background: "none", display: "inline-flex" }} aria-label={`حذف ${s.name}`}>
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        </div>
        <div className="field">
          <label htmlFor="notes">مشاريعك أو خبراتك (سطر لكل مشروع)</label>
          <textarea id="notes" className="input" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="مشروع: نظام حجز مواعيد بـ Python و SQL" />
        </div>
        <button className="btn block" onClick={onClose}>تم</button>
      </div>
    </Sheet>
  );
}

function AddSkillSheet({ open, onClose, onAdd, existing }: { open: boolean; onClose: () => void; onAdd: (id: string, level: Level) => void; existing: string[] }) {
  const [pick, setPick] = useState("");
  const [level, setLevel] = useState<Level>(2);
  return (
    <Sheet open={open} onClose={onClose} title="أضف مهارة">
      <div className="stack">
        <SkillSelect value={pick} onChange={setPick} exclude={existing} />
        <LevelPicker value={level} onChange={setLevel} />
        <button
          className="btn block"
          disabled={!pick}
          onClick={() => {
            onAdd(pick, level);
            setPick("");
            onClose();
          }}
        >
          أضف
        </button>
      </div>
    </Sheet>
  );
}

