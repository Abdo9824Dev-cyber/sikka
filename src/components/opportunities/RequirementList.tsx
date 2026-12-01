// قائمة متطلبات فرصة: ما يملكه الطالب منها وما ينقصه.

import { Check, Circle } from "lucide-react";
import { LEVEL_LABEL } from "@/lib/data/skills";
import type { RequirementStatus } from "@/lib/opportunities";

export function RequirementList({ rows, inPlan }: { rows: RequirementStatus[]; inPlan?: (skillId: string) => boolean }) {
  if (rows.length === 0) return <p className="muted small">لا توجد متطلبات مهارية محددة.</p>;
  const groups: { title: string; items: RequirementStatus[] }[] = [
    { title: "المهارات المطلوبة", items: rows.filter((r) => r.priority === "required") },
    { title: "ميزة إضافية (يفضّل)", items: rows.filter((r) => r.priority === "nice") },
  ];
  return (
    <div className="stack" style={{ gap: 10 }}>
      {groups
        .filter((g) => g.items.length > 0)
        .map((g) => (
          <div key={g.title} className="card tight">
            <strong className="small">{g.title}</strong>
            {g.items.map((r) => (
              <div key={r.skillId} className="list-row" style={{ padding: "8px 0" }}>
                <span style={{ color: r.met ? "var(--band-ready)" : "var(--muted)", display: "inline-flex" }} aria-hidden="true">
                  {r.met ? <Check size={16} /> : <Circle size={14} />}
                </span>
                <span className="grow">
                  {r.name}
                  <span className="muted tiny" style={{ display: "block" }}>
                    المطلوب: {LEVEL_LABEL[r.required]} · مستواك: {r.current ? LEVEL_LABEL[r.current] : "لا يوجد بعد"}
                  </span>
                </span>
                {r.met ? (
                  <span className="chip accent tiny">تملكها</span>
                ) : inPlan?.(r.skillId) ? (
                  <span className="chip accent tiny">في خطتك</span>
                ) : (
                  <span className="chip outline tiny">ناقصة</span>
                )}
              </div>
            ))}
          </div>
        ))}
    </div>
  );
}
