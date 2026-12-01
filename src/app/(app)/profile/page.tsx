"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ExternalLink, Loader2, LogOut, Plus, RefreshCw, Settings, Trash2, X } from "lucide-react";
import { AddItemSheet } from "@/components/AddItemSheet";
import { Sheet } from "@/components/Sheet";
import { ThemeToggle } from "@/components/ThemeToggle";
import { addCertificate, addProject, changeTrack, removeCertificate, removeProject } from "@/lib/actions";
import { LEVEL_LABEL } from "@/lib/data/skills";
import { TRACK_BY_ID } from "@/lib/data/tracks";
import { rankTracks } from "@/lib/readiness";
import { deleteMyData, signOut, useAppState } from "@/lib/store";

const SOURCE_LABEL: Record<string, string> = { cv: "السيرة", github: "GitHub", manual: "يدوي", project: "مشروع", certificate: "شهادة", task: "مهمة" };
const TABS = ["المهارات", "المشاريع", "الشهادات", "السيرة"] as const;

export default function ProfilePage() {
  const router = useRouter();
  const { profile, account } = useAppState();
  const [leaving, setLeaving] = useState(false);
  const [tab, setTab] = useState<(typeof TABS)[number]>("المهارات");
  const [trackOpen, setTrackOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [switching, setSwitching] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState<"project" | "certificate" | null>(null);
  const [toast, setToast] = useState("");

  const flash = (delta: number, what: string) => {
    setToast(delta > 0 ? `✓ ${what} · +${delta} على مؤشرك` : `✓ ${what}`);
    setTimeout(() => setToast(""), 2600);
  };

  if (!profile) return null;
  const track = profile.trackId ? TRACK_BY_ID[profile.trackId] : undefined;
  const skills = [...profile.skills].sort((a, b) => b.level - a.level);

  const pickTrack = async (id: string) => {
    if (id === profile.trackId) return setTrackOpen(false);
    setSwitching(id);
    setError("");
    try {
      await changeTrack(id);
      setTrackOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر تغيير المسار");
    } finally {
      setSwitching(null);
    }
  };

  return (
    <main className="screen">
      {toast && <div className="toast" role="status">{toast}</div>}
      <header className="topbar">
        <h1>ملفي</h1>
        <button className="icon-btn" onClick={() => setSettingsOpen(true)} aria-label="الإعدادات">
          <Settings size={18} />
        </button>
      </header>

      <div className="stack">
        <section className="card">
          <div className="row">
            <span className="icon-btn" style={{ width: 52, height: 52, background: "var(--accent-soft)", fontWeight: 800, fontSize: 20 }}>{profile.name.trim()[0]}</span>
            <div>
              <h2>{profile.name}</h2>
              <span className="muted small">
                {[profile.university, profile.major, profile.gradYear].filter(Boolean).join(" · ")}
              </span>
            </div>
          </div>
          <div className="list-row" style={{ borderBottom: 0, paddingBottom: 0, marginTop: 6, borderTop: "1px solid var(--line)" }}>
            <div className="grow">
              <div className="muted tiny">المسار المستهدف</div>
              <strong>{track?.name ?? "—"}</strong>
            </div>
            <button className="btn soft sm" style={{ background: "var(--bg)" }} onClick={() => setTrackOpen(true)}>
              تغيير
            </button>
          </div>
        </section>

        <div className="segmented" role="tablist">
          {TABS.map((t) => (
            <button key={t} role="tab" aria-pressed={tab === t} aria-selected={tab === t} onClick={() => setTab(t)}>
              {t}
            </button>
          ))}
        </div>

        <section className="card">
          {tab === "المهارات" &&
            (skills.length ? (
              skills.map((s) => (
                <div key={s.id} className="list-row">
                  <strong className="grow ltr" style={{ textAlign: "right" }}>{s.name}</strong>
                  <span className="muted tiny">{s.sources.map((x) => SOURCE_LABEL[x]).join("، ")}</span>
                  <span className={`chip tiny ${s.level === 3 ? "level-3" : ""}`} style={{ background: s.level === 3 ? undefined : "var(--bg)" }}>{LEVEL_LABEL[s.level]}</span>
                </div>
              ))
            ) : (
              <p className="muted small">لا توجد مهارات بعد.</p>
            ))}
          {tab === "المشاريع" && (
            <>
              {profile.projects.length === 0 && <p className="muted small">لا توجد مشاريع بعد. أضفها هنا، أو ستُضاف تلقائيًا عند إنجاز مشاريع خطتك.</p>}
              {profile.projects.map((p) => (
                <div key={p.id} className="list-row" style={{ alignItems: "flex-start" }}>
                  <div className="grow">
                    <strong>{p.title}</strong>
                    {p.description && <p className="muted tiny">{p.description}</p>}
                    <span className="muted tiny">{SOURCE_LABEL[p.source]}</span>
                  </div>
                  {p.url && (
                    <a href={p.url} target="_blank" rel="noopener noreferrer" aria-label={`فتح ${p.title}`}>
                      <ExternalLink size={16} />
                    </a>
                  )}
                  <RemoveButton label={p.title} onConfirm={() => { removeProject(p.id); flash(0, `حُذف «${p.title}»`); }} />
                </div>
              ))}
              <button className="btn soft sm" style={{ marginTop: 10, background: "var(--bg)", border: "1.5px solid var(--line)" }} onClick={() => setAdding("project")}>
                <Plus size={14} /> أضف مشروعًا
              </button>
            </>
          )}
          {tab === "الشهادات" && (
            <>
              {profile.certificates.length + profile.experiences.length === 0 && <p className="muted small">لا توجد شهادات أو خبرات بعد.</p>}
              {profile.certificates.map((c) => (
                <div key={c.id} className="list-row">
                  <div className="grow">
                    <strong>{c.title}</strong>
                    <span className="muted tiny" style={{ display: "block" }}>
                      {[c.issuer, SOURCE_LABEL[c.source]].filter(Boolean).join(" · ")}
                    </span>
                  </div>
                  {c.url && (
                    <a href={c.url} target="_blank" rel="noopener noreferrer" aria-label={`فتح ${c.title}`}>
                      <ExternalLink size={16} />
                    </a>
                  )}
                  <RemoveButton label={c.title} onConfirm={() => { removeCertificate(c.id); flash(0, `حُذفت «${c.title}»`); }} />
                </div>
              ))}
              {profile.experiences.map((e, i) => (
                <div key={i} className="list-row">
                  <strong className="grow">{e.title}</strong>
                  <span className="muted tiny">خبرة{e.months ? ` · ${e.months} أشهر` : ""}</span>
                </div>
              ))}
              <button className="btn soft sm" style={{ marginTop: 10, background: "var(--bg)", border: "1.5px solid var(--line)" }} onClick={() => setAdding("certificate")}>
                <Plus size={14} /> أضف شهادة
              </button>
            </>
          )}
          {tab === "السيرة" && (
            <div className="stack">
              <p className="small">{profile.cvFileName ? `السيرة المرفوعة: ${profile.cvFileName}` : "لم ترفع سيرة ذاتية."}</p>
              {profile.github && (
                <a className="small ltr" style={{ textAlign: "right" }} href={`https://github.com/${profile.github}`} target="_blank" rel="noopener noreferrer">
                  github.com/{profile.github}
                </a>
              )}
              <button className="btn soft sm" style={{ alignSelf: "flex-start", background: "var(--bg)" }} onClick={() => router.push("/onboarding")}>
                <RefreshCw size={14} /> أعد تحليل بياناتك
              </button>
            </div>
          )}
        </section>
      </div>

      <AddItemSheet
        kind={adding ?? "project"}
        open={adding !== null}
        onClose={() => setAdding(null)}
        onSave={(item) => {
          const kind = adding;
          setAdding(null);
          const delta = kind === "certificate" ? addCertificate(item) : addProject(item);
          flash(delta, kind === "certificate" ? "أُضيفت الشهادة" : "أُضيف المشروع");
        }}
      />

      <Sheet open={trackOpen} onClose={() => setTrackOpen(false)} title="غيّر مسارك" subtitle="نسبة تطابق ملفك مع كل مسار">
        <div className="stack">
          {rankTracks(profile).map((t) => (
            <button
              key={t.trackId}
              className={`card tight row between ${t.trackId === profile.trackId ? "selected" : ""}`}
              style={{ border: 0, textAlign: "start" }}
              onClick={() => pickTrack(t.trackId)}
              disabled={Boolean(switching)}
            >
              <span>
                <strong>{t.name}</strong>
                <span className="muted tiny" style={{ display: "block" }}>{TRACK_BY_ID[t.trackId].summary}</span>
              </span>
              {switching === t.trackId ? <Loader2 size={16} className="spin" /> : <span className="accent-text small" style={{ fontWeight: 800 }}>{t.match}%</span>}
            </button>
          ))}
          {error && <p className="error">{error}</p>}
          <p className="muted tiny">تغيير المسار يبني لك مؤشرًا وخطة جديدين.</p>
        </div>
      </Sheet>

      <Sheet open={settingsOpen} onClose={() => setSettingsOpen(false)} title="الإعدادات">
        <div className="stack">
          <div className="card tight row between">
            <span>المظهر</span>
            <ThemeToggle />
          </div>
          {account && <p className="muted small">مسجّل الدخول بـ <span className="ltr">{account.email}</span></p>}
          <button
            className="btn block"
            disabled={leaving}
            onClick={async () => {
              setLeaving(true);
              await signOut();
              router.replace("/");
            }}
          >
            <LogOut size={16} /> تسجيل الخروج
          </button>
          <p className="muted tiny" style={{ textAlign: "center" }}>بياناتك تبقى محفوظة، وتعود إليها عند تسجيل الدخول.</p>
          <button
            className="btn ghost block sm"
            style={{ color: "var(--band-start)", marginTop: 12 }}
            disabled={leaving}
            onClick={async () => {
              if (!confirm("سيُحذف ملفك وخطتك نهائيًا ولا يمكن استرجاعهما. هل أنت متأكد؟")) return;
              setLeaving(true);
              try {
                await deleteMyData();
                router.replace("/");
              } catch (e) {
                setError(e instanceof Error ? e.message : "تعذّر الحذف");
                setLeaving(false);
              }
            }}
          >
            <Trash2 size={14} /> حذف بياناتي نهائيًا
          </button>
          {error && <p className="error">{error}</p>}
        </div>
      </Sheet>
    </main>
  );
}

function RemoveButton({ label, onConfirm }: { label: string; onConfirm: () => void }) {
  return (
    <button
      className="icon-btn"
      style={{ width: 30, height: 30, background: "transparent" }}
      aria-label={`حذف ${label}`}
      onClick={() => {
        if (confirm(`حذف «${label}» من ملفك؟`)) onConfirm();
      }}
    >
      <X size={15} />
    </button>
  );
}
