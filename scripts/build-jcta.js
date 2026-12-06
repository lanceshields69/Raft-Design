#!/usr/bin/env node
// Keeps the Japanese inquiry form identical on every page that carries it.
// The form lives once in content/ja/jcta-form.html. Each page holds a <!--jcta:start-->...<!--jcta:end-->
// block; this script rewrites that block from the shared file, filling in the page's subject and source.
//   node scripts/build-jcta.js           write the pages
//   node scripts/build-jcta.js --check   exit 1 if any page is out of date
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const tpl = fs.readFileSync(path.join(root, 'content/ja/jcta-form.html'), 'utf8').trimEnd();
const PAGES = [
  { file: 'ja/projects/trident-rubber/index.html', subject: 'New inquiry from Raft Design: Trident case study (JA)', source: '/ja/projects/trident-rubber/' },
  { file: 'ja/studio/index.html', subject: 'New inquiry from Raft Design: Studio page (JA)', source: '/ja/studio/' },
  { file: 'ja/offerings/index.html', subject: 'New inquiry from Raft Design: Services page (JA)', source: '/ja/offerings/' },
];
const check = process.argv.includes('--check');
let stale = 0;
for (const p of PAGES) {
  const fp = path.join(root, p.file);
  const src = fs.readFileSync(fp, 'utf8');
  const re = /([ \t]*)<!--jcta:start-->[\s\S]*?<!--jcta:end-->/;
  if (!re.test(src)) { console.error('no jcta markers in ' + p.file); process.exit(1); }
  const body = tpl.replace('{{SUBJECT}}', p.subject).replace('{{SOURCE}}', p.source)
    .split('\n').map(l => l ? '    ' + l : l).join('\n');
  const out = src.replace(re, () => '    <!--jcta:start-->\n' + body + '\n    <!--jcta:end-->');
  if (out !== src) { stale++; if (!check) fs.writeFileSync(fp, out); console.log((check ? 'out of date: ' : 'updated: ') + p.file); }
}
if (check && stale) process.exit(1);
if (!stale) console.log('all forms up to date');
