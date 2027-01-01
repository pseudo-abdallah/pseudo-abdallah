import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';

const query = `query {
  user(login:"pseudo-abdallah") {
    repositories(first:100, privacy:PUBLIC, ownerAffiliations:OWNER, isFork:false) {
      pageInfo { hasNextPage }
      nodes {
        name
        defaultBranchRef { target { ... on Commit { history { totalCount } } } }
        languages(first:100) { edges { size node { name } } }
      }
    }
  }
}`;
const {data} = JSON.parse(execFileSync('gh', ['api','graphql','-f','query='+query]));
const repos = data.user.repositories;
if (repos.pageInfo.hasNextPage) throw Error('Paginate the repository query before updating.');
const projects = repos.nodes.filter(r => r.name !== 'pseudo-abdallah');
const sizes = new Map();
let commits = 0;
for (const project of projects) {
  commits += project.defaultBranchRef?.target.history.totalCount ?? 0;
  for (const {size,node} of project.languages.edges)
    sizes.set(node.name,(sizes.get(node.name) ?? 0) + size);
}
const total = [...sizes.values()].reduce((a,b)=>a+b,0);
if (!total || !commits) throw Error('Missing public project data');
const top = [...sizes].sort((a,b)=>b[1]-a[1]).slice(0,4);
if (sizes.size>4) top.push(['Other',total-top.reduce((sum,[,n])=>sum+n,0)]);
const escape = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const langs = top.map(([name,bytes]) => name + ' ' + (100*bytes/total).toFixed(1) + '%');
const lines = [
  ['cat security/interests.txt', 'Defensive security / Network monitoring / Alert triage'],
  ['cat security/signals.txt', 'Failed login bursts / New devices / Unusual outbound traffic'],
  ['github-stats --public --no-forks',
    `${projects.length} public projects   |   ${commits} commits across projects   |   ${sizes.size} languages`],
  ['github-stats --languages --by-bytes', langs.join('  ·  ')]
];
const prompt = '<tspan fill="#ff526e" font-weight="bold">pseudo-abdallah@github</tspan><tspan fill="#a0adbf">:~$ </tspan>';
const rows = [];
let y = 81;
function row(content, color, gap) {
  rows.push(`<text x="30" y="${y}" fill="${color}" style="animation-delay:${(rows.length*.46).toFixed(2)}s">${content}</text>`);
  y += gap;
}
for (const [command,result] of lines) {
  row(prompt + escape(command), '#f4f7fc', 30);
  const words = result.split(' ');
  let part = '';
  for (const word of words) {
    if (part.length + word.length > 77) {
      row(escape(part), '#4be3ef', 28);
      part = '';
    }
    part += (part ? ' ' : '') + word;
  }
  row(escape(part), '#4be3ef', 43);
}
row(prompt + '<tspan class="cursor">█</tspan>', '#4be3ef', 28);
const height = y + 34;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1040 ${height}" width="1040" height="${height}" role="img" aria-labelledby="title details">
<title id="title">Cybersecurity interests and GitHub stats</title>
<desc id="details">${escape(lines.map(line=>line[1]).join('. '))}</desc>
<style>
  text { font-family: Consolas, "DejaVu Sans Mono", monospace; font-size: 20px; white-space: pre; }
  .session text { animation: reveal .14s ease-out backwards; }
  .cursor { animation: pulse 1.05s step-end infinite; }
  @keyframes reveal { from { opacity: 0 } to { opacity: 1 } }
  @keyframes pulse { 50% { opacity: 0 } }
  @media (prefers-reduced-motion: reduce) { .session text, .cursor { animation: none } }
</style>
<rect x="1" y="1" width="1038" height="${height-2}" rx="14" fill="#090e17" stroke="#344254" stroke-width="2"/>
<path d="M1 44H1039" stroke="#344254"/>
<circle cx="26" cy="23" r="7" fill="#ff526e"/>
<circle cx="50" cy="23" r="7" fill="#ffc35a"/>
<circle cx="74" cy="23" r="7" fill="#4be3ef"/>
<text x="520" y="29" text-anchor="middle" fill="#b5c3d7" style="font-size:16px">~/profile  —  cybersecurity &amp; GitHub stats</text>
<g class="session" xml:space="preserve">
${rows.join('\n')}
</g>
<text x="30" y="${height-20}" fill="#9bacc3" style="font-size:15px">Default branch commits by all authors · Excludes forks and the profile repository</text>
</svg>\n`;
writeFileSync('assets/stats.svg',svg);
