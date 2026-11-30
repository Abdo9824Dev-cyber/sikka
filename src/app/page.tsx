import { Logo } from "@/components/Logo";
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
      <header className="topbar">
        <Logo />
        <div className="row">
          <ThemeToggle />
          <LoginLink />
        </div>
      </header>

      <section className="card featured" style={{ padding: "28px 22px 26px", minHeight: 360 }}>
        <RailLines withMark align="xMaxYMin slice" style={{ height: 190 }} />
        <div style={{ marginTop: 150, textAlign: "center", position: "relative" }}>
          <span className="chip" style={{ background: "var(--cream)", color: "var(--black)", marginBottom: 10 }}>
            لطلاب الحاسب والتخصصات التقنية
          </span>
          <div className="hero-title">سِكّة</div>
          <h2 style={{ marginTop: 6 }}>من مهاراتك إلى فرصتك</h2>
          <p style={{ marginTop: 10, opacity: 0.9 }}>
            ارفع سيرتك أو اربط GitHub، واعرف جاهزيتك وفجواتك مقابل سوق العمل، واحصل على خطة تعلّم وفرص تناسب مستواك فعلًا.
          </p>
          <div style={{ marginTop: 20 }}>
            <StartButton />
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
