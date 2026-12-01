"use client";

// صفحة وكيل الفرص: الفرص مرتبة حسب التطابق، مع فلاتر، وتفاصيل كل فرصة،
// وتحليل إعلان خارجي، والمطابقة بسيرة ذاتية.
// صفحة جديدة بجانب صفحة «الفرص» الأصلية (قيد التطوير) دون تعديلها.

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, Link2, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { AnalyzeAdSheet } from "@/components/opportunities/AnalyzeAdSheet";
import { CvMatchCard } from "@/components/opportunities/CvMatchCard";
import { OpportunityCard } from "@/components/opportunities/OpportunityCard";
import { OpportunitySheet } from "@/components/opportunities/OpportunitySheet";
import { CITIES, TYPE_LABEL, type OpportunityCity, type OpportunityType } from "@/lib/data/opportunities";
import type { OpportunityMatchDetail } from "@/lib/opportunities";
import { opportunitiesApi, type CvMatchResponse } from "@/lib/opportunities-client";
import { useAppState } from "@/lib/store";

type TypeFilter = "all" | OpportunityType;
type CityFilter = "all" | OpportunityCity;
const MIN_MATCH = [
  { value: 0, label: "الكل" },
  { value: 50, label: "50%+" },
  { value: 70, label: "70%+" },
] as const;

function FilterChips<T extends string | number>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div className="stack" style={{ gap: 6 }}>
      <span className="muted tiny">{label}</span>
      <div className="row wrap" style={{ gap: 6 }} role="group" aria-label={label}>
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button
              key={String(o.value)}
              type="button"
              className="chip outline"
              aria-pressed={on}
              onClick={() => onChange(o.value)}
              style={on ? { background: "var(--btn)", color: "var(--on-btn)", borderColor: "var(--btn)", fontWeight: 700 } : undefined}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function OpportunitiesMatchPage() {
  const { profile } = useAppState();
  const [matches, setMatches] = useState<OpportunityMatchDetail[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [cvResult, setCvResult] = useState<CvMatchResponse | null>(null);
  const [type, setType] = useState<TypeFilter>("all");
  const [city, setCity] = useState<CityFilter>("all");
  const [minMatch, setMinMatch] = useState<number>(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [adOpen, setAdOpen] = useState(false);
  const [toast, setToast] = useState("");

  // نعيد المطابقة فقط حين يتغير ما يؤثر فيها (المهارات وحالة الطالب ومساره)
  const profileKey = profile ? JSON.stringify([profile.skills.map((s) => [s.id, s.level]), profile.status, profile.seeking, profile.trackId]) : "";

  const load = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    setError("");
    try {
      setMatches((await opportunitiesApi.match(profile)).matches);
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر تحميل الفرص");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileKey]);

  useEffect(() => {
    void load();
  }, [load]);

  const source = cvResult?.matches ?? matches;
  const visible = useMemo(
    () => (source ?? []).filter((m) => (type === "all" || m.opportunity.type === type) && (city === "all" || m.opportunity.city === city) && m.match >= minMatch),
    [source, type, city, minMatch],
  );
  const open = source?.find((m) => m.opportunity.id === openId) ?? null;
  const usedClaude = source?.some((m) => m.engine === "claude");

  const flash = (msg: string) => {
    setOpenId(null);
    setAdOpen(false);
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  };

  if (!profile) return null;

  return (
    <main className="screen">
      {toast && <div className="toast" role="status">{toast}</div>}
      <header className="topbar">
        <div>
          <h1>الفرص</h1>
          <p className="muted small">مرتبة حسب تطابقها مع {cvResult ? "سيرتك" : "ملفك"} ومستواك</p>
        </div>
        <Link href="/journey" className="icon-btn dark" aria-label="رجوع إلى رحلتي">
          <ArrowRight size={18} />
        </Link>
      </header>

      <div className="stack">
        <button className="card next row between" style={{ textAlign: "start", width: "100%", cursor: "pointer" }} onClick={() => setAdOpen(true)}>
          <span>
            <strong className="row" style={{ gap: 6 }}>
              <Link2 size={16} /> حلّل إعلانًا خارجيًا
            </strong>
            <span className="small">الصق نص إعلان وجدته، واعرف تطابقك وما ينقصك قبل أن تتقدّم.</span>
          </span>
        </button>

        <CvMatchCard
          profile={profile}
          active={cvResult}
          onResult={(r) => {
            setCvResult(r);
            setOpenId(null);
          }}
          onReset={() => setCvResult(null)}
        />

        <div className="card stack" style={{ gap: 12 }}>
          <FilterChips<TypeFilter>
            label="النوع"
            value={type}
            onChange={setType}
            options={[{ value: "all", label: "الكل" }, ...(Object.keys(TYPE_LABEL) as OpportunityType[]).map((t) => ({ value: t, label: TYPE_LABEL[t] }))]}
          />
          <FilterChips<CityFilter> label="المدينة" value={city} onChange={setCity} options={[{ value: "all", label: "الكل" }, ...CITIES.map((c) => ({ value: c, label: c }))]} />
          <FilterChips<number> label="نسبة التطابق" value={minMatch} onChange={setMinMatch} options={MIN_MATCH.map((m) => ({ value: m.value, label: m.label }))} />
        </div>

        {loading && !source && (
          <div className="card row" style={{ justifyContent: "center" }}>
            <Loader2 size={18} className="spin" /> وكيل الفرص يطابق ملفك…
          </div>
        )}
        {error && !cvResult && (
          <div className="card stack" style={{ gap: 8 }}>
            <p className="error" role="alert">{error}</p>
            <button className="btn soft sm" style={{ alignSelf: "flex-start" }} onClick={() => void load()}>
              <RefreshCw size={14} /> حاول مرة أخرى
            </button>
          </div>
        )}

        {source && (
          <>
            <div className="row between muted tiny">
              <span>{visible.length} من {source.length} فرصة</span>
              <span className="row" style={{ gap: 4 }}>
                {loading && <Loader2 size={12} className="spin" />}
                {usedClaude && (
                  <>
                    <Sparkles size={12} /> الأسباب بقلم Claude
                  </>
                )}
              </span>
            </div>
            {visible.length === 0 ? (
              <div className="card">
                <p className="small">لا توجد فرص بهذه الفلاتر. جرّب مدينة أخرى أو نسبة تطابق أقل.</p>
              </div>
            ) : (
              visible.map((m) => <OpportunityCard key={m.opportunity.id} m={m} onOpen={() => setOpenId(m.opportunity.id)} />)
            )}
            <p className="muted tiny" style={{ textAlign: "center" }}>
              بيانات تجريبية: كل الجهات وهمية. نسبة التطابق معادلة ثابتة من مهاراتك ومتطلبات الفرصة.
            </p>
          </>
        )}
      </div>

      <OpportunitySheet key={openId ?? "none"} m={open} onClose={() => setOpenId(null)} onAdded={flash} />
      <AnalyzeAdSheet open={adOpen} onClose={() => setAdOpen(false)} onAdded={flash} />
    </main>
  );
}
