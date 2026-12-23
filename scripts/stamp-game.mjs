// Browsers and Cloudflare may keep old copies of .js and .css files for hours. This gives every
// Backyard Battalion file link a version taken from the code itself, so a new page can never load
// yesterday's scripts. Run it after changing the game: node scripts/stamp-game.mjs
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';import {fileURLToPath,pathToFileURL} from 'node:url';
const game=path.join(path.dirname(fileURLToPath(import.meta.url)),'../games/backyard-battalion');
const bare=t=>t.replace(/(\.(?:js|css))\?v=\w+/g,'$1');
export function stamped(){
 const names=fs.readdirSync(game).filter(f=>/\.(js|css)$/.test(f)||f==='index.html').sort(),hash=createHash('sha256'),text=new Map(names.map(n=>[n,bare(fs.readFileSync(path.join(game,n),'utf8'))]));
 for(const [n,t] of text)hash.update(n+'\0'+t);const v=hash.digest('hex').slice(0,8),out=new Map();
 for(const [n,t] of text)out.set(n,n==='index.html'?t.replace(/((?:src|href)="[\w-]+\.(?:js|css))"/g,`$1?v=${v}"`):t.replace(/((?:from |import |new URL\()'\.\/[\w-]+\.js)'/g,`$1?v=${v}'`));
 return out;
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){let n=0;for(const [name,t] of stamped()){const f=path.join(game,name);if(fs.readFileSync(f,'utf8')!==t){fs.writeFileSync(f,t);n++;}}console.log(`Stamped ${n} files.`);}
