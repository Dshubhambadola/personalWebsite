// Score keeping: two innings, individual batters, extras, free hits and super overs. No drawing here.
export class CricketMatch{
 constructor({first='you',overs=2,wickets=3,chase=null,superOver=false}={}){
  if(!['you','computer'].includes(first))throw Error('Unknown side');
  this.limit=overs*6;this.wicketLimit=wickets;this.superOver=superOver;
  this.innings=[this.newInnings(first),this.newInnings(first==='you'?'computer':'you')];this.index=0;this.state='playing';this.freeHit=false;
  if(chase){// Start at the second innings, needing a set number of runs.
   const set=this.innings[0];set.team='computer';this.innings[1].team='you';set.runs=chase.runs-1;set.balls=this.limit;this.index=1;this.chaseOnly=true;
  }
 }
 newInnings(team){return{team,runs:0,wickets:0,balls:0,extras:0,history:[],batters:Array.from({length:this.wicketLimit+1},()=>({runs:0,balls:0,fours:0,sixes:0,out:null})),striker:0,partner:1,next:2,streak:0,bestStreak:0};}
 get current(){return this.innings[this.index];}
 get humanBatting(){return this.current.team==='you';}
 get target(){return this.index===1?this.innings[0].runs+1:null;}
 get ballsLeft(){return this.limit-this.current.balls;}
 get needed(){return this.target===null?null:Math.max(0,this.target-this.current.runs);}
 inningsOf(team){return this.innings.find(i=>i.team===team);}
 // runs: off the bat or run. out: how a batter got out. extra: 'wide' or 'noball', worth one run and bowled again.
 record({runs=0,out=null,extra=null,boundary=0,bonus=0}={}){
  if(this.state!=='playing')throw Error('Innings is not active');
  if(![runs,bonus].every(n=>Number.isInteger(n)&&n>=0&&n<=12))throw Error('Invalid ball outcome');
  if(extra&&!['wide','noball'].includes(extra))throw Error('Unknown extra');
  if(out&&(extra==='wide'||extra==='noball'||this.freeHit)&&out!=='runout')out=null;// A free hit only allows a run out.
  const c=this.current,total=runs+bonus,b=c.batters[c.striker],legal=!extra;
  c.runs+=total+(extra?1:0);if(extra)c.extras++;
  if(extra!=='wide'){b.runs+=total;b.balls++;if(boundary===4)b.fours++;if(boundary===6)b.sixes++;}
  if(legal)c.balls++;
  c.history.push({runs:total+(extra?1:0),out,extra,boundary,bonus,legal,batter:c.striker,free:this.freeHit});
  c.streak=total>=4?c.streak+1:0;c.bestStreak=Math.max(c.bestStreak,c.streak);
  if(out){c.wickets++;b.out=out;if(c.wickets<this.wicketLimit)c.striker=c.next++;}
  if(runs%2===1&&!boundary)[c.striker,c.partner]=[c.partner,c.striker];
  const overDone=legal&&c.balls%6===0;if(overDone&&!out)[c.striker,c.partner]=[c.partner,c.striker];
  this.freeHit=extra==='noball'||(extra==='wide'&&this.freeHit);
  if(this.target!==null&&c.runs>=this.target)this.state='ended';
  else if(c.balls>=this.limit||c.wickets>=this.wicketLimit)this.state=this.index===0?'interval':'ended';
  if(this.state!=='playing')this.freeHit=false;
  return{state:this.state,overDone,out};
 }
 nextInnings(){if(this.state!=='interval')throw Error('Cannot change innings yet');this.index=1;this.state='playing';this.freeHit=false;return this.current;}
 get result(){
  if(this.state!=='ended')return null;const[first,second]=this.innings;
  if(second.runs===first.runs)return this.chaseOnly?{winner:'computer',margin:1,by:'run'}:{winner:'tie',margin:0,by:'tie'};
  if(second.runs>first.runs){const margin=this.wicketLimit-second.wickets;return{winner:second.team,margin,by:margin===1?'wicket':'wickets',ballsLeft:this.limit-second.balls};}
  const margin=first.runs-second.runs+(this.chaseOnly?1:0);return{winner:first.team,margin,by:margin===1?'run':'runs'};
 }
 // Tied? Whoever batted second bats first in a six-ball decider.
 startSuperOver(){if(this.result?.winner!=='tie')throw Error('Only a tie needs a super over');return new CricketMatch({first:this.innings[1].team,overs:1,wickets:2,superOver:true});}
}
export const overText=balls=>`${Math.floor(balls/6)}.${balls%6}`;
export const ballText=b=>b.out?'W':b.extra==='wide'?`${b.runs>1?b.runs:''}Wd`:b.extra==='noball'?`${b.runs>1?b.runs:''}Nb`:String(b.runs||'•');
