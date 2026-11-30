// وكيل الملف المهني: يقرأ السيرة الذاتية وGitHub والإدخال اليدوي،
// ويخرج مهارات منظّمة مع مستوى كل مهارة ومصدر الدليل عليها.

import "server-only";
import { z } from "zod";
import { extractText, getDocumentProxy } from "unpdf";
import { callStructured, withFallback } from "@/lib/ai/claude";
import type { GithubSummary } from "@/lib/github";
import { SKILLS, SKILL_BY_ID, detectSkills, findSkill } from "@/lib/data/skills";
import type {
  Certificate,
  EvidenceSource,
  Experience,
  Level,
  Project,
  ProfileExtraction,
  SkillEntry,
} from "@/lib/types";

export interface ManualInput {
  skills: { name: string; level: Level }[];
  notes: string;
}

export interface ProfileInput {
  cv?: { fileName: string; bytes: Uint8Array };
  github?: GithubSummary;
  manual?: ManualInput;
}

let seq = 0;
const id = (p: string) => `${p}-${Date.now().toString(36)}-${++seq}`;

// ───────────── دمج المهارات من عدة مصادر ─────────────

class SkillBag {
  private map = new Map<string, SkillEntry>();

  add(skillId: string, level: Level, source: EvidenceSource) {
    const def = SKILL_BY_ID[skillId];
    if (!def) return;
    const existing = this.map.get(skillId);
    if (existing) {
      existing.level = Math.max(existing.level, level) as Level;
      if (!existing.sources.includes(source)) existing.sources.push(source);
    } else {
      this.map.set(skillId, { id: skillId, name: def.name, category: def.category, level, sources: [source] });
    }
  }

  list(): SkillEntry[] {
    return [...this.map.values()].sort((a, b) => b.level - a.level || a.name.localeCompare(b.name, "ar"));
  }
}

// ───────────── المنطق المحلي ─────────────

async function pdfToText(bytes: Uint8Array): Promise<string> {
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const { text } = await extractText(pdf, { mergePages: true });
  return text;
}

function countMentions(text: string, skillId: string): number {
  const def = SKILL_BY_ID[skillId];
  const lower = text.toLowerCase();
  return def.aliases.reduce((acc, a) => acc + (lower.split(a).length - 1), 0);
}

const HEADINGS: Record<"projects" | "certs" | "experience" | "other", RegExp> = {
  projects: /^(projects?|personal projects|academic projects|المشاريع|مشاريع|مشاريعي)$/i,
  certs: /^(certificates?|certifications?|licenses?( & certifications)?|courses|الشهادات|شهادات|الدورات)$/i,
  experience: /^(experience|work experience|internships?|employment|الخبرات|الخبرة|الخبرات العملية|التدريب)$/i,
  other: /^(skills|technical skills|education|summary|profile|about|languages|contact|interests|references|المهارات|التعليم|نبذة|اللغات|التواصل|الاهتمامات)$/i,
};

type Section = keyof typeof HEADINGS | "none";

/** يقسم السيرة إلى أقسام حسب العناوين المعروفة */
function sections(text: string): { section: Section; line: string }[] {
  let current: Section = "none";
  const out: { section: Section; line: string }[] = [];
  for (const raw of text.split(/\r?\n|•|\u2022/)) {
    const line = raw.trim().replace(/[:：]$/, "");
    if (!line) continue;
    const heading = (Object.keys(HEADINGS) as (keyof typeof HEADINGS)[]).find((k) => HEADINGS[k].test(line));
    if (heading) {
      current = heading;
      continue;
    }
    out.push({ section: current, line });
  }
  return out;
}

const usable = (l: string) => l.length >= 8 && l.length <= 160;

function linesMatching(text: string, re: RegExp): string[] {
  return text
    .split(/\r?\n|•|·|\u2022/)
    .map((l) => l.trim())
    .filter((l) => usable(l) && re.test(l));
}

function githubLevel(repoCount: number): Level {
  if (repoCount >= 4) return 3;
  if (repoCount >= 2) return 2;
  return 1;
}

function fromGithub(gh: GithubSummary, bag: SkillBag, projects: Project[]) {
  // اللغات: عدد المستودعات بكل لغة يحدد المستوى
  for (const def of SKILLS) {
    const count = (def.githubLanguages ?? []).reduce((acc, l) => acc + (gh.languages[l] ?? 0), 0);
    if (count > 0) bag.add(def.id, githubLevel(count), "github");
  }
  // الموضوعات والوصف
  for (const repo of gh.repos) {
    const text = `${repo.name.replace(/[-_]/g, " ")} ${repo.description ?? ""} ${repo.topics.join(" ")}`;
    for (const s of detectSkills(text)) bag.add(s, 1, "github");
    for (const def of SKILLS) if (def.githubTopics?.some((t) => repo.topics.includes(t))) bag.add(def.id, 2, "github");
  }
  if (gh.repos.length > 0) bag.add("git", gh.repos.length >= 5 ? 3 : 2, "github");

  // أبرز المستودعات تُحسب مشاريع عملية
  const ranked = [...gh.repos]
    .filter((r) => r.description || r.topics.length)
    .sort((a, b) => b.stars - a.stars || b.pushedAt.localeCompare(a.pushedAt))
    .slice(0, 6);
  for (const r of ranked) {
    const skills = new Set(detectSkills(`${r.name} ${r.description ?? ""} ${r.topics.join(" ")}`));
    for (const def of SKILLS) if (r.language && def.githubLanguages?.includes(r.language)) skills.add(def.id);
    projects.push({ id: id("prj"), title: r.name, description: r.description ?? undefined, skills: [...skills], url: r.url, source: "github" });
  }
}

function fromCvText(text: string, bag: SkillBag, projects: Project[], certificates: Certificate[], experiences: Experience[]) {
  for (const s of detectSkills(text)) bag.add(s, countMentions(text, s) >= 3 ? 2 : 1, "cv");

  const lines = sections(text);
  const inline = /^(project|مشروع)\s*[:\-–]\s*/i;
  const projectLines = lines.filter((l) => usable(l.line) && (l.section === "projects" || inline.test(l.line)));
  for (const { line } of projectLines.slice(0, 6)) {
    projects.push({ id: id("prj"), title: line.replace(inline, ""), skills: detectSkills(line), source: "cv" });
  }
  const certLines = lines.filter((l) => usable(l.line) && (l.section === "certs" || /(certificate|certified|certification|شهادة)/i.test(l.line)) && l.section !== "projects");
  for (const { line } of certLines.slice(0, 5)) {
    certificates.push({ id: id("crt"), title: line, skills: detectSkills(line), source: "cv" });
  }
  const expLines = lines.filter((l) => usable(l.line) && (l.section === "experience" || /(intern|trainee|متدرب|تدريب تعاوني)/i.test(l.line)) && l.section !== "projects");
  for (const { line } of expLines.slice(0, 4)) {
    const months = Number(line.match(/(\d+)\s*(months?|أشهر|شهر)/i)?.[1]);
    experiences.push({ title: line, months: Number.isFinite(months) && months > 0 ? months : 3 });
  }
}

function fromManual(manual: ManualInput, bag: SkillBag, projects: Project[]) {
  for (const s of manual.skills) {
    const def = findSkill(s.name);
    if (def) bag.add(def.id, s.level, "manual");
  }
  for (const s of detectSkills(manual.notes)) bag.add(s, 1, "manual");
  for (const line of linesMatching(manual.notes, /(project|مشروع)/i).slice(0, 5)) {
    projects.push({ id: id("prj"), title: line, skills: detectSkills(line), source: "manual" });
  }
}

async function analyzeLocally(input: ProfileInput): Promise<ProfileExtraction> {
  const bag = new SkillBag();
  const projects: Project[] = [];
  const certificates: Certificate[] = [];
  const experiences: Experience[] = [];
  const steps: string[] = [];

  if (input.cv) {
    try {
      fromCvText(await pdfToText(input.cv.bytes), bag, projects, certificates, experiences);
      steps.push("قراءة السيرة الذاتية");
    } catch {
      steps.push("تعذّرت قراءة ملف السيرة (تأكد أنه PDF نصي)");
    }
  }
  if (input.github) {
    fromGithub(input.github, bag, projects);
    steps.push(`قراءة مستودعات GitHub (${input.github.repos.length})`);
  }
  if (input.manual) {
    fromManual(input.manual, bag, projects);
    steps.push("قراءة الإدخال اليدوي");
  }
  steps.push("استخراج المهارات", "تقدير مستوى كل مهارة");

  return { skills: bag.list(), projects, certificates, experiences, steps, engine: "local" };
}

// ───────────── نسخة Claude ─────────────

const SKILL_IDS = SKILLS.map((s) => s.id) as [string, ...string[]];
const SOURCE = z.enum(["cv", "github", "manual"]);

const ExtractionSchema = z.object({
  skills: z.array(
    z.object({
      id: z.enum(SKILL_IDS),
      level: z.number().int().min(1).max(3),
      sources: z.array(SOURCE),
    }),
  ),
  projects: z.array(
    z.object({
      title: z.string(),
      description: z.string(),
      skills: z.array(z.enum(SKILL_IDS)),
      url: z.string().nullable(),
      source: SOURCE,
    }),
  ),
  certificates: z.array(
    z.object({ title: z.string(), issuer: z.string().nullable(), skills: z.array(z.enum(SKILL_IDS)), source: SOURCE }),
  ),
  experiences: z.array(z.object({ title: z.string(), org: z.string().nullable(), months: z.number().int().nullable() })),
});

const SYSTEM = `أنت "وكيل الملف المهني" في منصة سِكّة، تساعد طلاب الحاسب على معرفة مهاراتهم.
مهمتك: استخراج ملف مهني منظّم من مصادر الطالب (السيرة الذاتية، مستودعات GitHub، الإدخال اليدوي).

القواعد:
- استخدم معرّفات المهارات من القاموس المسموح فقط. تجاهل ما لا يقابله معرّف.
- المستوى: 1 مبتدئ (ذكرٌ عابر أو دورة)، 2 متوسط (استخدام في مشروع أو تدريب)، 3 متقدم (استخدام متكرر وعميق في عدة مشاريع أو خبرة عمل).
- لا تبالغ: إن كان الدليل ضعيفًا فاختر المستوى الأدنى. لا تخترع مهارات أو مشاريع أو شهادات غير موجودة في المصادر.
- sources لكل مهارة: المصادر التي ظهرت فيها فعلًا.
- اكتب عناوين المشاريع ووصفها بلغة المصدر، والوصف في جملة واحدة.
- months: مدة الخبرة بالأشهر إن ذُكرت، وإلا null.`;

async function analyzeWithClaude(input: ProfileInput): Promise<ProfileExtraction> {
  const content: import("@anthropic-ai/sdk").default.Beta.BetaContentBlockParam[] = [];
  const steps: string[] = [];

  if (input.cv) {
    content.push({
      type: "document",
      source: { type: "base64", media_type: "application/pdf", data: Buffer.from(input.cv.bytes).toString("base64") },
      title: input.cv.fileName,
    });
    steps.push("قراءة السيرة الذاتية");
  }
  const parts: string[] = [];
  parts.push(`قاموس المهارات المسموح (المعرّف: الاسم):\n${SKILLS.map((s) => `${s.id}: ${s.name}`).join("\n")}`);
  if (input.cv) parts.push("السيرة الذاتية مرفقة أعلاه (source = cv).");
  if (input.github) {
    const repos = input.github.repos.slice(0, 40).map((r) => ({
      name: r.name,
      description: r.description,
      language: r.language,
      topics: r.topics,
      stars: r.stars,
      url: r.url,
    }));
    parts.push(`مستودعات GitHub للمستخدم ${input.github.username} (source = github):\n${JSON.stringify(repos)}`);
    steps.push(`قراءة مستودعات GitHub (${input.github.repos.length})`);
  }
  if (input.manual) {
    parts.push(`الإدخال اليدوي (source = manual):\n${JSON.stringify(input.manual)}`);
    steps.push("قراءة الإدخال اليدوي");
  }
  parts.push("استخرج الملف المهني.");
  content.push({ type: "text", text: parts.join("\n\n") });

  const out = await callStructured({ system: SYSTEM, content, schema: ExtractionSchema, effort: "medium" });

  const bag = new SkillBag();
  for (const s of out.skills) for (const src of s.sources.length ? s.sources : (["cv"] as const)) bag.add(s.id, s.level as Level, src);
  // المستودعات دليل موثوق؛ ندمج تقدير GitHub المحلي حتى لا يغفل النموذج لغة ظاهرة
  const ghProjects: Project[] = [];
  if (input.github) fromGithub(input.github, bag, ghProjects);

  steps.push("استخراج المهارات", "تقدير مستوى كل مهارة");
  return {
    skills: bag.list(),
    projects: out.projects.map((p) => ({ id: id("prj"), title: p.title, description: p.description, skills: p.skills, url: p.url ?? undefined, source: p.source })),
    certificates: out.certificates.map((c) => ({ id: id("crt"), title: c.title, issuer: c.issuer ?? undefined, skills: c.skills, source: c.source })),
    experiences: out.experiences.map((e) => ({ title: e.title, org: e.org ?? undefined, months: e.months ?? undefined })),
    steps,
    engine: "claude",
  };
}

export function analyzeProfile(input: ProfileInput): Promise<ProfileExtraction> {
  return withFallback(() => analyzeWithClaude(input), () => analyzeLocally(input));
}
