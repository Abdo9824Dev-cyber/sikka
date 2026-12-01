"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ArrowRight } from "lucide-react";
import { RailMark } from "@/components/Logo";
import { signIn, signUp } from "@/lib/store";
import type { Profile } from "@/lib/types";

function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div className="segmented" role="group">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function SignupForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setMode] = useState<"signup" | "login">(params.get("mode") === "login" ? "login" : "signup");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    university: "",
    major: "علوم الحاسب",
    gradYear: String(new Date().getFullYear()),
    status: "student" as Profile["status"],
    seeking: "internship" as Profile["seeking"],
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    const email = form.email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("اكتب بريدًا إلكترونيًا صحيحًا.");
    if (form.password.length < 6) return setError("كلمة المرور 6 أحرف على الأقل.");
    setBusy(true);
    try {
      if (mode === "login") {
        const res = await signIn(email, form.password);
        if (!res.ok) return setError(res.error);
        router.push("/journey");
        return;
      }
      if (!form.name.trim()) return setError("اكتب اسمك.");
      const profile: Profile = {
        name: form.name.trim(),
        email,
        university: form.university.trim(),
        major: form.major.trim(),
        gradYear: Number(form.gradYear) || new Date().getFullYear(),
        status: form.status,
        seeking: form.seeking,
        skills: [],
        projects: [],
        certificates: [],
        experiences: [],
        weeklyHours: 6,
      };
      const res = await signUp(email, form.password, profile);
      if (res.ok === true) router.push("/onboarding");
      else if (res.ok === "confirm-email") {
        setNotice("أرسلنا رابط تأكيد إلى بريدك. افتحه ثم سجّل الدخول.");
        setMode("login");
      } else setError(res.error);
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ غير متوقع");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="screen">
      <header className="topbar">
        <RailMark />
        <Link href="/" className="icon-btn dark" aria-label="رجوع">
          <ArrowRight size={18} />
        </Link>
      </header>

      <form className="stack" onSubmit={submit} noValidate>
        <div>
          <h1>{mode === "signup" ? "أنشئ حسابك" : "أهلًا بعودتك"}</h1>
          <p className="muted">{mode === "signup" ? "دقيقة واحدة، ثم نبدأ تحليل مهاراتك" : "ادخل ببريدك وكلمة المرور لتكمل رحلتك"}</p>
        </div>

        <button type="button" className="btn soft block" disabled title="قريبًا">
          <span className="ltr">G</span> المتابعة باستخدام Google (قريبًا)
        </button>
        <div className="row muted small" style={{ justifyContent: "center" }}>
          أو بالبريد
        </div>

        {mode === "signup" && (
          <div className="field">
            <label htmlFor="name">الاسم</label>
            <input id="name" className="input" value={form.name} onChange={set("name")} placeholder="سارة أحمد" autoComplete="name" />
          </div>
        )}
        <div className="field">
          <label htmlFor="email">البريد الإلكتروني</label>
          <input id="email" className="input ltr" type="email" value={form.email} onChange={set("email")} placeholder="sara@example.com" autoComplete="email" style={{ textAlign: "right" }} />
        </div>

        <div className="field">
          <label htmlFor="password">كلمة المرور</label>
          <input
            id="password"
            className="input ltr"
            type="password"
            value={form.password}
            onChange={set("password")}
            placeholder="6 أحرف على الأقل"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            style={{ textAlign: "right" }}
          />
        </div>

        {mode === "signup" && (
          <>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="uni">الجامعة</label>
                <input id="uni" className="input" value={form.university} onChange={set("university")} placeholder="اسم الجامعة" />
              </div>
              <div className="field">
                <label htmlFor="major">التخصص</label>
                <input id="major" className="input" value={form.major} onChange={set("major")} />
              </div>
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="year">سنة التخرج</label>
                <input id="year" className="input" inputMode="numeric" value={form.gradYear} onChange={set("gradYear")} />
              </div>
              <div className="field">
                <label>أنا</label>
                <Segmented
                  value={form.status}
                  onChange={(v) => setForm({ ...form, status: v })}
                  options={[
                    { value: "student", label: "طالب" },
                    { value: "graduate", label: "خريج" },
                  ]}
                />
              </div>
            </div>
            <div className="field">
              <label>أبحث عن</label>
              <Segmented
                value={form.seeking}
                onChange={(v) => setForm({ ...form, seeking: v })}
                options={[
                  { value: "internship", label: "تدريب" },
                  { value: "job", label: "وظيفة" },
                ]}
              />
            </div>
          </>
        )}

        {error && <p className="error">{error}</p>}
        {notice && <p className="small accent-text">{notice}</p>}

        <button type="submit" className="btn block" style={{ marginTop: 8 }} disabled={busy}>
          {busy ? "لحظة…" : mode === "signup" ? "أنشئ حسابي" : "دخول"}
        </button>
        <button type="button" className="btn ghost block" onClick={() => { setMode(mode === "signup" ? "login" : "signup"); setError(""); setNotice(""); }}>
          {mode === "signup" ? "لديّ حساب" : "أنشئ حسابًا جديدًا"}
        </button>
      </form>
    </main>
  );
}

export default function SignupPage() {
  return (
    <Suspense>
      <SignupForm />
    </Suspense>
  );
}
