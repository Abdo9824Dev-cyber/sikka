"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ArrowRight } from "lucide-react";
import { RailMark } from "@/components/Logo";
import { getState, setState } from "@/lib/store";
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
  const [form, setForm] = useState({
    name: "",
    email: "",
    university: "",
    major: "علوم الحاسب",
    gradYear: String(new Date().getFullYear()),
    status: "student" as Profile["status"],
    seeking: "internship" as Profile["seeking"],
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const email = form.email.trim().toLowerCase();
    if (mode === "login") {
      const existing = getState().profile;
      if (existing && existing.email === email) router.push(existing.trackId ? "/journey" : "/onboarding");
      else setError("لا يوجد حساب بهذا البريد على هذا الجهاز. أنشئ حسابًا جديدًا.");
      return;
    }
    if (!form.name.trim() || !/^\S+@\S+\.\S+$/.test(email)) {
      setError("اكتب اسمك وبريدًا إلكترونيًا صحيحًا.");
      return;
    }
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
    setState({ profile, plan: undefined, readiness: undefined, previousScore: undefined, chat: [] });
    router.push("/onboarding");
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
          <p className="muted">{mode === "signup" ? "دقيقة واحدة، ثم نبدأ تحليل مهاراتك" : "ادخل ببريدك لتكمل رحلتك"}</p>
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

        <button type="submit" className="btn block" style={{ marginTop: 8 }}>
          {mode === "signup" ? "أنشئ حسابي" : "دخول"}
        </button>
        <button type="button" className="btn ghost block" onClick={() => { setMode(mode === "signup" ? "login" : "signup"); setError(""); }}>
          {mode === "signup" ? "لديّ حساب" : "أنشئ حسابًا جديدًا"}
        </button>
        <p className="muted tiny" style={{ textAlign: "center" }}>
          في هذا الإصدار تُحفظ بياناتك على جهازك فقط.
        </p>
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
