// قاموس المهارات: الاسم المعروض، التصنيف، والكلمات التي تدل عليها في السيرة أو GitHub.

export interface SkillDef {
  id: string;
  name: string;
  category: string;
  /** أنماط (بأحرف صغيرة) تدل على المهارة */
  aliases: string[];
  /** لغات GitHub التي تدل على المهارة */
  githubLanguages?: string[];
  /** مواضيع GitHub (topics) التي تدل على المهارة */
  githubTopics?: string[];
}

export const CATEGORIES = {
  lang: "لغات البرمجة",
  data: "البيانات",
  tools: "أدوات",
  web: "تطوير الويب",
  ai: "الذكاء الاصطناعي",
  cloud: "السحابة",
  security: "الأمن السيبراني",
  soft: "مهارات شخصية",
} as const;

const C = CATEGORIES;

export const SKILLS: SkillDef[] = [
  // لغات البرمجة
  { id: "python", name: "Python", category: C.lang, aliases: ["python", "بايثون"], githubLanguages: ["Python", "Jupyter Notebook"] },
  { id: "sql", name: "SQL", category: C.lang, aliases: ["sql", "postgres", "postgresql", "mysql", "sqlite", "t-sql", "pl/sql", "قواعد البيانات", "قاعدة بيانات"], githubLanguages: ["PLpgSQL", "TSQL", "PLSQL"] },
  { id: "java", name: "Java", category: C.lang, aliases: ["java", "جافا"], githubLanguages: ["Java"] },
  { id: "javascript", name: "JavaScript", category: C.lang, aliases: ["javascript", "js", "جافاسكربت", "جافا سكربت"], githubLanguages: ["JavaScript"] },
  { id: "typescript", name: "TypeScript", category: C.lang, aliases: ["typescript", "ts"], githubLanguages: ["TypeScript"] },
  { id: "cpp", name: "C++", category: C.lang, aliases: ["c++", "cpp"], githubLanguages: ["C++"] },
  { id: "csharp", name: "C#", category: C.lang, aliases: ["c#", "csharp", ".net", "dotnet"], githubLanguages: ["C#"] },
  { id: "go", name: "Go", category: C.lang, aliases: ["golang", "go lang"], githubLanguages: ["Go"] },
  { id: "bash", name: "Bash", category: C.lang, aliases: ["bash", "shell scripting", "shell"], githubLanguages: ["Shell"] },

  // البيانات
  { id: "pandas", name: "Pandas", category: C.data, aliases: ["pandas"], githubTopics: ["pandas"] },
  { id: "numpy", name: "NumPy", category: C.data, aliases: ["numpy"], githubTopics: ["numpy"] },
  { id: "statistics", name: "الإحصاء", category: C.data, aliases: ["statistics", "statistical", "الإحصاء", "إحصاء", "احصاء"] },
  { id: "excel", name: "Excel", category: C.data, aliases: ["excel", "إكسل", "اكسل"] },
  { id: "powerbi", name: "Power BI", category: C.data, aliases: ["power bi", "powerbi"], githubTopics: ["powerbi"] },
  { id: "tableau", name: "Tableau", category: C.data, aliases: ["tableau"] },
  { id: "data-viz", name: "تصوير البيانات", category: C.data, aliases: ["data visualization", "matplotlib", "seaborn", "plotly", "تصوير البيانات", "visualization"], githubTopics: ["data-visualization", "matplotlib"] },
  { id: "data-modeling", name: "نمذجة البيانات", category: C.data, aliases: ["data modeling", "data modelling", "erd", "star schema", "normalization", "نمذجة البيانات"] },
  { id: "etl", name: "Airflow وخطوط ETL", category: C.data, aliases: ["airflow", "etl", "elt", "data pipeline", "خطوط البيانات", "dbt"], githubTopics: ["airflow", "etl", "data-pipeline", "dbt"] },
  { id: "spark", name: "Apache Spark", category: C.data, aliases: ["spark", "pyspark", "databricks"], githubTopics: ["spark", "pyspark"] },
  { id: "kafka", name: "Kafka", category: C.data, aliases: ["kafka", "streaming data"], githubTopics: ["kafka"] },
  { id: "nosql", name: "NoSQL", category: C.data, aliases: ["mongodb", "nosql", "redis", "cassandra", "firebase"], githubTopics: ["mongodb", "redis"] },

  // أدوات
  { id: "git", name: "Git", category: C.tools, aliases: ["git", "github", "gitlab"] },
  { id: "linux", name: "Linux", category: C.tools, aliases: ["linux", "ubuntu", "لينكس"] },
  { id: "docker", name: "Docker", category: C.tools, aliases: ["docker", "container", "containers"], githubLanguages: ["Dockerfile"], githubTopics: ["docker"] },
  { id: "kubernetes", name: "Kubernetes", category: C.tools, aliases: ["kubernetes", "k8s"], githubTopics: ["kubernetes"] },
  { id: "ci-cd", name: "CI/CD", category: C.tools, aliases: ["ci/cd", "github actions", "jenkins", "gitlab ci"], githubTopics: ["github-actions", "ci"] },
  { id: "testing", name: "الاختبار الآلي", category: C.tools, aliases: ["unit test", "testing", "jest", "pytest", "junit", "اختبار"], githubTopics: ["testing"] },

  // الويب
  { id: "html-css", name: "HTML و CSS", category: C.web, aliases: ["html", "css", "tailwind", "sass"], githubLanguages: ["HTML", "CSS", "SCSS"] },
  { id: "react", name: "React", category: C.web, aliases: ["react", "react.js", "reactjs", "next.js", "nextjs"], githubTopics: ["react", "nextjs"] },
  { id: "nodejs", name: "Node.js", category: C.web, aliases: ["node.js", "nodejs", "express", "nestjs"], githubTopics: ["nodejs", "express"] },
  { id: "python-web", name: "Django / Flask / FastAPI", category: C.web, aliases: ["django", "flask", "fastapi"], githubTopics: ["django", "flask", "fastapi"] },
  { id: "spring", name: "Spring Boot", category: C.web, aliases: ["spring", "spring boot"], githubTopics: ["spring-boot"] },
  { id: "rest-api", name: "REST APIs", category: C.web, aliases: ["rest api", "restful", "api", "apis", "graphql"], githubTopics: ["api", "rest-api"] },

  // الذكاء الاصطناعي
  { id: "ml", name: "تعلّم الآلة", category: C.ai, aliases: ["machine learning", "scikit-learn", "sklearn", "تعلم الآلة", "تعلّم الآلة", "xgboost"], githubTopics: ["machine-learning", "scikit-learn"] },
  { id: "deep-learning", name: "التعلّم العميق", category: C.ai, aliases: ["deep learning", "tensorflow", "pytorch", "keras", "neural network", "التعلم العميق"], githubTopics: ["deep-learning", "pytorch", "tensorflow"] },
  { id: "nlp", name: "معالجة اللغات الطبيعية", category: C.ai, aliases: ["nlp", "natural language", "transformers", "llm", "معالجة اللغات"], githubTopics: ["nlp", "llm", "transformers"] },
  { id: "mlops", name: "MLOps", category: C.ai, aliases: ["mlops", "mlflow", "model deployment"], githubTopics: ["mlops", "mlflow"] },

  // السحابة
  { id: "aws", name: "AWS للبيانات", category: C.cloud, aliases: ["aws", "amazon web services", "s3", "ec2", "redshift", "glue"], githubTopics: ["aws"] },
  { id: "azure", name: "Azure", category: C.cloud, aliases: ["azure"], githubTopics: ["azure"] },
  { id: "gcp", name: "Google Cloud", category: C.cloud, aliases: ["gcp", "google cloud", "bigquery"], githubTopics: ["gcp", "bigquery"] },

  // الأمن
  { id: "networking", name: "الشبكات", category: C.security, aliases: ["networking", "tcp/ip", "ccna", "الشبكات", "شبكات"] },
  { id: "security-fundamentals", name: "أساسيات أمن المعلومات", category: C.security, aliases: ["security", "cybersecurity", "أمن المعلومات", "الأمن السيبراني", "owasp"], githubTopics: ["security", "cybersecurity"] },
  { id: "pentest", name: "اختبار الاختراق", category: C.security, aliases: ["penetration testing", "pentest", "burp", "metasploit", "kali", "ctf", "اختبار الاختراق"], githubTopics: ["pentesting", "ctf"] },
  { id: "siem", name: "SIEM والمراقبة", category: C.security, aliases: ["siem", "splunk", "soc", "wazuh", "elk"], githubTopics: ["siem", "splunk"] },

  // مهارات شخصية
  { id: "communication", name: "التواصل والعمل الجماعي", category: C.soft, aliases: ["communication", "teamwork", "team work", "التواصل", "العمل الجماعي", "عمل جماعي"] },
  { id: "problem-solving", name: "حل المشكلات", category: C.soft, aliases: ["problem solving", "حل المشكلات", "leetcode", "competitive programming"] },
];

export const SKILL_BY_ID: Record<string, SkillDef> = Object.fromEntries(SKILLS.map((s) => [s.id, s]));

export function skillName(id: string): string {
  return SKILL_BY_ID[id]?.name ?? id;
}

export const LEVEL_LABEL: Record<1 | 2 | 3, string> = { 1: "مبتدئ", 2: "متوسط", 3: "متقدم" };

/** يبحث عن مهارة في القاموس بالاسم أو بأحد الأسماء البديلة */
export function findSkill(text: string): SkillDef | undefined {
  const t = text.trim().toLowerCase();
  return SKILLS.find((s) => s.id === t || s.name.toLowerCase() === t || s.aliases.includes(t));
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
}

/** يجد كل المهارات المذكورة في نص (سيرة، وصف مشروع…) */
export function detectSkills(text: string): string[] {
  const lower = ` ${text.toLowerCase()} `;
  const found: string[] = [];
  for (const s of SKILLS) {
    const hit = s.aliases.some((a) => {
      // حدود الكلمة: لا حرف لاتيني/رقم قبلها أو بعدها (تعمل مع العربية أيضًا)
      const re = new RegExp(`(^|[^a-z0-9+#])${escapeRe(a)}($|[^a-z0-9+#])`, "i");
      return re.test(lower);
    });
    if (hit) found.push(s.id);
  }
  return found;
}
