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
const colors = ['#65e4ce','#85acff','#c0a0ff','#ffc878','#b2c6dd'];
const clean = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const metrics = [[projects.length,'Public projects'],[commits,'Commits across projects'],[sizes.size,'Languages']];
let x = 36;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="230" viewBox="0 0 960 230">
<rect width="960" height="230" rx="18" fill="#0d1e33"/>
<g font-family="Arial,sans-serif" fill="#cfdef2">
${metrics.map(([n,label],i)=>`<text x="${36+i*310}" y="55" font-size="36" font-weight="bold" fill="#f5f9ff">${n}</text><text x="${36+i*310}" y="82" font-size="18">${label}</text>`).join('\n')}
${top.map(([label,n],i)=>{
  const w = 888*n/total, start=x;
  x += w;
  return `<rect x="${start}" y="110" width="${w}" height="13" fill="${colors[i]}"/>
<text x="${36+i*180}" y="159" font-size="17" fill="${colors[i]}">${clean(label)} ${(100*n/total).toFixed(1)}%</text>`;
}).join('\n')}
<text x="36" y="202" font-size="15" fill="#a4b9d2">Code by bytes · Default branch commits by all authors · Excludes forks and profile repo</text>
</g></svg>\n`;
writeFileSync('assets/stats.svg',svg);
