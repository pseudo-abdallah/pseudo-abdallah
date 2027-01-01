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
  ['whoami', 'Abdallah Abdelmonem Ibrahim / Computer Engineering / AI / Cybersecurity'],
  ['cat awards.txt', 'Best Robust Model Award — Gulf Bank Datathon 2026'],
  ['ls projects/', 'LayerOps/   StellarVision-AI/   AstroLearn/'],
  ['cat security/interests.txt', 'Defensive security / Network monitoring / Alert triage'],
  ['cat security/signals.txt', 'Failed login bursts / New devices / Unusual outbound traffic'],
  ['github-stats --public --no-forks',
    `${projects.length} public projects   |   ${commits} commits across projects   |   ${sizes.size} languages`],
  ['github-stats --languages --by-bytes', langs.join('  ·  ')],
  ['decrypt mission.enc', 'Build intelligent systems. Secure what matters.', 1400]
];
const prompt = '<tspan fill="#ff526e" font-weight="bold">pseudo-abdallah</tspan><tspan fill="#a0adbf">:~$ </tspan>';
const rows = [], animations = [];
const cell = 12, commandX = 30 + 'pseudo-abdallah:~$ '.length * cell;
const keyMs = 55, pauseMs = 350, responseMs = 230, nextMs = 360;
const cycle = lines.reduce((t,[cmd,,effect=0]) => t + pauseMs + cmd.length*keyMs + responseMs + nextMs + effect, 6000);
const at = ms => (100*ms/cycle).toFixed(5) + '%';
let time = 0;
let y = 81;
// Every reveal uses the same clock so later lines disappear together at restart.
function reveal(content, ms) {
  if (!ms) return content;
  const id = 'show' + ms;
  animations.push(`@keyframes ${id} { 0% { opacity:0 } ${at(ms)},100% { opacity:1 } }`);
  return `<g style="animation-name:${id}">${content}</g>`;
}
for (const [command,result,effect=0] of lines) {
  const start = time + pauseMs, end = start + command.length*keyMs;
  const output = end + responseMs, width = command.length * cell;
  const id = 'type' + start;
  // A stepped cover hides the remaining characters and carries the cursor.
  animations.push(`@keyframes ${id} {
    0%,${at(start)} { transform:translateX(0); animation-timing-function:steps(${command.length},end) }
    ${at(end)} { transform:translateX(${width}px); opacity:1; animation-timing-function:step-end }
    ${at(output)},100% { transform:translateX(${width}px); opacity:0 }
  }`);
  rows.push(reveal(`<text x="30" y="${y}" textLength="${commandX-30}" lengthAdjust="spacingAndGlyphs">${prompt}</text>
<text x="${commandX}" y="${y}" fill="#f4f7fc" textLength="${width}" lengthAdjust="spacingAndGlyphs">${escape(command)}</text>
<g class="cover" style="animation-name:${id}">
  <rect x="${commandX}" y="${y-21}" width="${width+2}" height="27" fill="#090e17"/>
  <rect x="${commandX}" y="${y-17}" width="11" height="21" fill="#4be3ef"/>
</g>`, time));
  y += 30;
  if (effect) {
    // Decorative frames use deterministic symbols so the weekly build is stable.
    const symbols = '01#%9A7F+*X3';
    const frames = 14;
    for (let i=0; i<frames; i++) {
      const cut = Math.floor(result.length*i/frames);
      const tail = [...result.slice(cut)].map((c,j) =>
        c===' ' ? c : symbols[(j*7+i*3+j*i)%symbols.length]).join('');
      const from = at(output + effect*i/frames), to = at(output + effect*(i+1)/frames);
      animations.push(`@keyframes mix${i} { 0% {opacity:0} ${from} {opacity:1} ${to},100% {opacity:0} }`);
      rows.push(`<g class="mix" aria-hidden="true" style="animation-name:mix${i}"><text x="30" y="${y}" fill="#4be3ef">${escape(result.slice(0,cut))}<tspan fill="#a0adbf">${tail}</tspan></text></g>`);
    }
  }
  const outputLines = [];
  const words = result.split(' ');
  let part = '';
  for (const word of words) {
    if (part.length + word.length > 77) {
      outputLines.push(part);
      part = '';
    }
    part += (part ? ' ' : '') + word;
  }
  outputLines.push(part);
  rows.push(reveal(outputLines.map((line,i) =>
    `<text x="30" y="${y+i*28}" fill="#4be3ef">${escape(line)}</text>`).join('\n'), output + effect));
  y += 43 + (outputLines.length-1)*28;
  time = output + effect + nextMs;
}
rows.push(reveal(`<text x="30" y="${y}" fill="#4be3ef">${prompt}<tspan class="cursor">█</tspan></text>`,time));
y += 28;
const height = y + 34;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1040 ${height}" width="1040" height="${height}" role="img" aria-labelledby="title details">
<title id="title">Cybersecurity interests and GitHub stats</title>
<desc id="details">${escape(lines.map(line=>line[1]).join('. '))}</desc>
<style>
  text { font-family: Consolas, "DejaVu Sans Mono", monospace; font-size: 20px; white-space: pre; }
  .cover, .mix { display:none }
  @media (prefers-reduced-motion: no-preference) {
    .session g { animation-duration:${cycle}ms; animation-iteration-count:infinite; animation-timing-function:step-end }
    .cover, .mix { display:inline }
    .cursor { animation: pulse 1.05s step-end infinite }
  }
  ${animations.join('\n  ')}
  @keyframes pulse { 50% { opacity: 0 } }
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
