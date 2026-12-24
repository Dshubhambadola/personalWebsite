// The voice relay is the one part of the game Cloudflare can charge for: the first 1,000 GB in a billing month are
// free, and after that it bills without asking. Every relay login is handed out here. While any of them could still
// work, usage is read once a minute, and at 750 GB they are all cancelled and no more are given out.
export const FREE=1000e9,CUTOFF=.75*FREE;
// A billing month can begin at any hour of any date, so this counts today and the 31 days before it, which covers
// every month there could be. Cloudflare only promises to remember 31 days, so the first look goes back 30.
export const DAYS=32;
const MINUTE=60_000,HOUR=60*MINUTE,DAY=24*HOUR,BACK=30*DAY;
// A login lasts four hours, and a room shares one until it has less than two left.
export const LIFE=4*HOUR,SPARE=2*HOUR;
// Few enough to cancel in a minute. The free plan allows fifty calls out at a time, so they go in batches.
export const MOST=100,BATCH=15;
// Usage that can't be read is treated as too much, not as none.
export const BLIND=10*MINUTE;
const date=t=>new Date(t).toISOString().slice(0,10);
export class Guard{
 constructor(env,store,call=(...a)=>fetch(...a),clock=()=>Date.now()){this.env=env;this.store=store;this.call=call;this.clock=clock;this.asking=new Map();this.reading=null;}
 get first(){return date(this.clock()-(DAYS-1)*DAY);}
 // Without a way to read usage there is no relay at all.
 get ready(){const e=this.env;return!!(e.TURN_KEY_ID&&e.TURN_KEY_TOKEN&&e.USAGE_TOKEN&&/^[0-9a-f]{32}$/.test(e.ACCOUNT_ID??''));}
 async load(){this.s??=await this.store.get('relay')??{days:{},at:0,shut:false,logins:[]};}
 save(){return this.store.put('relay',this.s);}
 used(){const first=this.first;return Object.entries(this.s.days).reduce((n,[d,b])=>d>=first?n+b:n,0);}
 open(){return this.clock()-this.s.at<BLIND&&this.used()<CUTOFF;}
 // Friends who arrive together share one request.
 login(room){let p=this.asking.get(room);if(!p){p=this.give(room).finally(()=>this.asking.delete(room));this.asking.set(room,p);}return p;}
 async give(room){
  if(!this.ready)return null;await this.load();if(this.clock()-this.s.at>=MINUTE)await this.read();
  if(!this.open()){await this.settle();return null;}
  const now=this.clock(),live=this.s.logins.filter(l=>l.until>now),mine=live.find(l=>l.room===room&&!l.dead&&l.until-now>SPARE);if(mine)return mine.servers;if(live.length>=MOST)return null;
  const servers=await this.make(),user=servers?.find(s=>s.username)?.username;if(!user)return null;
  this.s.logins.push({room,user,until:now+LIFE,servers,dead:false});await this.settle();return this.open()?servers:null;
 }
 // Once closed, every login out there is marked, and stays marked until Cloudflare confirms it is cancelled.
 async settle(soon=0){
  const shut=!this.open();if(shut)for(const l of this.s.logins)l.dead=true;
  if(shut!==this.s.shut){this.s.shut=shut;console.warn(!shut?'Voice relay open again.':this.used()<CUTOFF?'Voice relay closed: usage could not be read.':`Voice relay closed: ${(this.used()/1e9).toFixed(1)} GB used in a month.`);}
  await this.save();if(!this.s.logins.length)await this.store.deleteAlarm();else await this.store.setAlarm(this.clock()+(this.s.logins.some(l=>l.dead)?soon:MINUTE));
 }
 async watch(){
  await this.load();await this.store.setAlarm(this.clock()+MINUTE);
  this.s.logins=this.s.logins.filter(l=>l.until+MINUTE>this.clock());if(this.ready&&this.clock()-this.s.at>=MINUTE/2)await this.read();
  const batch=this.s.logins.filter(l=>l.dead).slice(0,BATCH),done=await Promise.all(batch.map(l=>this.cancel(l)));
  // Any that failed go to the back, so one bad login can't hold up the rest.
  this.s.logins=[...this.s.logins.filter(l=>!batch.includes(l)),...batch.filter((_,i)=>!done[i])];await this.settle(done.includes(false)?5000:0);
 }
 turn(path,body){return this.call(`https://rtc.live.cloudflare.com/v1/turn/keys/${this.env.TURN_KEY_ID}/credentials/${path}`,{method:'POST',headers:{Authorization:`Bearer ${this.env.TURN_KEY_TOKEN}`,'Content-Type':'application/json'},body,signal:AbortSignal.timeout(3000)});}
 async make(){try{const r=await this.turn('generate-ice-servers',JSON.stringify({ttl:LIFE/1000}));return r.ok?(await r.json()).iceServers:null;}catch{return null;}}
 async cancel(l){try{return(await this.turn(`${encodeURIComponent(l.user)}/revoke`)).ok;}catch{return false;}}
 read(){return this.reading??=this.look().finally(()=>{this.reading=null;});}
 // Each day is asked for by itself, because Cloudflare limits how long a stretch one question can cover. Only days
 // since the last look are needed, which is nearly always just today.
 async look(){
  const now=this.clock(),days=[];for(let t=Math.max(now-BACK,this.s.at-HOUR);date(t)<=date(now);t+=DAY)days.push(date(t));
  try{
   const got=await Promise.all(days.map(d=>this.day(d))),first=this.first;days.forEach((d,i)=>{this.s.days[d]=Math.max(this.s.days[d]??0,got[i]);});
   for(const d of Object.keys(this.s.days))if(d<first)delete this.s.days[d];this.s.at=now;
  }catch(e){console.warn('Relay usage could not be read:',e.message);}
 }
 async day(d){
  const query=`{viewer{accounts(filter:{accountTag:"${this.env.ACCOUNT_ID}"}){callsTurnUsageAdaptiveGroups(limit:10000,filter:{date_geq:"${d}",date_leq:"${d}"}){sum{egressBytes}}}}}`;
  const r=await this.call('https://api.cloudflare.com/client/v4/graphql',{method:'POST',headers:{Authorization:`Bearer ${this.env.USAGE_TOKEN}`,'Content-Type':'application/json'},body:JSON.stringify({query}),signal:AbortSignal.timeout(3000)});
  const j=await r.json().catch(()=>null),rows=j?.data?.viewer?.accounts?.[0]?.callsTurnUsageAdaptiveGroups;
  if(!r.ok||j?.errors?.length||!Array.isArray(rows))throw Error(`status ${r.status}`);
  const n=rows.reduce((a,x)=>a+x.sum.egressBytes,0);if(!Number.isFinite(n)||n<0)throw Error('not a number');return n;
 }
}
