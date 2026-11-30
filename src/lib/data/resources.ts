// مصادر التعلّم لكل مهارة. يختار منها وكيل التعلّم عند بناء الخطة.

import type { TaskType } from "../types";

export interface Resource {
  title: string;
  type: Extract<TaskType, "course" | "resource">;
  hours: number;
  url?: string;
}

export const RESOURCES: Record<string, Resource[]> = {
  python: [{ title: "دورة Python for Everybody", type: "course", hours: 10, url: "https://www.py4e.com/" }],
  sql: [
    { title: "دورة SQL المتقدّم (SQLBolt)", type: "course", hours: 8, url: "https://sqlbolt.com/" },
    { title: "دليل دوال النوافذ في PostgreSQL", type: "resource", hours: 3, url: "https://www.postgresql.org/docs/current/tutorial-window.html" },
  ],
  "data-modeling": [{ title: "دليل نمذجة البيانات (Star Schema)", type: "resource", hours: 3, url: "https://learn.microsoft.com/power-bi/guidance/star-schema" }],
  etl: [{ title: "دورة Airflow وخطوط ETL", type: "course", hours: 10, url: "https://airflow.apache.org/docs/apache-airflow/stable/tutorial/fundamentals.html" }],
  git: [{ title: "كتاب Pro Git (الفصول 1–3)", type: "resource", hours: 4, url: "https://git-scm.com/book/en/v2" }],
  aws: [{ title: "دورة AWS Cloud Practitioner Essentials", type: "course", hours: 8, url: "https://skillbuilder.aws/" }],
  spark: [{ title: "دليل البدء السريع في Spark", type: "resource", hours: 5, url: "https://spark.apache.org/docs/latest/quick-start.html" }],
  docker: [{ title: "دليل البدء مع Docker", type: "resource", hours: 4, url: "https://docs.docker.com/get-started/" }],
  linux: [{ title: "رحلة Linux Journey", type: "course", hours: 6, url: "https://linuxjourney.com/" }],
  kafka: [{ title: "دليل البدء السريع في Kafka", type: "resource", hours: 3, url: "https://kafka.apache.org/quickstart" }],
  excel: [{ title: "تدريب Excel من Microsoft", type: "course", hours: 5, url: "https://support.microsoft.com/excel" }],
  statistics: [{ title: "دورة الإحصاء والاحتمالات (Khan Academy)", type: "course", hours: 10, url: "https://www.khanacademy.org/math/statistics-probability" }],
  powerbi: [{ title: "مسار Power BI على Microsoft Learn", type: "course", hours: 8, url: "https://learn.microsoft.com/training/powerplatform/power-bi" }],
  pandas: [{ title: "دليل البدء في Pandas", type: "resource", hours: 4, url: "https://pandas.pydata.org/docs/getting_started/index.html" }],
  "data-viz": [{ title: "دروس Matplotlib", type: "resource", hours: 3, url: "https://matplotlib.org/stable/tutorials/index.html" }],
  tableau: [{ title: "تدريب Tableau المجاني", type: "course", hours: 5, url: "https://www.tableau.com/learn/training" }],
  "rest-api": [{ title: "دليل تصميم REST APIs", type: "resource", hours: 3, url: "https://developer.mozilla.org/docs/Glossary/REST" }],
  nodejs: [{ title: "تعلّم Node.js من الموقع الرسمي", type: "course", hours: 8, url: "https://nodejs.org/en/learn" }],
  testing: [{ title: "أساسيات الاختبار الآلي", type: "resource", hours: 4, url: "https://jestjs.io/docs/getting-started" }],
  nosql: [{ title: "جامعة MongoDB المجانية", type: "course", hours: 5, url: "https://learn.mongodb.com/" }],
  "ci-cd": [{ title: "دليل GitHub Actions", type: "resource", hours: 3, url: "https://docs.github.com/actions" }],
  "html-css": [{ title: "تعلّم HTML و CSS على MDN", type: "course", hours: 10, url: "https://developer.mozilla.org/docs/Learn" }],
  javascript: [{ title: "الدليل الحديث لـ JavaScript", type: "course", hours: 12, url: "https://javascript.info/" }],
  react: [{ title: "تعلّم React من الموقع الرسمي", type: "course", hours: 10, url: "https://react.dev/learn" }],
  typescript: [{ title: "دليل TypeScript الرسمي", type: "resource", hours: 6, url: "https://www.typescriptlang.org/docs/handbook/intro.html" }],
  ml: [{ title: "دروس scikit-learn", type: "course", hours: 10, url: "https://scikit-learn.org/stable/tutorial/index.html" }],
  "deep-learning": [{ title: "دورة fast.ai العملية", type: "course", hours: 15, url: "https://course.fast.ai/" }],
  nlp: [{ title: "دورة Hugging Face لمعالجة اللغات", type: "course", hours: 10, url: "https://huggingface.co/learn" }],
  mlops: [{ title: "دليل MLflow", type: "resource", hours: 4, url: "https://mlflow.org/docs/latest/index.html" }],
  networking: [{ title: "أساسيات الشبكات (Cisco NetAcad)", type: "course", hours: 10, url: "https://www.netacad.com/" }],
  "security-fundamentals": [{ title: "مسار Pre Security على TryHackMe", type: "course", hours: 10, url: "https://tryhackme.com/" }],
  siem: [{ title: "تدريب Splunk المجاني", type: "course", hours: 6, url: "https://www.splunk.com/en_us/training.html" }],
  pentest: [{ title: "تحديات PicoCTF", type: "resource", hours: 6, url: "https://picoctf.org/" }],
  bash: [{ title: "دليل Bash للمبتدئين", type: "resource", hours: 3, url: "https://www.gnu.org/software/bash/manual/" }],
  communication: [{ title: "عرض مشروعك في 5 دقائق أمام زملائك", type: "resource", hours: 2 }],
  "problem-solving": [{ title: "حلّ 20 مسألة على LeetCode", type: "resource", hours: 8, url: "https://leetcode.com/" }],
};

/** مصدر عام عند عدم وجود مصدر محدد للمهارة */
export function resourcesFor(skillId: string, skillName: string): Resource[] {
  return RESOURCES[skillId] ?? [{ title: `دليل تعلّم ${skillName}`, type: "resource", hours: 4 }];
}
