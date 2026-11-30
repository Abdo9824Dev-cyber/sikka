// وكيل الفرص — لم يُبنَ بعد، ومتروك لعضو الفريق الثاني.
//
// المطلوب منه في الإصدار الأول (حسب ملف التصميم):
//   1. قراءة قائمة الفرص التي يُدخلها الفريق يدويًا (تدريب تعاوني، وظيفة، برنامج خريجين).
//   2. حساب نسبة التطابق بين ملف الطالب ومتطلبات كل فرصة، مع سبب الاقتراح.
//   3. تحليل إعلان خارجي يلصقه الطالب (نص أو رابط) وإظهار الفجوات وإضافتها للخطة.
//
// العقد المقترح أدناه حتى يتصل بالمساعد الذكي وصفحة «الفرص» دون تغيير بقية التطبيق.
// يمكن الاستفادة من computeReadiness في src/lib/readiness.ts ومن callStructured في src/lib/ai/claude.ts.

import type { Profile } from "@/lib/types";

export interface Opportunity {
  id: string;
  title: string;
  org: string;
  city: string | "عن بُعد";
  type: "internship" | "job" | "graduate-program";
  deadline: string;
  url?: string;
  requirements: { skillId: string; level: 1 | 2 | 3 }[];
}

export interface OpportunityMatch {
  opportunity: Opportunity;
  /** نسبة التطابق 0–100 */
  match: number;
  missing: string[];
  why: string;
}

export interface ExternalAdAnalysis {
  match: number;
  gaps: string[];
  summary: string;
}

export class NotImplementedYet extends Error {
  constructor() {
    super("وكيل الفرص قيد التطوير");
  }
}

/** TODO(وكيل الفرص): ترتيب الفرص حسب تطابقها مع ملف الطالب */
export async function matchOpportunities(_profile: Profile): Promise<OpportunityMatch[]> {
  throw new NotImplementedYet();
}

/** TODO(وكيل الفرص): تحليل إعلان وظيفة خارجي */
export async function analyzeExternalAd(_profile: Profile, _adText: string): Promise<ExternalAdAnalysis> {
  throw new NotImplementedYet();
}

export const OPPORTUNITIES_AGENT_READY = false;
