// المسارات المهنية ومتطلباتها. كل مسار له مهارات أساسية (50% من المؤشر) ومفضّلة (20%).

import type { Level } from "../types";

export interface Requirement {
  id: string;
  level: Level;
}

export interface ProjectIdea {
  title: string;
  description: string;
  skills: string[];
  hours: number;
}

export interface Track {
  id: string;
  name: string;
  summary: string;
  core: Requirement[];
  preferred: Requirement[];
  /** عدد المشاريع العملية المتوقعة لمسار جاهز */
  projectsExpected: number;
  projectIdeas: ProjectIdea[];
  certificate: { title: string; skills: string[]; hours: number; url?: string };
}

export const TRACKS: Track[] = [
  {
    id: "data-engineer",
    name: "مهندس بيانات",
    summary: "يبني خطوط البيانات وقواعدها ويجهّزها للتحليل.",
    core: [
      { id: "python", level: 3 },
      { id: "sql", level: 3 },
      { id: "data-modeling", level: 2 },
      { id: "etl", level: 2 },
      { id: "git", level: 2 },
    ],
    preferred: [
      { id: "aws", level: 2 },
      { id: "spark", level: 2 },
      { id: "docker", level: 2 },
      { id: "linux", level: 2 },
      { id: "kafka", level: 1 },
    ],
    projectsExpected: 2,
    projectIdeas: [
      {
        title: "قاعدة بيانات لمتجر إلكتروني",
        description: "صمّم قاعدة بيانات علائقية لمتجر صغير: جداول المنتجات والطلبات والعملاء، ثم اكتب 10 استعلامات تحليلية تشمل JOIN ودوال النوافذ.",
        skills: ["sql", "data-modeling"],
        hours: 6,
      },
      {
        title: "خط بيانات متكامل",
        description: "ابنِ خط ETL يسحب بيانات من API عامة يوميًا، ينظّفها بـ Python، ويحمّلها في قاعدة بيانات عبر Airflow.",
        skills: ["etl", "python", "sql"],
        hours: 12,
      },
    ],
    certificate: { title: "شهادة AWS Cloud Practitioner", skills: ["aws"], hours: 15, url: "https://aws.amazon.com/certification/certified-cloud-practitioner/" },
  },
  {
    id: "data-analyst",
    name: "محلل بيانات",
    summary: "يحوّل البيانات إلى رؤى وتقارير تساعد على اتخاذ القرار.",
    core: [
      { id: "sql", level: 2 },
      { id: "excel", level: 2 },
      { id: "statistics", level: 2 },
      { id: "powerbi", level: 2 },
      { id: "python", level: 2 },
    ],
    preferred: [
      { id: "pandas", level: 2 },
      { id: "data-viz", level: 2 },
      { id: "tableau", level: 1 },
      { id: "communication", level: 2 },
    ],
    projectsExpected: 2,
    projectIdeas: [
      {
        title: "لوحة مبيعات تفاعلية",
        description: "حلّل بيانات مبيعات مفتوحة وابنِ لوحة Power BI تعرض المؤشرات الرئيسية مع تقرير قصير بالتوصيات.",
        skills: ["powerbi", "excel", "data-viz"],
        hours: 8,
      },
      {
        title: "تحليل استكشافي بـ Python",
        description: "اختر مجموعة بيانات عامة، نظّفها بـ Pandas، وقدّم 5 أسئلة تحليلية مع إجاباتها ورسوماتها في Notebook منشور.",
        skills: ["python", "pandas", "statistics"],
        hours: 8,
      },
    ],
    certificate: { title: "شهادة Microsoft Power BI Data Analyst (PL-300)", skills: ["powerbi"], hours: 20, url: "https://learn.microsoft.com/credentials/certifications/data-analyst-associate/" },
  },
  {
    id: "backend",
    name: "مطوّر خلفيات",
    summary: "يبني الخوادم وواجهات API وقواعد البيانات خلف التطبيقات.",
    core: [
      { id: "rest-api", level: 2 },
      { id: "sql", level: 2 },
      { id: "git", level: 2 },
      { id: "nodejs", level: 2 },
      { id: "testing", level: 2 },
    ],
    preferred: [
      { id: "docker", level: 2 },
      { id: "linux", level: 2 },
      { id: "nosql", level: 1 },
      { id: "ci-cd", level: 1 },
      { id: "aws", level: 1 },
    ],
    projectsExpected: 2,
    projectIdeas: [
      {
        title: "واجهة API لإدارة المهام",
        description: "ابنِ REST API بمصادقة المستخدمين وقاعدة بيانات SQL، مع اختبارات آلية وتوثيق للنقاط.",
        skills: ["rest-api", "nodejs", "sql", "testing"],
        hours: 12,
      },
      {
        title: "نشر الخدمة بالحاويات",
        description: "ضع خدمتك في Docker وأضف خط CI يشغّل الاختبارات عند كل دفع إلى GitHub.",
        skills: ["docker", "ci-cd", "git"],
        hours: 6,
      },
    ],
    certificate: { title: "شهادة AWS Cloud Practitioner", skills: ["aws"], hours: 15, url: "https://aws.amazon.com/certification/certified-cloud-practitioner/" },
  },
  {
    id: "frontend",
    name: "مطوّر واجهات",
    summary: "يبني واجهات الويب التفاعلية وتجربة المستخدم.",
    core: [
      { id: "html-css", level: 3 },
      { id: "javascript", level: 3 },
      { id: "react", level: 2 },
      { id: "git", level: 2 },
    ],
    preferred: [
      { id: "typescript", level: 2 },
      { id: "testing", level: 1 },
      { id: "rest-api", level: 1 },
      { id: "communication", level: 2 },
    ],
    projectsExpected: 2,
    projectIdeas: [
      {
        title: "تطبيق ويب متجاوب",
        description: "ابنِ تطبيق React متجاوبًا يعرض بيانات من API عامة مع بحث وتصفية، وانشره على الإنترنت.",
        skills: ["react", "javascript", "html-css", "rest-api"],
        hours: 12,
      },
      {
        title: "مكتبة مكوّنات صغيرة",
        description: "صمّم 6 مكوّنات قابلة لإعادة الاستخدام بـ TypeScript مع اختبارات ودعم الاتجاه من اليمين لليسار.",
        skills: ["typescript", "react", "testing"],
        hours: 8,
      },
    ],
    certificate: { title: "شهادة Meta Front-End Developer", skills: ["react", "javascript"], hours: 25, url: "https://www.coursera.org/professional-certificates/meta-front-end-developer" },
  },
  {
    id: "ml-engineer",
    name: "مهندس تعلّم آلة",
    summary: "يبني نماذج الذكاء الاصطناعي ويجهّزها للاستخدام الفعلي.",
    core: [
      { id: "python", level: 3 },
      { id: "ml", level: 2 },
      { id: "statistics", level: 2 },
      { id: "pandas", level: 2 },
      { id: "git", level: 2 },
    ],
    preferred: [
      { id: "deep-learning", level: 2 },
      { id: "sql", level: 2 },
      { id: "nlp", level: 1 },
      { id: "mlops", level: 1 },
      { id: "docker", level: 1 },
    ],
    projectsExpected: 2,
    projectIdeas: [
      {
        title: "نموذج تنبؤ من البداية للنهاية",
        description: "ابنِ نموذج تصنيف على بيانات حقيقية: تنظيف، هندسة خصائص، مقارنة نماذج، وتقرير بالنتائج.",
        skills: ["ml", "pandas", "python", "statistics"],
        hours: 10,
      },
      {
        title: "نشر نموذج كخدمة",
        description: "غلّف نموذجك بواجهة API وضعه في Docker مع تتبّع التجارب في MLflow.",
        skills: ["mlops", "docker", "rest-api"],
        hours: 8,
      },
    ],
    certificate: { title: "شهادة TensorFlow Developer أو ما يعادلها", skills: ["deep-learning"], hours: 25 },
  },
  {
    id: "cybersecurity",
    name: "محلل أمن سيبراني",
    summary: "يراقب الأنظمة ويكتشف التهديدات ويستجيب لها.",
    core: [
      { id: "networking", level: 2 },
      { id: "security-fundamentals", level: 2 },
      { id: "linux", level: 2 },
      { id: "siem", level: 2 },
    ],
    preferred: [
      { id: "python", level: 2 },
      { id: "pentest", level: 1 },
      { id: "bash", level: 1 },
      { id: "communication", level: 2 },
    ],
    projectsExpected: 2,
    projectIdeas: [
      {
        title: "مختبر مراقبة منزلي",
        description: "جهّز مختبرًا بـ Wazuh أو Splunk المجاني، ولّد أحداثًا مشبوهة، واكتب تقرير تحقيق قصيرًا.",
        skills: ["siem", "linux", "security-fundamentals"],
        hours: 10,
      },
      {
        title: "حلول تحديات CTF موثّقة",
        description: "حلّ 5 تحديات CTF للمبتدئين ووثّق طريقتك في مستودع منشور.",
        skills: ["pentest", "networking", "linux"],
        hours: 10,
      },
    ],
    certificate: { title: "شهادة CompTIA Security+", skills: ["security-fundamentals", "networking"], hours: 30, url: "https://www.comptia.org/certifications/security" },
  },
];

export const TRACK_BY_ID: Record<string, Track> = Object.fromEntries(TRACKS.map((t) => [t.id, t]));
