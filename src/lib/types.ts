// الأنواع المشتركة بين الواجهة والوكلاء.

/** مستوى المهارة: 1 مبتدئ، 2 متوسط، 3 متقدم */
export type Level = 1 | 2 | 3;

export type EvidenceSource = "cv" | "github" | "manual" | "project" | "certificate" | "task";

export interface SkillEntry {
  id: string;
  name: string;
  category: string;
  level: Level;
  sources: EvidenceSource[];
}

export interface Project {
  id: string;
  title: string;
  description?: string;
  skills: string[];
  url?: string;
  source: EvidenceSource;
}

export interface Certificate {
  id: string;
  title: string;
  issuer?: string;
  url?: string;
  skills: string[];
  source: EvidenceSource;
}

export interface Experience {
  title: string;
  org?: string;
  months?: number;
}

export interface Profile {
  name: string;
  email: string;
  university: string;
  major: string;
  gradYear: number;
  status: "student" | "graduate";
  seeking: "internship" | "job";
  github?: string;
  cvFileName?: string;
  skills: SkillEntry[];
  projects: Project[];
  certificates: Certificate[];
  experiences: Experience[];
  trackId?: string;
  weeklyHours: number;
}

/** ما يستخرجه وكيل الملف المهني من مصادر الطالب */
export interface ProfileExtraction {
  skills: SkillEntry[];
  projects: Project[];
  certificates: Certificate[];
  experiences: Experience[];
  steps: string[];
  engine: Engine;
}

export interface TrackMatch {
  trackId: string;
  name: string;
  match: number;
}

export type Band = "start" | "onway" | "almost" | "ready";

export interface Gap {
  skillId: string;
  name: string;
  /** مستوى الطالب الحالي (0–100) */
  current: number;
  /** المستوى المطلوب للمسار (0–100) */
  target: number;
  priority: "core" | "preferred";
  /** كم نقطة يرتفع المؤشر إذا سُدّت الفجوة */
  impact: number;
  why: string;
}

export interface Readiness {
  trackId: string;
  score: number;
  band: Band;
  components: {
    core: number;
    preferred: number;
    projects: number;
    certs: number;
  };
  gaps: Gap[];
}

export type TaskType = "course" | "resource" | "project" | "certificate";

export interface TaskGrants {
  skills?: { id: string; level: Level }[];
  project?: { title: string; skills: string[] };
  certificate?: { title: string; skills: string[] };
}

export interface PlanTask {
  id: string;
  type: TaskType;
  title: string;
  description: string;
  hours: number;
  skillIds: string[];
  grants: TaskGrants;
  /** أثر الإنجاز على المؤشر بالنقاط */
  impact: number;
  why: string;
  url?: string;
  status: "todo" | "done";
  evidence?: string;
  verifiedNote?: string;
}

export interface Station {
  id: string;
  title: string;
  tasks: PlanTask[];
}

export interface Plan {
  trackId: string;
  weeklyHours: number;
  stations: Station[];
  createdAt: string;
  engine: Engine;
}

export interface Verification {
  verified: boolean;
  note: string;
  engine: Engine;
}

/** من شغّل الوكيل: Claude أو المنطق المحلي */
export type Engine = "claude" | "local";

/** تعديل يقترحه المساعد ولا يُطبَّق إلا بعد موافقة الطالب */
export type Proposal =
  | { kind: "set_weekly_hours"; hours: number; summary: string[] }
  | { kind: "add_gap_to_plan"; skillId: string; summary: string[] }
  | { kind: "set_skill_level"; skillId: string; level: Level; summary: string[] }
  | { kind: "rebuild_plan"; summary: string[] };

export interface AssistantReply {
  agent: "profile" | "readiness" | "learning" | "opportunities" | "master";
  text: string;
  proposal?: Proposal;
  engine: Engine;
}

export interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  agent?: AssistantReply["agent"];
  proposal?: Proposal;
  proposalState?: "pending" | "accepted" | "declined";
}
