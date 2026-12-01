"use client";

// نافذة «تفاصيل الفرصة»: المتطلبات، ما ينقص، والسبب، وإضافة الناقص للخطة.

import { useState } from "react";
import { Plus, Sparkles } from "lucide-react";
import { Sheet } from "@/components/Sheet";
import { TYPE_LABEL } from "@/lib/data/opportunities";
import { TRACK_BY_ID } from "@/lib/data/tracks";
import type { OpportunityMatchDetail } from "@/lib/opportunities";
import { addSkillsToPlan, skillInPlan } from "@/lib/opportunities-client";
import { useAppState } from "@/lib/store";
import { MatchMeter } from "./MatchMeter";
import { deadlineLabel, placeLabel } from "./OpportunityCard";
import { RequirementList } from "./RequirementList";

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="card tight">
      <div className="muted tiny">{label}</div>
      <strong className="small">{value}</strong>
    </div>
  );
}

export function OpportunitySheet({ m, onClose, onAdded }: { m: OpportunityMatchDetail | null; onClose: () => void; onAdded: (msg: string) => void }) {
  const { plan } = useAppState();
  const [note, setNote] = useState("");
  if (!m) return null;
  const o = m.opportunity;
  const toLearn = m.missingSkills.filter((r) => !skillInPlan(r.skillId, plan));

  const add = () => {
    const n = addSkillsToPlan(
      toLearn.map((r) => ({ skillId: r.skillId, target: r.required })),
      `مطلوبة في فرصة «${o.title}» لدى ${o.org}.`,
    );
    if (n > 0) {
      setNote("");
      onAdded(`✓ أضفنا ${n} ${n === 1 ? "مهمة" : "مهام"} لخطتك`);
    } else setNote(plan ? "المهارات الناقصة موجودة في خطتك بالفعل." : "ابنِ خطتك أولًا من صفحة «خطتي».");
  };

  return (
    <Sheet open onClose={onClose} title={o.title} subtitle={o.org}>
      <div className="stack">
        <div className="card row between" style={{ alignItems: "center" }}>
          <div className="stack grow" style={{ gap: 4 }}>
            <strong className="row small" style={{ gap: 6 }}>
              <Sparkles size={15} /> لماذا نقترحها؟
            </strong>
            <p className="small">{m.why}</p>
          </div>
          <MatchMeter match={m.match} size="lg" />
        </div>

        <p>{o.summary}</p>

        <div className="grid-2">
          <Info label="النوع" value={TYPE_LABEL[o.type]} />
          <Info label="المكان" value={`${placeLabel(o)} · ${o.workMode}`} />
          <Info label="آخر موعد" value={`${new Date(`${o.deadline}T12:00:00`).toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", { day: "numeric", month: "long", year: "numeric" })} · ${deadlineLabel(m)}`} />
          <Info label={o.duration ? "المدة" : "المسار"} value={o.duration ?? TRACK_BY_ID[o.trackId]?.name ?? "—"} />
        </div>
        {!m.eligible && (
          <p className="small" style={{ color: "var(--band-start)" }}>
            هذه الفرصة {o.forStatus.includes("graduate") ? "للخريجين" : "للطلاب"} فقط حسب شروط الجهة.
          </p>
        )}

        <RequirementList rows={[...m.have, ...m.missingSkills].sort((a, b) => (a.priority === b.priority ? 0 : a.priority === "required" ? -1 : 1))} inPlan={(id) => skillInPlan(id, plan)} />

        {m.missingSkills.length > 0 &&
          (toLearn.length > 0 ? (
            <button className="btn block" onClick={add}>
              <Plus size={18} /> أضف الناقص لخطتي ({toLearn.length})
            </button>
          ) : (
            <p className="small accent-text" style={{ textAlign: "center" }}>✓ كل المهارات الناقصة موجودة في خطتك</p>
          ))}
        {note && <p className="error">{note}</p>}
        <p className="muted tiny" style={{ textAlign: "center" }}>
          بيانات تجريبية: أسماء الجهات وهمية ولا يوجد رابط تقديم حقيقي.
        </p>
      </div>
    </Sheet>
  );
}
