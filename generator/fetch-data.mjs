// Fetches the live numbers the pixel images are drawn from, and the Holopin board. Writes data.json and holopin.png.
import fs from 'node:fs';

const LOGIN = process.env.PROFILE_LOGIN || 'Lagmator22';
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
if (!TOKEN) throw new Error('GITHUB_TOKEN is required');

async function gql(query, variables = {}) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${TOKEN}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-pixel-generator' },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors) throw new Error(JSON.stringify(json.errors));
  return json.data;
}

const data = await gql(`
query($login: String!, $q1: String!, $q2: String!) {
  user(login: $login) {
    login
    followers { totalCount }
    contributionsCollection {
      totalCommitContributions
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount contributionLevel weekday } }
      }
    }
    repositoriesContributedTo(first: 1, contributionTypes: [COMMIT, PULL_REQUEST, ISSUE]) { totalCount }
    repositories(ownerAffiliations: OWNER, isFork: false, first: 100, privacy: PUBLIC) {
      nodes { stargazerCount languages(first: 10, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name } } } }
    }
  }
  mergedElsewhere: search(query: $q1, type: ISSUE) { issueCount }
  mergedAll: search(query: $q2, type: ISSUE) { issueCount }
}`, { login: LOGIN, q1: `author:${LOGIN} is:pr is:merged -user:${LOGIN}`, q2: `author:${LOGIN} is:pr is:merged` });

const u = data.user;
const langBytes = {};
let stars = 0;
for (const r of u.repositories.nodes) {
  stars += r.stargazerCount;
  for (const e of r.languages.edges) langBytes[e.node.name] = (langBytes[e.node.name] || 0) + e.size;
}
const total = Object.values(langBytes).reduce((a, b) => a + b, 0) || 1;
const languages = Object.entries(langBytes).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, bytes]) => ({ name, pct: bytes / total * 100 }));

const out = {
  generatedAt: new Date().toISOString(),
  login: u.login,
  calendar: {
    total: u.contributionsCollection.contributionCalendar.totalContributions,
    weeks: u.contributionsCollection.contributionCalendar.weeks.map(w => w.contributionDays.map(d => ({ date: d.date, count: d.contributionCount, level: d.contributionLevel, weekday: d.weekday }))),
  },
  stats: {
    commitsThisYear: u.contributionsCollection.totalCommitContributions,
    prsMergedElsewhere: data.mergedElsewhere.issueCount,
    prsMergedTotal: data.mergedAll.issueCount,
    reposContributedTo: u.repositoriesContributedTo.totalCount,
    stars,
    followers: u.followers.totalCount,
  },
  languages,
};
fs.writeFileSync(new URL('./data.json', import.meta.url), JSON.stringify(out));

// the real Holopin board, in its own colours
const hol = await fetch(`https://holopin.me/${LOGIN.toLowerCase()}`);
if (hol.ok && (hol.headers.get('content-type') || '').startsWith('image/')) {
  fs.writeFileSync(new URL('./holopin.png', import.meta.url), Buffer.from(await hol.arrayBuffer()));
} else console.warn('holopin fetch failed, keeping the previous image if any');
console.log(JSON.stringify({ total: out.calendar.total, weeks: out.calendar.weeks.length, stats: out.stats, languages }, null, 1));
