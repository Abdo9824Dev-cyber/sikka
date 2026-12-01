// قائمة الفرص التي «يُدخلها الفريق يدويًا» في الإصدار الأول.
// ⚠️ بيانات وهمية للتجربة: كل أسماء الجهات مختلقة ولا تمثل جهات حقيقية، ولا توجد روابط تقديم.
// تغطي أربع مدن: الرياض، جدة، مكة، المنطقة الشرقية؛ والمسارات الستة؛ والأنواع الثلاثة.
//
// لإضافة فرصة: انسخ عنصرًا وعدّله. معرّفات المهارات من src/lib/data/skills.ts
// ومعرّف المسار من src/lib/data/tracks.ts (يتحقق منهما اختبار tests/opportunities.test.ts).

import type { Opportunity } from "../../agents/opportunities-agent";
import type { Level, Profile } from "../types";

export const CITIES = ["الرياض", "جدة", "مكة", "المنطقة الشرقية"] as const;
export type OpportunityCity = (typeof CITIES)[number];

export type OpportunityType = Opportunity["type"];

export const TYPE_LABEL: Record<OpportunityType, string> = {
  internship: "تدريب تعاوني",
  job: "وظيفة",
  "graduate-program": "برنامج خريجين",
};

export interface SkillRequirement {
  skillId: string;
  level: Level;
}

/** فرصة كاملة: العقد الأصلي (Opportunity) مع تفاصيل العرض */
export interface OpportunityListing extends Opportunity {
  city: OpportunityCity;
  /** الحي أو المدينة داخل المنطقة (الخبر، الظهران…) */
  area?: string;
  /** أقرب مسار من المسارات الستة */
  trackId: string;
  summary: string;
  workMode: "حضوري" | "هجين";
  duration?: string;
  /** من يحق له التقديم */
  forStatus: Profile["status"][];
  /** مهارات مفضّلة (ميزة إضافية)؛ المطلوبة في requirements */
  niceToHave: SkillRequirement[];
}

const BOTH: Profile["status"][] = ["student", "graduate"];
const STUDENT: Profile["status"][] = ["student"];
const GRAD: Profile["status"][] = ["graduate"];

export const OPPORTUNITIES: OpportunityListing[] = [
  // ───────────── الرياض ─────────────
  {
    id: "ruh-01",
    title: "متدرب تحليل بيانات",
    org: "مدار للبيانات والتحليلات",
    city: "الرياض",
    type: "internship",
    trackId: "data-analyst",
    deadline: "2027-01-15",
    workMode: "حضوري",
    duration: "6 أشهر",
    forStatus: STUDENT,
    summary: "تبني لوحات متابعة أسبوعية لفرق المبيعات وتنظّف بيانات العملاء مع محلل أول.",
    requirements: [
      { skillId: "sql", level: 2 },
      { skillId: "excel", level: 2 },
      { skillId: "powerbi", level: 1 },
    ],
    niceToHave: [
      { skillId: "python", level: 1 },
      { skillId: "statistics", level: 1 },
    ],
  },
  {
    id: "ruh-02",
    title: "مطوّر Backend مبتدئ",
    org: "رواسي للحلول السحابية",
    city: "الرياض",
    type: "job",
    trackId: "backend",
    deadline: "2027-02-01",
    workMode: "هجين",
    forStatus: GRAD,
    summary: "تطوير واجهات REST لمنصة فواتير إلكترونية تخدم آلاف المنشآت الصغيرة.",
    requirements: [
      { skillId: "nodejs", level: 2 },
      { skillId: "rest-api", level: 2 },
      { skillId: "sql", level: 2 },
      { skillId: "git", level: 2 },
    ],
    niceToHave: [
      { skillId: "typescript", level: 1 },
      { skillId: "docker", level: 1 },
    ],
  },
  {
    id: "ruh-03",
    title: "برنامج تطوير الخريجين: هندسة البيانات",
    org: "مصرف الأفق الرقمي",
    city: "الرياض",
    type: "graduate-program",
    trackId: "data-engineer",
    deadline: "2027-03-10",
    workMode: "حضوري",
    duration: "12 شهرًا",
    forStatus: GRAD,
    summary: "برنامج تدويري بين فرق البيانات يبدأ بمعسكر تدريبي ثم مشروع خطوط بيانات حقيقي.",
    requirements: [
      { skillId: "python", level: 2 },
      { skillId: "sql", level: 3 },
      { skillId: "etl", level: 1 },
      { skillId: "git", level: 1 },
    ],
    niceToHave: [
      { skillId: "spark", level: 1 },
      { skillId: "aws", level: 1 },
    ],
  },
  {
    id: "ruh-04",
    title: "محلل مركز عمليات أمنية (SOC)",
    org: "درع نجد للأمن السيبراني",
    city: "الرياض",
    type: "job",
    trackId: "cybersecurity",
    deadline: "2027-01-31",
    workMode: "حضوري",
    forStatus: GRAD,
    summary: "مراقبة التنبيهات الأمنية وتحليلها والتصعيد ضمن فريق يعمل بنظام المناوبات.",
    requirements: [
      { skillId: "networking", level: 2 },
      { skillId: "security-fundamentals", level: 2 },
      { skillId: "siem", level: 2 },
      { skillId: "linux", level: 2 },
    ],
    niceToHave: [
      { skillId: "python", level: 1 },
      { skillId: "pentest", level: 1 },
    ],
  },
  {
    id: "ruh-05",
    title: "متدرب تعلّم آلي",
    org: "مختبرات سنا للذكاء الاصطناعي",
    city: "الرياض",
    type: "internship",
    trackId: "ml-engineer",
    deadline: "2027-02-20",
    workMode: "هجين",
    duration: "4 أشهر",
    forStatus: STUDENT,
    summary: "تجربة نماذج تصنيف نصوص عربية وتقييمها على بيانات خدمة العملاء.",
    requirements: [
      { skillId: "python", level: 2 },
      { skillId: "ml", level: 2 },
      { skillId: "pandas", level: 1 },
      { skillId: "statistics", level: 1 },
    ],
    niceToHave: [
      { skillId: "nlp", level: 1 },
      { skillId: "deep-learning", level: 1 },
    ],
  },
  {
    id: "ruh-06",
    title: "مطوّر واجهات أمامية",
    org: "تطبيقات نسيم",
    city: "الرياض",
    type: "job",
    trackId: "frontend",
    deadline: "2027-01-20",
    workMode: "هجين",
    forStatus: BOTH,
    summary: "بناء واجهات تطبيق حجوزات صحية بالعربية والإنجليزية مع فريق تصميم.",
    requirements: [
      { skillId: "html-css", level: 3 },
      { skillId: "javascript", level: 2 },
      { skillId: "react", level: 2 },
      { skillId: "git", level: 2 },
    ],
    niceToHave: [
      { skillId: "typescript", level: 2 },
      { skillId: "testing", level: 1 },
    ],
  },

  // ───────────── جدة ─────────────
  {
    id: "jed-01",
    title: "متدرب تطوير واجهات",
    org: "أمواج للتجارة الإلكترونية",
    city: "جدة",
    type: "internship",
    trackId: "frontend",
    deadline: "2027-01-10",
    workMode: "حضوري",
    duration: "3 أشهر",
    forStatus: STUDENT,
    summary: "تحسين صفحات المتجر وسرعتها على الجوال، وبناء مكوّنات قابلة لإعادة الاستخدام.",
    requirements: [
      { skillId: "html-css", level: 2 },
      { skillId: "javascript", level: 2 },
      { skillId: "react", level: 1 },
      { skillId: "git", level: 1 },
    ],
    niceToHave: [{ skillId: "typescript", level: 1 }],
  },
  {
    id: "jed-02",
    title: "مهندس بيانات",
    org: "مرفأ للخدمات اللوجستية",
    city: "جدة",
    type: "job",
    trackId: "data-engineer",
    deadline: "2027-02-15",
    workMode: "هجين",
    forStatus: GRAD,
    summary: "بناء خطوط بيانات لتتبّع الشحنات لحظيًا وتجهيزها لفريق التحليل.",
    requirements: [
      { skillId: "python", level: 3 },
      { skillId: "sql", level: 3 },
      { skillId: "etl", level: 2 },
      { skillId: "data-modeling", level: 2 },
    ],
    niceToHave: [
      { skillId: "kafka", level: 1 },
      { skillId: "aws", level: 2 },
    ],
  },
  {
    id: "jed-03",
    title: "محلل بيانات مبتدئ",
    org: "مستشفيات الريحان التخصصية",
    city: "جدة",
    type: "job",
    trackId: "data-analyst",
    deadline: "2027-01-25",
    workMode: "حضوري",
    forStatus: BOTH,
    summary: "تقارير أداء الأقسام وأوقات الانتظار، وعرضها على الإدارة بشكل شهري.",
    requirements: [
      { skillId: "sql", level: 2 },
      { skillId: "excel", level: 3 },
      { skillId: "tableau", level: 2 },
      { skillId: "statistics", level: 2 },
    ],
    niceToHave: [
      { skillId: "python", level: 1 },
      { skillId: "communication", level: 2 },
    ],
  },
  {
    id: "jed-04",
    title: "برنامج خريجين: هندسة البرمجيات",
    org: "مجموعة لؤلؤة الساحل",
    city: "جدة",
    type: "graduate-program",
    trackId: "backend",
    deadline: "2027-03-01",
    workMode: "حضوري",
    duration: "18 شهرًا",
    forStatus: GRAD,
    summary: "مسار تدريبي مدفوع في فرق الأنظمة الداخلية مع مرشد لكل خريج.",
    requirements: [
      { skillId: "java", level: 2 },
      { skillId: "sql", level: 2 },
      { skillId: "rest-api", level: 1 },
      { skillId: "git", level: 2 },
      { skillId: "problem-solving", level: 2 },
    ],
    niceToHave: [
      { skillId: "spring", level: 1 },
      { skillId: "docker", level: 1 },
    ],
  },
  {
    id: "jed-05",
    title: "متدرب أمن سيبراني",
    org: "حصن الحجاز للأمن الرقمي",
    city: "جدة",
    type: "internship",
    trackId: "cybersecurity",
    deadline: "2027-02-05",
    workMode: "حضوري",
    duration: "6 أشهر",
    forStatus: STUDENT,
    summary: "المشاركة في تقييم الثغرات ومراجعة إعدادات الشبكات لدى عملاء الشركة.",
    requirements: [
      { skillId: "networking", level: 1 },
      { skillId: "security-fundamentals", level: 1 },
      { skillId: "linux", level: 1 },
    ],
    niceToHave: [
      { skillId: "bash", level: 1 },
      { skillId: "python", level: 1 },
    ],
  },
  {
    id: "jed-06",
    title: "مهندس MLOps مبتدئ",
    org: "فنار للذكاء الاصطناعي",
    city: "جدة",
    type: "job",
    trackId: "ml-engineer",
    deadline: "2027-02-28",
    workMode: "هجين",
    forStatus: GRAD,
    summary: "نشر نماذج التوقّع ومراقبة أدائها في بيئة الإنتاج.",
    requirements: [
      { skillId: "python", level: 3 },
      { skillId: "ml", level: 2 },
      { skillId: "docker", level: 2 },
      { skillId: "mlops", level: 1 },
      { skillId: "git", level: 2 },
    ],
    niceToHave: [
      { skillId: "kubernetes", level: 1 },
      { skillId: "aws", level: 1 },
    ],
  },

  // ───────────── مكة ─────────────
  {
    id: "mkk-01",
    title: "متدرب تحليل بيانات الحشود",
    org: "بوابة المشاعر للتقنية",
    city: "مكة",
    type: "internship",
    trackId: "data-analyst",
    deadline: "2027-01-12",
    workMode: "حضوري",
    duration: "4 أشهر",
    forStatus: STUDENT,
    summary: "تحليل بيانات تدفّق الزوار وتصويرها لدعم قرارات التشغيل في المواسم.",
    requirements: [
      { skillId: "excel", level: 2 },
      { skillId: "sql", level: 1 },
      { skillId: "data-viz", level: 1 },
      { skillId: "python", level: 1 },
    ],
    niceToHave: [{ skillId: "statistics", level: 1 }],
  },
  {
    id: "mkk-02",
    title: "مطوّر Backend (Python)",
    org: "رحلة للخدمات الرقمية",
    city: "مكة",
    type: "job",
    trackId: "backend",
    deadline: "2027-02-10",
    workMode: "هجين",
    forStatus: BOTH,
    summary: "تطوير خدمات منصة حجز باقات العمرة وربطها بأنظمة الدفع.",
    requirements: [
      { skillId: "python", level: 2 },
      { skillId: "python-web", level: 2 },
      { skillId: "sql", level: 2 },
      { skillId: "rest-api", level: 2 },
      { skillId: "git", level: 2 },
    ],
    niceToHave: [
      { skillId: "docker", level: 1 },
      { skillId: "nosql", level: 1 },
    ],
  },
  {
    id: "mkk-03",
    title: "مطوّر تطبيقات ويب",
    org: "منصة ضيوف للحجوزات",
    city: "مكة",
    type: "job",
    trackId: "frontend",
    deadline: "2027-01-28",
    workMode: "حضوري",
    forStatus: BOTH,
    summary: "بناء واجهة الحجز متعددة اللغات وتحسين تجربة الدفع على الجوال.",
    requirements: [
      { skillId: "javascript", level: 2 },
      { skillId: "react", level: 2 },
      { skillId: "html-css", level: 2 },
      { skillId: "rest-api", level: 1 },
    ],
    niceToHave: [
      { skillId: "typescript", level: 1 },
      { skillId: "testing", level: 1 },
    ],
  },
  {
    id: "mkk-04",
    title: "متدرب رؤية حاسوبية",
    org: "مختبرات سُبُل للابتكار",
    city: "مكة",
    type: "internship",
    trackId: "ml-engineer",
    deadline: "2027-03-05",
    workMode: "حضوري",
    duration: "6 أشهر",
    forStatus: STUDENT,
    summary: "تدريب نماذج لعدّ الأشخاص من لقطات الكاميرات وتقدير كثافة المواقع.",
    requirements: [
      { skillId: "python", level: 2 },
      { skillId: "ml", level: 1 },
      { skillId: "deep-learning", level: 1 },
      { skillId: "numpy", level: 1 },
    ],
    niceToHave: [{ skillId: "data-viz", level: 1 }],
  },
  {
    id: "mkk-05",
    title: "برنامج خريجين: أمن المعلومات",
    org: "ميقات للأنظمة الذكية",
    city: "مكة",
    type: "graduate-program",
    trackId: "cybersecurity",
    deadline: "2027-03-20",
    workMode: "حضوري",
    duration: "12 شهرًا",
    forStatus: GRAD,
    summary: "تدوير بين فرق الشبكات والاستجابة للحوادث مع شهادة احترافية على حساب الجهة.",
    requirements: [
      { skillId: "security-fundamentals", level: 2 },
      { skillId: "networking", level: 2 },
      { skillId: "linux", level: 1 },
      { skillId: "communication", level: 1 },
    ],
    niceToHave: [
      { skillId: "siem", level: 1 },
      { skillId: "azure", level: 1 },
    ],
  },
  {
    id: "mkk-06",
    title: "مهندس بيانات مبتدئ",
    org: "جسور مكة للنقل الذكي",
    city: "مكة",
    type: "job",
    trackId: "data-engineer",
    deadline: "2027-02-22",
    workMode: "هجين",
    forStatus: BOTH,
    summary: "تجميع بيانات الحافلات والمواقف في مستودع بيانات موحّد.",
    requirements: [
      { skillId: "python", level: 2 },
      { skillId: "sql", level: 2 },
      { skillId: "etl", level: 1 },
      { skillId: "data-modeling", level: 1 },
    ],
    niceToHave: [
      { skillId: "spark", level: 1 },
      { skillId: "gcp", level: 1 },
    ],
  },

  // ───────────── المنطقة الشرقية ─────────────
  {
    id: "est-01",
    title: "متدرب علم بيانات الطاقة",
    org: "صدف للطاقة",
    city: "المنطقة الشرقية",
    area: "الظهران",
    type: "internship",
    trackId: "ml-engineer",
    deadline: "2027-01-30",
    workMode: "حضوري",
    duration: "6 أشهر",
    forStatus: STUDENT,
    summary: "بناء نماذج للتنبؤ بأعطال المعدات من بيانات الحساسات.",
    requirements: [
      { skillId: "python", level: 2 },
      { skillId: "pandas", level: 2 },
      { skillId: "statistics", level: 2 },
      { skillId: "ml", level: 1 },
    ],
    niceToHave: [{ skillId: "sql", level: 1 }],
  },
  {
    id: "est-02",
    title: "مهندس أمن الشبكات الصناعية",
    org: "مرجان للبتروكيماويات",
    city: "المنطقة الشرقية",
    area: "الجبيل",
    type: "job",
    trackId: "cybersecurity",
    deadline: "2027-02-18",
    workMode: "حضوري",
    forStatus: GRAD,
    summary: "حماية شبكات التحكم في المصانع ومراقبتها، والمشاركة في خطط الاستجابة.",
    requirements: [
      { skillId: "networking", level: 3 },
      { skillId: "security-fundamentals", level: 2 },
      { skillId: "linux", level: 2 },
      { skillId: "siem", level: 1 },
    ],
    niceToHave: [
      { skillId: "pentest", level: 1 },
      { skillId: "bash", level: 1 },
    ],
  },
  {
    id: "est-03",
    title: "مطوّر Backend (Java)",
    org: "بنك الشاطئ الشرقي",
    city: "المنطقة الشرقية",
    area: "الخبر",
    type: "job",
    trackId: "backend",
    deadline: "2027-01-22",
    workMode: "هجين",
    forStatus: GRAD,
    summary: "تطوير خدمات الحسابات والتحويلات الداخلية بمعايير عالية للجودة والاختبار.",
    requirements: [
      { skillId: "java", level: 3 },
      { skillId: "spring", level: 2 },
      { skillId: "sql", level: 2 },
      { skillId: "rest-api", level: 2 },
      { skillId: "testing", level: 1 },
    ],
    niceToHave: [
      { skillId: "docker", level: 1 },
      { skillId: "ci-cd", level: 1 },
    ],
  },
  {
    id: "est-04",
    title: "برنامج خريجين: تحليل البيانات",
    org: "نخيل الشرقية للاتصالات",
    city: "المنطقة الشرقية",
    area: "الدمام",
    type: "graduate-program",
    trackId: "data-analyst",
    deadline: "2027-03-15",
    workMode: "حضوري",
    duration: "12 شهرًا",
    forStatus: GRAD,
    summary: "تحليل سلوك المشتركين وبناء تقارير الإدارة ضمن برنامج تطوير منظّم.",
    requirements: [
      { skillId: "sql", level: 2 },
      { skillId: "excel", level: 2 },
      { skillId: "powerbi", level: 2 },
      { skillId: "statistics", level: 1 },
      { skillId: "communication", level: 1 },
    ],
    niceToHave: [{ skillId: "python", level: 1 }],
  },
  {
    id: "est-05",
    title: "مهندس DevOps مبتدئ",
    org: "سحابة الدمام للحلول التقنية",
    city: "المنطقة الشرقية",
    area: "الدمام",
    type: "job",
    trackId: "backend",
    deadline: "2027-02-25",
    workMode: "هجين",
    forStatus: BOTH,
    summary: "أتمتة النشر وإدارة الحاويات لخدمات العملاء على السحابة.",
    requirements: [
      { skillId: "linux", level: 2 },
      { skillId: "docker", level: 2 },
      { skillId: "ci-cd", level: 2 },
      { skillId: "bash", level: 2 },
      { skillId: "aws", level: 1 },
    ],
    niceToHave: [
      { skillId: "kubernetes", level: 1 },
      { skillId: "python", level: 1 },
    ],
  },
  {
    id: "est-06",
    title: "متدرب تطوير واجهات",
    org: "استوديو مدى الرقمي",
    city: "المنطقة الشرقية",
    area: "الخبر",
    type: "internship",
    trackId: "frontend",
    deadline: "2027-02-08",
    workMode: "حضوري",
    duration: "3 أشهر",
    forStatus: STUDENT,
    summary: "تحويل تصاميم مواقع العملاء إلى صفحات متجاوبة مع فريق صغير.",
    requirements: [
      { skillId: "html-css", level: 2 },
      { skillId: "javascript", level: 1 },
      { skillId: "react", level: 1 },
      { skillId: "git", level: 1 },
    ],
    niceToHave: [{ skillId: "communication", level: 1 }],
  },
];

export const OPPORTUNITY_BY_ID: Record<string, OpportunityListing> = Object.fromEntries(OPPORTUNITIES.map((o) => [o.id, o]));
