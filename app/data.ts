export type AnalysisResult = {
  name: string;
  fullName: string;
  htmlUrl: string;
  language: string;
  pushedAt: string;
  stars: number;
  forks: number;
  openItems: number;
  contributors: number | null;
  contributorsTruncated: boolean;
  goodFirstIssues: number | null;
  goodFirstIssuesTruncated: boolean;
  documentation: "present" | "missing" | "unavailable";
  lastCommitMessage: string;
  issueNote: string;
  docsNote: string;
  summary: string;
};

type GithubRepo = {
  name: string;
  full_name: string;
  html_url: string;
  language: string | null;
  pushed_at: string;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
};

type GithubCommit = { commit?: { message?: string } };

type SignalResult<T> =
  | { status: "available"; data: T; hasNextPage: boolean }
  | { status: "missing" }
  | { status: "unavailable" };

function repositoryPath(input: string) {
  const cleaned = input.trim();
  if (!cleaned) return null;

  try {
    const url = new URL(cleaned.startsWith("github.com/") ? `https://${cleaned}` : cleaned);
    if (url.hostname !== "github.com" && url.hostname !== "www.github.com") return null;
    const [owner, repository] = url.pathname.split("/").filter(Boolean);
    return owner && repository ? `${owner}/${repository}` : null;
  } catch {
    const [owner, repository] = cleaned.split("/").filter(Boolean);
    return owner && repository ? `${owner}/${repository}` : null;
  }
}

function summaryFor(openItems: number, contributors: number | null, documentation: AnalysisResult["documentation"]) {
  if (documentation === "present" && openItems > 0 && (contributors ?? 0) > 1) return "A quiet codebase with clear entry points for a patient explorer.";
  if (documentation === "present" && (contributors ?? 0) > 1) return "A documented project with a visible community footprint.";
  if (openItems > 0) return "There are open conversations worth reading before you contribute.";
  return "The public record is limited, so a closer human look is especially valuable.";
}

async function github(path: string) {
  return fetch(`https://api.github.com${path}`, {
    headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
  });
}

async function fetchSignal<T>(path: string): Promise<SignalResult<T>> {
  try {
    const response = await github(path);
    if (response.status === 404) return { status: "missing" };
    if (!response.ok) return { status: "unavailable" };
    return {
      status: "available",
      data: await response.json() as T,
      hasNextPage: response.headers.get("link")?.includes('rel="next"') ?? false,
    };
  } catch {
    return { status: "unavailable" };
  }
}

export async function analyzeGithubRepository(input: string): Promise<AnalysisResult> {
  const repo = repositoryPath(input);
  if (!repo) throw new Error("Enter a repository as owner/name or a GitHub URL.");

  let repoResponse: Response;
  try {
    repoResponse = await github(`/repos/${repo}`);
  } catch {
    throw new Error("Network trouble prevented this analysis. Please try again.");
  }

  if (!repoResponse.ok) {
    if (repoResponse.status === 404) throw new Error("That public repository could not be found.");
    if (repoResponse.status === 403) throw new Error("GitHub's public API limit has been reached. Please try again shortly.");
    throw new Error("GitHub could not provide repository data right now.");
  }

  const data = await repoResponse.json() as GithubRepo;
  const [commitsResult, contributorsResult, readmeResult, goodFirstResult] = await Promise.all([
    fetchSignal<GithubCommit[]>(`/repos/${repo}/commits?per_page=1`),
    fetchSignal<unknown[]>(`/repos/${repo}/contributors?per_page=100&anon=1`),
    fetchSignal<unknown>(`/repos/${repo}/readme`),
    fetchSignal<Array<{ pull_request?: unknown }>>(`/repos/${repo}/issues?state=open&labels=good%20first%20issue&per_page=100`),
  ]);

  const commits = commitsResult.status === "available" ? commitsResult.data : [];
  const contributors = contributorsResult.status === "available" ? contributorsResult.data.length : null;
  const contributorsTruncated = contributorsResult.status === "available" && contributorsResult.hasNextPage;
  const goodFirstIssues = goodFirstResult.status === "available"
    ? goodFirstResult.data.filter((issue) => !issue.pull_request).length
    : null;
  const goodFirstIssuesTruncated = goodFirstResult.status === "available" && goodFirstResult.hasNextPage;
  const documentation: AnalysisResult["documentation"] = readmeResult.status === "available"
    ? "present"
    : readmeResult.status === "missing" ? "missing" : "unavailable";

  return {
    name: data.name,
    fullName: data.full_name,
    htmlUrl: data.html_url,
    language: data.language || "Repository",
    pushedAt: data.pushed_at,
    stars: data.stargazers_count,
    forks: data.forks_count,
    openItems: data.open_issues_count,
    contributors,
    contributorsTruncated,
    goodFirstIssues,
    goodFirstIssuesTruncated,
    documentation,
    lastCommitMessage: commits[0]?.commit?.message?.split("\n")[0]
      ? `Latest change: ${commits[0].commit.message.split("\n")[0]}`
      : "Latest recorded repository push",
    issueNote: data.open_issues_count
      ? "GitHub's open-item count includes both issues and pull requests."
      : "No open issue threads were returned at this time.",
    docsNote: documentation === "present"
      ? "There is a written path to understand and run the project."
      : documentation === "missing"
        ? "Look through the source and project metadata for the intended path in."
        : "GitHub did not return documentation data for this report.",
    summary: summaryFor(data.open_issues_count, contributors, documentation),
  };
}
