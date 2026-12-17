// Collects a small "snapshot" of a public repo for the sharks to judge.
const API = "https://api.github.com";

async function gh(path, raw = false) {
  const headers = {
    "User-Agent": "roast-arena",
    Accept: raw ? "application/vnd.github.raw+json" : "application/vnd.github+json",
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(API + path, { headers });
  if (res.status === 404) throw new Error("Not found. Is the repo public and the link correct?");
  if (res.status === 403 || res.status === 429) throw new Error("GitHub rate limit hit. Wait a while or add GITHUB_TOKEN.");
  if (!res.ok) throw new Error(`GitHub error ${res.status}`);
  return raw ? res.text() : res.json();
}

export function parseRepoUrl(url) {
  const m = String(url).trim().match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:[\/?#].*)?$/i);
  if (!m) throw new Error("Enter a link like https://github.com/owner/repo");
  return { owner: m[1], repo: m[2] };
}

const CODE = /\.(js|jsx|ts|tsx|py|java|c|cpp|go|rs|php|rb|html|css|ipynb)$/i;
const SKIP = /(node_modules|dist\/|build\/|vendor\/|\.min\.|lock)/i;

export async function getSnapshot(url) {
  const { owner, repo } = parseRepoUrl(url);
  const base = `/repos/${owner}/${repo}`;
  const info = await gh(base);
  if (info.private) throw new Error("Only public repos are allowed.");
  const { tree } = await gh(`${base}/git/trees/${encodeURIComponent(info.default_branch)}?recursive=1`);
  const files = tree.filter((f) => f.type === "blob" && !SKIP.test(f.path));

  // README first, then the 5 biggest reasonably sized code files.
  const readme = files.find((f) => /^readme(\.md)?$/i.test(f.path));
  const code = files
    .filter((f) => CODE.test(f.path) && f.size < 60000)
    .sort((a, b) => b.size - a.size)
    .slice(0, 5);

  const samples = await Promise.all(
    [readme, ...code].filter(Boolean).map(async (f) => {
      const path = f.path.split("/").map(encodeURIComponent).join("/");
      const text = await gh(`${base}/contents/${path}`, true);
      return `--- ${f.path} ---\n${text.slice(0, 4000)}`;
    })
  );

  return {
    name: info.full_name,
    description: info.description || "No description",
    language: info.language || "Unknown",
    stars: info.stargazers_count,
    fileList: files.slice(0, 150).map((f) => f.path),
    samples: samples.join("\n\n"),
  };
}
