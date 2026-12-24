// Browsers and Cloudflare may keep old copies of scripts and models for hours. This gives every Gully
// Cricket file link a version taken from the files themselves, so a new page never loads yesterday's
// code. Run it after changing the game: node scripts/stamp-gully.mjs
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';import {fileURLToPath,pathToFileURL} from 'node:url';
const game=path.join(path.dirname(fileURLToPath(import.meta.url)),'../games/gully-cricket');
const bare=t=>t.replace(/(\.(?:js|css|bin))\?v=\w+/g,'$1');
export function stamped(){
 const names=['index.html',...fs.readdirSync(path.join(game,'src')).filter(f=>/\.(js|css)$/.test(f)&&!f.endsWith('.test.js')).map(f=>'src/'+f)].sort();
 const fixed=['vendor/three.js','public/assets/lane.bin','public/assets/players.bin'],hash=createHash('sha256'),text=new Map(names.map(n=>[n,bare(fs.readFileSync(path.join(game,n),'utf8'))]));
 for(const [n,t] of text)hash.update(n+'\0'+t);for(const n of fixed)hash.update(n).update(fs.readFileSync(path.join(game,n)));const v=hash.digest('hex').slice(0,8),out=new Map();
 for(const [n,t] of text)out.set(n,n==='index.html'?t.replace(/((?:src|href)="\.\/src\/[\w-]+\.(?:js|css))"/g,`$1?v=${v}"`):n.endsWith('.js')?t.replace(/((?:from |import |import\()'\.{1,2}\/[\w./-]+\.js)'/g,`$1?v=${v}'`).replace(/('\.\/public\/assets\/[\w-]+\.bin)'/g,`$1?v=${v}'`):t);
 return out;
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){let n=0;for(const [name,t] of stamped()){const f=path.join(game,name);if(fs.readFileSync(f,'utf8')!==t){fs.writeFileSync(f,t);n++;}}console.log(`Stamped ${n} files.`);}
