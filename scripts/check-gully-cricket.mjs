import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import zlib from 'node:zlib';import {spawnSync} from 'node:child_process';import {stamped} from './stamp-gully.mjs';
const root=process.cwd(),game=path.join(root,'games/gully-cricket'),read=f=>fs.readFileSync(path.join(game,f),'utf8');
const html=read('index.html'),scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];
assert.ok(scripts.length&&scripts.every(m=>m[1].includes('src=')&&!m[2].trim()),'No inline scripts');assert.ok(!/<style\b|\sstyle=|\son\w+=/.test(html),'No inline styles or handlers');
const headers=fs.readFileSync('_headers','utf8'),scope=headers.split('/games/gully-cricket/*')[1]?.split(/\n\/|\n#/)[0];assert.ok(scope,'Scoped game policy');
for(const rule of["script-src 'self';","style-src 'self';","connect-src 'self';","font-src 'self';","img-src 'self' data: blob:;"])assert.ok(scope.includes(rule),rule);assert.ok(!/unsafe-|sha256-/.test(scope),'Nothing looser than same-origin files');
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(d=>d.isDirectory()?walk(path.join(dir,d.name)):[path.join(dir,d.name)]);}
const clean=f=>f.replace(/\?v=\w+$/,'');
for(const file of walk(path.join(game,'src')).filter(f=>f.endsWith('.js'))){
 const code=fs.readFileSync(file,'utf8');assert.equal(spawnSync(process.execPath,['--check',file]).status,0,`${file} syntax`);
 for(const [,dep]of code.matchAll(/(?:from\s+|import\s+|import\()['"]([^'"]+)['"]/g)){if(dep.startsWith('node:')){assert.ok(file.endsWith('.test.js'),`${file}: ${dep}`);continue;}assert.ok(dep.startsWith('.'),`${file}: ${dep}`);assert.ok(fs.existsSync(path.resolve(path.dirname(file),clean(dep))),`${file}: ${dep}`);}
 if(!file.endsWith('.test.js'))assert.ok(!/innerHTML[^;]*\sstyle="/.test(code),`${file}: inline style blocked by the policy`);
}
for(const [,asset]of html.matchAll(/(?:src|href)="([^"#]+)"/g)){if(asset.startsWith('http'))throw Error('Unexpected network asset '+asset);assert.ok(fs.existsSync(path.resolve(game,clean(asset))),asset);}
for(const [,font]of read('src/style.css').matchAll(/url\((\.[^)]+)\)/g))assert.ok(fs.existsSync(path.resolve(game,'src',font)),font);
const lane=zlib.inflateSync(fs.readFileSync(path.join(game,'public/assets/lane.bin'))),people=zlib.inflateSync(fs.readFileSync(path.join(game,'public/assets/players.bin')));
assert.ok(JSON.parse(lane.subarray(4,4+lane.readUInt32LE(0))).groups.length>30);assert.equal(people.subarray(0,4).toString(),'glTF');assert.equal(people.readUInt32LE(8),people.length);
for(const [name,text]of stamped())assert.equal(read(name),text,`${name} is out of date: run node scripts/stamp-gully.mjs`);
for(const unwanted of['node_modules','dist','.git','vendor/package','public/assets/environment.glb'])assert.ok(!fs.existsSync(path.join(game,unwanted)),`No duplicate/generated ${unwanted}`);
for(const needed of['vendor/THREE-LICENSE.txt','fonts/FREDOKA-LICENSE.txt','fonts/NUNITO-LICENSE.txt','Blender/create_players.py','Blender/export_lane.py'])assert.ok(fs.existsSync(path.join(game,needed)),needed);
const sent=['index.html',...walk(path.join(game,'src')).filter(f=>!f.endsWith('.test.js')).map(f=>path.relative(game,f)),'vendor/three.js','public/assets/lane.bin','public/assets/players.bin','fonts/fredoka.woff2','fonts/nunito.woff2'].reduce((n,f)=>{const b=fs.readFileSync(path.join(game,f));return n+(/\.(js|css|html)$/.test(f)?zlib.gzipSync(b).length:b.length);},0);assert.ok(sent<2.4e6,`Download is ${(sent/1e6).toFixed(2)} MB`);
assert.ok(fs.readFileSync('index.html','utf8').includes('href="/games/gully-cricket/"'));assert.ok(fs.readFileSync('sitemap.xml','utf8').includes('https://shubhambadola.com/games/gully-cricket/'));
console.log(`Gully Cricket source, assets, versions, portfolio links and scoped policy verified. Download: ${(sent/1e6).toFixed(2)} MB.`);
