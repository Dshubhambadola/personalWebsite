import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import zlib from 'node:zlib';import {spawnSync} from 'node:child_process';import {stamped} from './stamp-load-shedding.mjs';
const root=process.cwd(),game=path.join(root,'games/load-shedding'),read=f=>fs.readFileSync(path.join(game,f),'utf8'),clean=f=>f.replace(/\?v=\w+$/,'');
const html=read('index.html'),scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];
assert.ok(scripts.length&&scripts.every(m=>m[1].includes('src=')&&!m[2].trim()),'No inline scripts');assert.ok(!/<style\b|\sstyle=|\son\w+=/.test(html),'No inline styles or handlers');
for(const [,asset]of html.matchAll(/(?:src|href)="(\.\/[^"#]+)"/g))assert.ok(fs.existsSync(path.resolve(game,clean(asset))),asset);
for(const [,url]of html.matchAll(/(?:src|href)="(https?:[^"]+)"/g))assert.ok(/^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|shubhambadola\.com)/.test(url),'Unexpected network asset '+url);
const headers=fs.readFileSync(path.join(root,'_headers'),'utf8'),scope=headers.split('/games/load-shedding/*')[1]?.split(/\n\/|\n#/)[0];assert.ok(scope,'Scoped game policy');
for(const rule of["default-src 'none';","script-src 'self';","style-src 'self' https://fonts.googleapis.com;","connect-src 'self' wss://nights.shubhambadola.com;","frame-ancestors 'none';",'! Permissions-Policy','microphone=(self)','camera=()'])assert.ok(scope.includes(rule),rule);assert.ok(!/unsafe-|\*/.test(scope),'Nothing loose in the policy');
assert.ok(headers.split('/games/')[0].includes('microphone=()'),'The microphone stays off everywhere else');
// The rules are shared with the server, so they may not touch the page, the network or the clock.
for(const file of[...fs.readdirSync(path.join(game,'src')).map(f=>'src/'+f),...fs.readdirSync(path.join(game,'src/shared')).map(f=>'src/shared/'+f)].filter(f=>f.endsWith('.js'))){
 const code=read(file),dir=path.dirname(path.join(game,file));assert.equal(spawnSync(process.execPath,['--check',path.join(game,file)]).status,0,`${file} syntax`);
 for(const [,dep]of code.matchAll(/(?:from\s+|import\s+)['"]([^'"]+)['"]/g)){assert.ok(dep.startsWith('.'),`${file}: ${dep}`);assert.ok(fs.existsSync(path.resolve(dir,clean(dep))),`${file}: ${dep}`);if(file.includes('/shared/'))assert.ok(dep.startsWith('./'),`${file} reaches outside shared: ${dep}`);}
 assert.ok(!/\b(innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval)\b/.test(code),`${file}: players' words must be set as text`);
 if(file.includes('/shared/'))assert.ok(!/\b(document|window|localStorage|fetch|Date\.now|performance)\b/.test(code.replace(/\/\/.*$/gm,'')),`${file} must stay plain`);
}
assert.ok(read('src/net.js').includes('wss://nights.shubhambadola.com'));const toml=fs.readFileSync(path.join(root,'server/night-rooms/wrangler.toml'),'utf8');assert.ok(toml.includes('nights.shubhambadola.com'));assert.ok(!/(TURN_KEY\w*|ACCOUNT_ID|USAGE_TOKEN)\s*=/.test(toml),'Relay keys are secrets, never in this file');
for(const [name,text]of stamped())assert.equal(read(name),text,`${name} is out of date: run node scripts/stamp-load-shedding.mjs`);
const sent=['index.html','vendor/three.js',...fs.readdirSync(path.join(game,'src')).filter(f=>/\./.test(f)).map(f=>'src/'+f),...fs.readdirSync(path.join(game,'src/shared')).map(f=>'src/shared/'+f)].reduce((n,f)=>n+zlib.gzipSync(fs.readFileSync(path.join(game,f))).length,0);assert.ok(sent<4e5,`Download is ${sent} bytes`);
// Music comes after the game has opened, so it is counted apart. Every piece needs its source and licence written down.
const names=[...read('src/music.js').matchAll(/(\w+):\{every:/g)].map(m=>m[1]),credits=read('music/CREDITS.txt');assert.deepEqual(fs.readdirSync(path.join(game,'music')).filter(f=>f.endsWith('.mp3')).sort(),names.map(n=>n+'.mp3').sort(),'Music files match the player');for(const n of names)assert.ok(credits.includes(n+'.mp3'),n+' has no credit');assert.ok(/CC0/.test(credits));
const tunes=names.reduce((s,n)=>s+fs.statSync(path.join(game,'music',n+'.mp3')).size,0);assert.ok(tunes<2e6,`Music is ${tunes} bytes`);
const cry=fs.statSync(path.join(game,'sounds/scream.mp3')).size;assert.ok(cry>1e4&&cry<1e5,`The scream is ${cry} bytes`);assert.ok(read('src/sound.js').includes("'../sounds/scream.mp3'"));
const home=fs.readFileSync(path.join(root,'index.html'),'utf8');assert.ok(home.includes('href="/games/load-shedding/"'));assert.ok(home.includes('id="load-shedding"'));assert.ok(fs.readFileSync(path.join(root,'sitemap.xml'),'utf8').includes('https://shubhambadola.com/games/load-shedding/'));assert.ok(fs.existsSync(path.join(game,'vendor/THREE-LICENSE.txt')));
console.log(`Load Shedding source, versions, portfolio links, room server and scoped policy verified. Download: ${(sent/1000).toFixed(0)} KB, then ${(tunes/1000).toFixed(0)} KB of music.`);
