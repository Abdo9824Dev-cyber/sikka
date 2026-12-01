import Link from "next/link";
import { Briefcase } from "lucide-react";
import { RailMark } from "@/components/Logo";
import { RailLines } from "@/components/RailLines";
import { LoginLink, StartButton } from "@/components/StartButton";
import { ThemeToggle } from "@/components/ThemeToggle";

const PROBLEMS = [
  "ما المهارات المطلوبة فعلًا لكل مسار؟",
  "كم تبعد عن متطلبات الوظيفة التي تريدها؟",
  "مشاريعك وشهاداتك مشتتة في منصات مختلفة",
  "أي الدورات والمصادر تستحق وقتك؟",
  "تتقدم على فرص لا تناسب مستواك",
];

const STEPS = [
  { title: "ارفع بياناتك", body: "سيرتك الذاتية أو حساب GitHub أو إدخال يدوي." },
  { title: "اعرف جاهزيتك", body: "مؤشر من 100 وفجواتك مرتبة حسب الأولوية." },
  { title: "اتبع خطتك", body: "خارطة تعلّم بمحطات واضحة، وكل إنجاز يرفع مؤشرك." },
];

export default function Landing() {
  return (
    <main className="screen landing">
      <header className="topbar" style={{ justifyContent: "flex-end" }}>
        <div className="row">
          <ThemeToggle />
          <LoginLink />
        </div>
      </header>

      <section className="card hero">
        <RailLines
          align="xMidYMid slice"
          style={{
            height: 170,
            maskImage: "linear-gradient(to bottom, black 55%, transparent)",
            WebkitMaskImage: "linear-gradient(to bottom, black 55%, transparent)",
          }}
        />
        <div style={{ paddingTop: 175, textAlign: "center" }}>
          <div className="row" style={{ justifyContent: "center", gap: 12 }}>
            <span className="hero-title">سِكّة</span>
            <RailMark size={58} />
          </div>
          <h2 className="accent-text" style={{ marginTop: 6 }}>من مهاراتك إلى فرصتك</h2>
          <p className="muted" style={{ marginTop: 10 }}>
            ارفع سيرتك أو اربط GitHub، واعرف جاهزيتك وفجواتك مقابل سوق العمل، واحصل على خطة تعلّم وفرص تناسب مستواك فعلًا.
          </p>
          <div style={{ marginTop: 20 }}>
            <StartButton className="btn" />
          </div>
          <div style={{ marginTop: 10 }}>
            <Link href="/opportunities/match" className="btn soft">
              <Briefcase size={18} /> تصفّح الفرص المناسبة لك
            </Link>
          </div>
        </div>
      </section>
      <p className="muted small" style={{ textAlign: "center", marginTop: 10 }}>
        مؤشرك الأول في أقل من 5 دقائق
      </p>

      <section className="stack" style={{ marginTop: 32 }}>
        <span className="eyebrow accent-text">المشكلة</span>
        <h2>الطريق لسوق العمل غير واضح</h2>
        <div className="card">
          {PROBLEMS.map((p) => (
            <div key={p} className="list-row">
              <span className="dot" style={{ background: "var(--accent)" }} />
              <span>{p}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="stack" style={{ marginTop: 32 }}>
        <span className="eyebrow accent-text">كيف تعمل سِكّة</span>
        <h2>ثلاث خطوات، ووكلاء أذكياء معك</h2>
        {STEPS.map((s, i) => (
          <div key={s.title} className="card row" style={{ alignItems: "flex-start" }}>
            <span className="station-num active">{i + 1}</span>
            <div>
              <h3>{s.title}</h3>
              <p className="muted">{s.body}</p>
            </div>
          </div>
        ))}
        <div className="card next" style={{ textAlign: "center" }}>
          <h3>الوكلاء يقترحون، وأنت تقرر</h3>
          <p style={{ marginTop: 4 }}>لا يتغير شيء في ملفك أو خطتك إلا بعد موافقتك.</p>
        </div>
        <StartButton className="btn block" />
      </section>
    </main>
  );
}
