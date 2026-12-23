import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {stamped} from './stamp-game.mjs';
const root=process.cwd(),game=path.join(root,'games/backyard-battalion');
const files=fs.readdirSync(game);assert.ok(files.includes('index.html'));assert.ok(!files.includes('.openai'));assert.ok(!files.includes('.git'));
for(const file of files.filter(f=>f.endsWith('.js'))){const full=path.join(game,file),code=fs.readFileSync(full,'utf8');assert.equal(spawnSync(process.execPath,['--check',full],{encoding:'utf8'}).status,0,`${file} syntax`);for(const [,importPath]of code.matchAll(/(?:from\s+|import\s*)['"](\.\.?\/[^'"]+)['"]/g)){assert.ok(fs.existsSync(path.resolve(game,importPath.split('?')[0])),`${file}: ${importPath}`);}}
for(const [name,text] of stamped())assert.equal(fs.readFileSync(path.join(game,name),'utf8'),text,`${name} has an old version stamp. Run: node scripts/stamp-game.mjs`);
const html=fs.readFileSync(path.join(game,'index.html'),'utf8');assert.ok(!/\s(?:style|on\w+)\s*=/.test(html),'No inline style or event attributes');assert.ok(!/<script(?![^>]*\bsrc=)[^>]*>\s*\S/.test(html),'No inline scripts');{const open=[];for(const [,end,tag]of html.replace(/<!doctype[^>]*>/i,'').matchAll(/<(\/?)([a-z][a-z0-9]*)[^>]*>/gi)){if(['meta','link','input','img','br','line','circle'].includes(tag))continue;if(!end)open.push(tag);else assert.equal(open.pop(),tag,'Unbalanced tags in index.html');}assert.equal(open.length,0);}
for(const [,asset]of html.matchAll(/(?:src|href)="([^"#]+)"/g)){if(asset.startsWith('http')||asset==='/')continue;assert.ok(fs.existsSync(path.resolve(game,asset.split('?')[0])),asset);}
assert.ok(!fs.readFileSync(path.join(game,'game.js'),'utf8').includes('style="'),'Weapon cards use CSP-safe classes');
const headers=fs.readFileSync('_headers','utf8');assert.ok(headers.includes("/games/backyard-battalion/*\n  ! Content-Security-Policy"));assert.ok(headers.includes("worker-src 'self'"));const backyardScope=headers.split('/games/backyard-battalion/*')[1].split(/\n#|\n\/games\//)[0];assert.ok(!backyardScope.includes("'unsafe-inline'"));assert.ok(!backyardScope.includes("'unsafe-eval'"));assert.ok(headers.includes("connect-src 'none'"));
const home=fs.readFileSync('index.html','utf8');assert.ok(home.includes('href="/games/backyard-battalion/"'));assert.ok(home.includes('id="games"'));assert.ok(home.includes('tech-cube.js'));assert.ok(fs.readFileSync('sitemap.xml','utf8').includes('https://shubhambadola.com/games/backyard-battalion/'));
console.log('Game assets, local imports, syntax, portfolio integration and scoped CSP checks passed.');
