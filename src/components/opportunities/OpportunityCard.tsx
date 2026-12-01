// بطاقة فرصة في القائمة.

import { CalendarClock, MapPin } from "lucide-react";
import { TYPE_LABEL } from "@/lib/data/opportunities";
import type { OpportunityMatchDetail } from "@/lib/opportunities";
import { MatchMeter } from "./MatchMeter";

export function deadlineLabel(m: Pick<OpportunityMatchDetail, "closed" | "daysLeft">): string {
  if (m.closed) return "انتهى التقديم";
  if (m.daysLeft === 0) return "آخر يوم للتقديم";
  if (m.daysLeft === 1) return "يتبقى يوم واحد";
  if (m.daysLeft <= 10) return `يتبقى ${m.daysLeft} أيام`;
  return `يتبقى ${m.daysLeft} يومًا`;
}

export function placeLabel(o: OpportunityMatchDetail["opportunity"]): string {
  return o.area ? `${o.city} · ${o.area}` : o.city;
}

export function OpportunityCard({ m, onOpen }: { m: OpportunityMatchDetail; onOpen: () => void }) {
  const o = m.opportunity;
  return (
    <button
      className="card row"
      onClick={onOpen}
      style={{ textAlign: "start", alignItems: "flex-start", width: "100%", opacity: m.closed ? 0.6 : 1, cursor: "pointer" }}
      aria-label={`${o.title} لدى ${o.org}، تطابق ${m.match}%`}
    >
      <div className="grow stack" style={{ gap: 6 }}>
        <div className="row wrap" style={{ gap: 6 }}>
          <span className="chip tiny">{TYPE_LABEL[o.type]}</span>
          {m.fitsSeeking && !m.closed && <span className="chip accent tiny">يناسب بحثك</span>}
          {!m.eligible && <span className="chip outline tiny">{o.forStatus.includes("graduate") ? "للخريجين" : "للطلاب"}</span>}
        </div>
        <div>
          <h3>{o.title}</h3>
          <span className="muted small">{o.org}</span>
        </div>
        <p className="small">{m.why}</p>
        <div className="row wrap muted tiny" style={{ gap: 12 }}>
          <span className="row" style={{ gap: 4 }}>
            <MapPin size={13} /> {placeLabel(o)}
          </span>
          <span className="row" style={{ gap: 4 }}>
            <CalendarClock size={13} /> {deadlineLabel(m)}
          </span>
          {m.missing.length > 0 && <span>ينقصك {m.missing.length}</span>}
        </div>
      </div>
      <MatchMeter match={m.match} />
    </button>
  );
}
