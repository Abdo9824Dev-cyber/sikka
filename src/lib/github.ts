// قراءة المستودعات العامة لحساب GitHub (بدون صلاحيات خاصة).

import "server-only";

export interface RepoSummary {
  name: string;
  description: string | null;
  language: string | null;
  topics: string[];
  stars: number;
  url: string;
  pushedAt: string;
}

export interface GithubSummary {
  username: string;
  repos: RepoSummary[];
  /** عدد المستودعات لكل لغة */
  languages: Record<string, number>;
}

const USERNAME_RE = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

/** يقبل اسم المستخدم أو رابط الحساب أو @الاسم */
export function normalizeGithubUsername(input: string): string | null {
  const trimmed = input.trim().replace(/^@/, "");
  const fromUrl = trimmed.match(/github\.com\/([^/?#]+)/i)?.[1] ?? trimmed;
  return USERNAME_RE.test(fromUrl) ? fromUrl : null;
}

export async function fetchGithubSummary(username: string): Promise<GithubSummary> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "sikka-app",
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  const res = await fetch(
    `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=pushed&type=owner`,
    { headers, signal: AbortSignal.timeout(15_000) },
  );
  if (res.status === 404) throw new Error("لم نجد حساب GitHub بهذا الاسم");
  if (!res.ok) throw new Error(`تعذّر قراءة GitHub (${res.status})`);

  const data = (await res.json()) as Array<{
    name: string;
    description: string | null;
    language: string | null;
    topics?: string[];
    stargazers_count: number;
    html_url: string;
    pushed_at: string;
    fork: boolean;
  }>;

  const repos: RepoSummary[] = data
    .filter((r) => !r.fork)
    .map((r) => ({
      name: r.name,
      description: r.description,
      language: r.language,
      topics: r.topics ?? [],
      stars: r.stargazers_count,
      url: r.html_url,
      pushedAt: r.pushed_at,
    }));

  const languages: Record<string, number> = {};
  for (const r of repos) if (r.language) languages[r.language] = (languages[r.language] ?? 0) + 1;

  return { username, repos, languages };
}
