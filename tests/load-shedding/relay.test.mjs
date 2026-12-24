import test from 'node:test';import assert from 'node:assert/strict';
import {Guard,FREE,CUTOFF,DAYS,LIFE,SPARE,MOST,BATCH,BLIND} from '../../server/night-rooms/relay.js';
const MINUTE=60_000,HOUR=60*MINUTE,DAY=24*HOUR,GB=1e9,KEYS={TURN_KEY_ID:'key',TURN_KEY_TOKEN:'k',USAGE_TOKEN:'u',ACCOUNT_ID:'0123456789abcdef0123456789abcdef'};
console.warn=()=>{};
// A stand-in for Cloudflare: usage by day, logins given out, and logins cancelled.
function world(env=KEYS,start=Date.UTC(2026,11,24,12)){
 const w={now:start,usage:{},made:[],gone:[],asked:[],calls:0,usageDown:false,cancelDown:false,refuse:new Set(),kept:null,alarmAt:null};
 const store={get:async()=>structuredClone(w.kept)??undefined,put:async(_,v)=>{w.kept=structuredClone(v);},setAlarm:async t=>{w.alarmAt=t;},deleteAlarm:async()=>{w.alarmAt=null;}};
 const answer=(ok,body,status=ok?200:500)=>({ok,status,json:async()=>body});
 const call=async(url,init)=>{w.calls++;
  if(url.endsWith('/graphql')){if(w.usageDown)return answer(false,{});if(w.usageBody)return answer(true,w.usageBody);const q=JSON.parse(init.body).query,[,from]=/date_geq:"([^"]+)"/.exec(q),[,to]=/date_leq:"([^"]+)"/.exec(q);assert.equal(from,to);w.asked.push(from);return answer(true,{data:{viewer:{accounts:[{callsTurnUsageAdaptiveGroups:w.usage[from]?[{sum:{egressBytes:w.usage[from]}}]:[]}]}},errors:null});}
  if(url.endsWith('/generate-ice-servers')){await w.whileMaking?.();const username='user/'+w.made.length;w.made.push(JSON.parse(init.body).ttl);return answer(true,{iceServers:[{urls:['stun:x']},{urls:['turn:x'],username,credential:'c'}]},201);}
  const user=decodeURIComponent(/credentials\/(.+)\/revoke$/.exec(url)[1]);if(w.cancelDown||w.refuse.has(user))return answer(false,{});w.gone.push(user);return answer(true,null,204);
 };
 w.wake=()=>new Guard(env,store,call,()=>w.now);w.guard=w.wake();
 // Runs the clock forward, waking the guard whenever it asked to be woken.
 w.run=async ms=>{const end=w.now+ms;while(w.alarmAt!=null&&w.alarmAt<=end){w.now=Math.max(w.now,w.alarmAt);w.alarmAt=null;const before=w.calls;await w.guard.watch();w.most=Math.max(w.most??0,w.calls-before);}w.now=end;};
 w.spend=(gb,t=w.now)=>{const d=new Date(t).toISOString().slice(0,10);w.usage[d]=(w.usage[d]??0)+gb*GB;};return w;
}
const user=s=>s?.find(x=>x.username)?.username;
test('the cut-off is three quarters of the free amount',()=>{assert.equal(FREE,1000*GB);assert.equal(CUTOFF,750*GB);});
test('no relay unless every secret is there, so usage can always be read',async()=>{
 for(const k of Object.keys(KEYS)){const w=world({...KEYS,[k]:undefined});assert.equal(await w.guard.login('a'),null,k);assert.equal(w.calls,0);}
 assert.equal(await world({...KEYS,ACCOUNT_ID:'"){x}'}).guard.login('a'),null);
});
test('a room shares one login, and gets a new one while the old still has time left',async()=>{
 const w=world(),all=await Promise.all([1,2,3,4,5,6].map(()=>w.guard.login('a')));assert.equal(new Set(all.map(user)).size,1);assert.deepEqual(w.made,[LIFE/1000]);
 assert.notEqual(user(await w.guard.login('b')),user(all[0]));await w.run(LIFE-SPARE-MINUTE);assert.equal(user(await w.guard.login('a')),user(all[0]));await w.run(2*MINUTE);assert.notEqual(user(await w.guard.login('a')),user(all[0]));
});
test('usage is read every minute while a login could work, and not at all otherwise',async()=>{
 const w=world();await w.guard.login('a');assert.equal(w.asked.length,31,'the first look covers the month so far');w.asked=[];await w.run(HOUR);assert.ok(w.asked.length>=59&&w.asked.length<=61,`${w.asked.length}`);
 await w.run(4*HOUR);assert.equal(w.alarmAt,null);w.asked=[];await w.run(DAY);assert.equal(w.asked.length,0);assert.equal(w.kept.logins.length,0);
});
test('just under the cut-off stays open; reaching it cancels everything within a minute',async()=>{
 const w=world();w.spend(749.9);const a=user(await w.guard.login('a')),b=user(await w.guard.login('b'));await w.run(5*MINUTE);assert.deepEqual(w.gone,[]);
 w.spend(.1);await w.run(MINUTE);assert.deepEqual(w.gone.sort(),[a,b].sort());assert.equal(w.kept.logins.length,0);assert.equal(w.alarmAt,null);assert.equal(await w.guard.login('a'),null);assert.equal(w.made.length,2);
});
test('usage is added up across days, and counts the edges of any billing month',async()=>{
 const w=world();for(let d=0;d<=30;d++)w.spend(25,w.now-d*DAY);assert.equal(await w.guard.login('a'),null,'775 GB over 31 days');
 const x=world();x.spend(600);assert.ok(await x.guard.login('a'));await x.run(31*DAY);x.spend(149);assert.ok(await x.guard.login('a'));x.spend(1);await x.run(MINUTE);assert.equal(await x.guard.login('a'),null,'the first day still counts 31 days on');
 await x.run(DAY);assert.ok(await x.guard.login('a'),'and opens by itself once it is old');
});
test('late usage from yesterday is still counted after midnight',async()=>{
 const w=world(KEYS,Date.UTC(2026,11,24,23,58,30));await w.guard.login('a');const before=w.now;await w.run(2*MINUTE);w.spend(750,before);await w.run(2*MINUTE);assert.equal(w.gone.length,1);
});
test('when usage cannot be read the relay closes, then opens again by itself',async()=>{
 const w=world();await w.guard.login('a');w.usageDown=true;await w.run(BLIND-MINUTE);assert.ok(await w.guard.login('b'),'a short gap is fine');await w.run(2*MINUTE);assert.equal(w.gone.length,2);assert.equal(await w.guard.login('a'),null);
 w.usageDown=false;await w.run(MINUTE);assert.ok(await w.guard.login('a'));
 for(const body of[{data:null,errors:[{message:'no'}]},{data:{viewer:{accounts:[]}},errors:null},{data:{viewer:{accounts:[{callsTurnUsageAdaptiveGroups:[{sum:{}}]}]}}},{}]){const x=world();x.usageBody=body;assert.equal(await x.guard.login('a'),null,JSON.stringify(body));assert.equal(x.made.length,0);}
});
test('a login made at the moment of closing is never given out, and is cancelled',async()=>{
 const w=world();await w.guard.login('a');w.whileMaking=async()=>{w.spend(800);w.now+=MINUTE;await w.guard.read();};assert.equal(await w.guard.login('b'),null);await w.run(MINUTE);assert.equal(w.gone.length,2);
});
test('cancelling keeps trying, even across a restart, and one failure does not hold up the rest',async()=>{
 const w=world();for(let i=0;i<40;i++)await w.guard.login('r'+i);w.spend(760);for(let i=0;i<20;i++)w.refuse.add('user/'+i);await w.run(MINUTE+30_000);assert.equal(w.gone.length,20);assert.equal(w.kept.logins.length,20);
 w.guard=w.wake();await w.run(MINUTE);assert.equal(w.gone.length,20);w.refuse.clear();await w.run(MINUTE);assert.equal(w.gone.length,40);assert.equal(w.alarmAt,null);
});
test('a login that was being cancelled is not handed out again after opening',async()=>{
 const w=world(),a=user(await w.guard.login('a'));w.usageDown=w.cancelDown=true;await w.run(BLIND+MINUTE);w.usageDown=false;await w.run(2*MINUTE);assert.notEqual(user(await w.guard.login('a')),a);w.cancelDown=false;await w.run(MINUTE);assert.deepEqual(w.gone,[a]);
});
test('there is a most, it can all be cancelled in a minute, and calls stay inside the free plan',async()=>{
 const w=world();for(let i=0;i<MOST+20;i++)await w.guard.login('r'+i);assert.equal(w.made.length,MOST);w.spend(750);await w.run(MINUTE);assert.equal(w.gone.length,MOST);assert.ok(w.most<=50&&BATCH+DAYS<50,`${w.most}`);
 const x=world();await x.guard.login('a');assert.ok(x.calls<=50,`${x.calls}`);
});
