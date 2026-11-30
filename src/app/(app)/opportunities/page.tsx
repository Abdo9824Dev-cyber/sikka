"use client";

import { Briefcase, Link2, Sparkles } from "lucide-react";

const COMING = [
  { icon: Briefcase, title: "فرص مرتبة حسب تطابقها مع ملفك", body: "تدريب تعاوني ووظائف وبرامج خريجين، مع نسبة التطابق وسبب الاقتراح." },
  { icon: Link2, title: "حلّل إعلانًا خارجيًا", body: "الصق نص إعلان أو رابطه، واعرف تطابقك قبل أن تتقدّم، وأضف الناقص لخطتك." },
  { icon: Sparkles, title: "ما الناقص لهذه الفرصة؟", body: "متطلبات كل فرصة مع ما تملكه منها وما ينقصك." },
];

export default function Opportunities() {
  return (
    <main className="screen">
      <header style={{ marginBottom: 16 }}>
        <h1>الفرص</h1>
        <p className="muted small">مرتبة حسب تطابقها مع ملفك ومستواك</p>
      </header>
      <div className="stack">
        <div className="card next">
          <span className="chip" style={{ background: "var(--white)", color: "var(--black)" }}>قيد التطوير</span>
          <h2 style={{ marginTop: 10 }}>وكيل الفرص قادم قريبًا</h2>
          <p className="small" style={{ marginTop: 4 }}>
            يعمل فريقنا على هذا الوكيل الآن. حتى ذلك الحين، ارفع مؤشرك من خطتك حتى تكون جاهزًا حين تصل الفرص.
          </p>
        </div>
        {COMING.map(({ icon: Icon, title, body }) => (
          <div key={title} className="card row" style={{ alignItems: "flex-start", opacity: 0.85 }}>
            <span className="icon-btn" style={{ background: "var(--bg)" }}><Icon size={18} /></span>
            <div>
              <h3>{title}</h3>
              <p className="muted small">{body}</p>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
