export type AnalysisResult = {
  name: string;
  fullName: string;
  htmlUrl: string;
  language: string;
  pushedAt: string;
  stars: number;
  forks: number;
  openIssues: number;
  contributors: number;
  goodFirstIssues: number;
  hasReadme: boolean;
  lastCommitMessage: string;
  issueNote: string;
  docsNote: string;
  summary: string;
};

export const demoAnalysis: AnalysisResult = {
  name: "old-but-gold",
  fullName: "example-labs/old-but-gold",
  htmlUrl: "https://github.com",
  language: "TypeScript",
  pushedAt: "2024-08-16T12:00:00Z",
  stars: 328,
  forks: 42,
  openIssues: 7,
  contributors: 18,
  goodFirstIssues: 2,
  hasReadme: true,
  lastCommitMessage: "Latest change: refine installation notes",
  issueNote: "A handful are still awaiting a response.",
  docsNote: "There is a written path to understand and run the project.",
  summary: "A quiet codebase with clear entry points for a patient explorer.",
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

function repositoryPath(input: string) {
  const cleaned = input.trim()
    .replace(/^https?:\/\/(www\.)?github\.com\//, "")
    .replace(/^github\.com\//, "")
    .replace(/\/$/, "");
  const pieces = cleaned.split("/").filter(Boolean);
  return pieces.length >= 2 ? `${pieces[0]}/${pieces[1]}` : null;
}

function summaryFor(openIssues: number, contributors: number, hasReadme: boolean) {
  if (hasReadme && openIssues > 0 && contributors > 1) return "A quiet codebase with clear entry points for a patient explorer.";
  if (hasReadme && contributors > 1) return "A documented project with a visible community footprint.";
  if (openIssues > 0) return "There are open conversations worth reading before you contribute.";
  return "The public record is limited, so a closer human look is especially valuable.";
}

async function github(path: string) {
  const response = await fetch(`https://api.github.com${path}`, {
    headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
  });
  return response;
}

export async function analyzeGithubRepository(input: string): Promise<AnalysisResult> {
  const repo = repositoryPath(input);
  if (!repo) throw new Error("Enter a repository as owner/name or a GitHub URL.");

  const [repoResponse, commitsResponse, contributorsResponse, readmeResponse, goodFirstResponse] = await Promise.all([
    github(`/repos/${repo}`),
    github(`/repos/${repo}/commits?per_page=1`),
    github(`/repos/${repo}/contributors?per_page=100&anon=1`),
    github(`/repos/${repo}/readme`),
    github(`/repos/${repo}/issues?state=open&labels=good%20first%20issue&per_page=100`),
  ]);

  if (!repoResponse.ok) {
    if (repoResponse.status === 404) throw new Error("That public repository could not be found.");
    if (repoResponse.status === 403) throw new Error("GitHub's public API limit has been reached. Please try again shortly.");
    throw new Error("GitHub could not provide repository data right now.");
  }

  const data = await repoResponse.json() as GithubRepo;
  const commits = commitsResponse.ok ? await commitsResponse.json() as GithubCommit[] : [];
  const contributors = contributorsResponse.ok ? await contributorsResponse.json() as unknown[] : [];
  const goodFirst = goodFirstResponse.ok ? await goodFirstResponse.json() as Array<{ pull_request?: unknown }> : [];
  const goodFirstIssues = goodFirst.filter((issue) => !issue.pull_request).length;
  const hasReadme = readmeResponse.ok;

  return {
    name: data.name,
    fullName: data.full_name,
    htmlUrl: data.html_url,
    language: data.language || "Repository",
    pushedAt: data.pushed_at,
    stars: data.stargazers_count,
    forks: data.forks_count,
    openIssues: data.open_issues_count,
    contributors: contributors.length,
    goodFirstIssues,
    hasReadme,
    lastCommitMessage: commits[0]?.commit?.message?.split("\n")[0]
      ? `Latest change: ${commits[0].commit.message.split("\n")[0]}`
      : "Latest recorded repository push",
    issueNote: data.open_issues_count
      ? "GitHub's current open-item count may also include pull requests."
      : "No open issue threads were returned at this time.",
    docsNote: hasReadme
      ? "There is a written path to understand and run the project."
      : "Look through the source and project metadata for the intended path in.",
    summary: summaryFor(data.open_issues_count, contributors.length, hasReadme),
  };
}
