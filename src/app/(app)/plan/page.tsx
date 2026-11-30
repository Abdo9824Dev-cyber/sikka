"use client";

import { useState } from "react";
import { Award, BookOpen, Check, Code2, ExternalLink, GraduationCap, HelpCircle, Loader2, Minus, Plus, Upload } from "lucide-react";
import { Sheet } from "@/components/Sheet";
import { completeTask, setWeeklyHours } from "@/lib/actions";
import { TRACK_BY_ID } from "@/lib/data/tracks";
import { estimateWeeks } from "@/lib/plan";
import { api, useAppState } from "@/lib/store";
import type { PlanTask, TaskType } from "@/lib/types";

const TYPE_META: Record<TaskType, { label: string; icon: typeof BookOpen }> = {
  course: { label: "دورة", icon: GraduationCap },
  resource: { label: "مصدر", icon: BookOpen },
  project: { label: "مشروع", icon: Code2 },
  certificate: { label: "شهادة", icon: Award },
};

export default function PlanPage() {
  const { profile, plan } = useAppState();
  const [openTask, setOpenTask] = useState<{ task: PlanTask; stationIndex: number } | null>(null);
  const [toast, setToast] = useState("");

  if (!profile || !plan) return null;
  const track = TRACK_BY_ID[plan.trackId];
  const activeIndex = plan.stations.findIndex((s) => s.tasks.some((t) => t.status === "todo"));

  const onDone = (msg: string) => {
    setOpenTask(null);
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  };

  return (
    <main className="screen">
      {toast && <div className="toast" role="status">{toast}</div>}
      <header style={{ marginBottom: 16 }}>
        <h1>خطتي</h1>
        <p className="muted small">خارطة تعلّم لمسار {track.name} · تتحدّث مع إنجازك</p>
      </header>

      <div className="stack">
        <div className="card tight row between">
          <div>
            <strong className="small">ساعاتك المتاحة أسبوعيًا</strong>
            <div className="muted tiny">نعيد توزيع المهام حسبها · قرابة {estimateWeeks(plan)} أسبوع متبقٍ</div>
          </div>
          <div className="row" style={{ gap: 6 }}>
            <button className="icon-btn" style={{ background: "var(--bg)", width: 34, height: 34 }} onClick={() => setWeeklyHours(plan.weeklyHours + 1)} aria-label="زيادة">
              <Plus size={16} />
            </button>
            <strong style={{ minWidth: 22, textAlign: "center", fontSize: 18 }}>{plan.weeklyHours}</strong>
            <button className="icon-btn" style={{ background: "var(--bg)", width: 34, height: 34 }} onClick={() => setWeeklyHours(plan.weeklyHours - 1)} aria-label="إنقاص">
              <Minus size={16} />
            </button>
          </div>
        </div>

        <div className="row wrap muted tiny" style={{ gap: 12 }}>
          {Object.values(TYPE_META).map(({ label, icon: Icon }) => (
            <span key={label} className="row" style={{ gap: 4 }}>
              <Icon size={14} /> {label}
            </span>
          ))}
        </div>

        <div className="timeline">
          {plan.stations.map((st, si) => {
            const done = st.tasks.filter((t) => t.status === "done").length;
            const isActive = si === activeIndex;
            const isDone = done === st.tasks.length;
            return (
              <div key={st.id} className="row" style={{ alignItems: "flex-start", gap: 10 }}>
                <div className="card grow" style={isActive ? { outline: "2px solid var(--accent)", outlineOffset: -2 } : undefined}>
                  <div className="row between">
                    <h3>المحطة {si + 1}: {st.title}</h3>
                    <span className="chip tiny">{isDone ? "مكتملة" : isActive ? `جارٍ · ${done} من ${st.tasks.length}` : "قادمة"}</span>
                  </div>
                  {st.tasks.map((t) => {
                    const Icon = TYPE_META[t.type].icon;
                    return (
                      <button
                        key={t.id}
                        className="list-row"
                        style={{ width: "100%", border: 0, background: "none", textAlign: "start", borderBottom: "1px solid var(--line)" }}
                        onClick={() => setOpenTask({ task: t, stationIndex: si })}
                      >
                        <span className={`task-check ${t.status === "done" ? "done" : ""}`}>{t.status === "done" && <Check size={14} />}</span>
                        <span className="grow">
                          <span className={t.status === "done" ? "done-title" : ""} style={{ fontWeight: 700, display: "block" }}>{t.title}</span>
                          <span className="muted tiny">{t.hours} ساعات</span>
                        </span>
                        <span className="chip accent tiny"><span className="ltr">+{t.impact}</span></span>
                        <span className="icon-btn" style={{ width: 32, height: 32, background: "var(--bg)" }}><Icon size={15} /></span>
                      </button>
                    );
                  })}
                </div>
                <span className={`station-num ${isActive || isDone ? "active" : ""}`}>{si + 1}</span>
              </div>
            );
          })}
        </div>
      </div>

      {openTask && (
        <TaskSheet
          task={openTask.task}
          stationIndex={openTask.stationIndex}
          onClose={() => setOpenTask(null)}
          onDone={onDone}
        />
      )}
    </main>
  );
}

function TaskSheet({ task, stationIndex, onClose, onDone }: { task: PlanTask; stationIndex: number; onClose: () => void; onDone: (msg: string) => void }) {
  const [evidence, setEvidence] = useState(task.evidence ?? "");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const done = task.status === "done";
  const Icon = TYPE_META[task.type].icon;

  const submit = async () => {
    setBusy(true);
    setNote("");
    try {
      const v = await api.verify(task, evidence);
      if (v.verified) {
        completeTask(task.id, evidence, v.note);
        onDone(`✓ ${v.note} +${task.impact} على مؤشرك`);
      } else {
        setNote(v.note);
      }
    } catch (e) {
      setNote(e instanceof Error ? e.message : "تعذّر التحقق");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={task.title}
      subtitle={
        <span className="chip accent tiny" style={{ marginTop: 4 }}>
          <Icon size={12} /> {TYPE_META[task.type].label} · المحطة {stationIndex + 1}
        </span>
      }
    >
      <div className="stack">
        <div className="grid-2">
          <div className="card tight">
            <div className="muted tiny">المدة</div>
            <strong>قرابة {task.hours} ساعات</strong>
          </div>
          <div className="card tight" style={{ background: "var(--accent-soft)" }}>
            <div className="muted tiny">الأثر على مؤشرك</div>
            <strong>+{task.impact}</strong>
          </div>
        </div>
        <p>{task.description}</p>
        {task.url && (
          <a href={task.url} target="_blank" rel="noopener noreferrer" className="card tight row between" style={{ textDecoration: "none" }}>
            <span className="small">افتح المصدر</span>
            <ExternalLink size={16} />
          </a>
        )}
        <div className="card tight">
          <strong className="row small" style={{ gap: 6 }}>
            <HelpCircle size={16} /> لماذا هذه المهمة؟
          </strong>
          <p className="small muted" style={{ marginTop: 4 }}>{task.why}</p>
        </div>

        {done ? (
          <div className="card tight" style={{ background: "var(--accent-soft)" }}>
            <strong className="small">✓ أنجزتها</strong>
            {task.verifiedNote && <p className="small">{task.verifiedNote}</p>}
            {task.evidence && <p className="tiny muted ltr" style={{ textAlign: "right", wordBreak: "break-all" }}>{task.evidence}</p>}
          </div>
        ) : (
          <>
            <div className="field">
              <label htmlFor="evidence" className="row" style={{ gap: 6 }}>
                <Upload size={14} /> ارفع دليل الإنجاز
              </label>
              <textarea
                id="evidence"
                className="input"
                style={{ minHeight: 80 }}
                value={evidence}
                onChange={(e) => setEvidence(e.target.value)}
                placeholder={task.type === "project" ? "رابط GitHub للمشروع" : task.type === "certificate" ? "رابط التحقق من الشهادة" : "رابط أو سطران عمّا تعلّمته"}
              />
            </div>
            {note && <p className="error">{note}</p>}
            <button className="btn block" onClick={submit} disabled={busy || !evidence.trim()}>
              {busy ? <Loader2 size={18} className="spin" /> : <Check size={18} />} أنجزت
            </button>
            <p className="muted tiny" style={{ textAlign: "center" }}>يتحقق وكيل التعلّم من الدليل، ثم يتحدّث مؤشرك</p>
          </>
        )}
      </div>
    </Sheet>
  );
}
