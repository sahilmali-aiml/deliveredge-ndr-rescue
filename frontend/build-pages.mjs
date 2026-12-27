import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Generate a fresh static site from the public asset allowlist only.
const dir = mkdtempSync(join(tmpdir(),'deliveredge-pages-'));
mkdirSync(join(dir,'src'));
writeFileSync(join(dir,'.nojekyll'),'');
for (const name of ['index.html','logo.svg','src/styles.css','src/main.js','src/cases.js','src/fixtures.js','src/exchange.js']) {
  let source = readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n');
  if (name === 'index.html') source = source.replaceAll('"/logo.svg"','"./logo.svg"')
    .replaceAll('"/src/','"./src/').replace('main.js"', 'main.js?v=5"').replace('styles.css"', 'styles.css?v=5"');
  if (name === 'src/main.js') source = source.replaceAll("'/cases","'#/cases")
    .replaceAll("location.pathname.split('/')","location.hash.slice(1).split('/')");
  if (name.endsWith('.js')) source = source.replaceAll("from './cases.js'", "from './cases.js?v=5'");
  writeFileSync(join(dir,name),source);
}
console.log(dir);
