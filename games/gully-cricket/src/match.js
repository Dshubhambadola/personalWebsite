export class CricketMatch {
 constructor(first='you',balls=12,wickets=3){if(!['you','computer'].includes(first))throw Error('Unknown side');this.limit=balls;this.wicketLimit=wickets;this.innings=[this.newInnings(first),this.newInnings(first==='you'?'computer':'you')];this.index=0;this.state='playing';}
 newInnings(team){return {team,runs:0,wickets:0,balls:0,history:[],extras:0};}
 get current(){return this.innings[this.index];}
 get humanBatting(){return this.current.team==='you';}
 get target(){return this.index===1?this.innings[0].runs+1:null;}
 record(value,{wide=false}={}){if(this.state!=='playing')throw Error('Innings is not active');if(value!=='W'&&(!Number.isInteger(value)||value<0||value>6))throw Error('Invalid ball outcome');if(wide&&value!=='W'&&value<1)throw Error('A wide awards a run');if(wide&&value==='W')throw Error('Wide wicket is unsupported');const c=this.current;if(wide){c.runs+=value;c.extras+=value;}else{c.balls++;c.history.push(value);if(value==='W')c.wickets++;else c.runs+=value;}if(this.target!==null&&c.runs>=this.target)this.state='ended';else if(c.balls>=this.limit||c.wickets>=this.wicketLimit)this.state=this.index===0?'interval':'ended';return this.state;}
 nextInnings(){if(this.state!=='interval')throw Error('Cannot change innings yet');this.index=1;this.state='playing';return this.current;}
 get result(){if(this.state!=='ended')return null;const [first,second]=this.innings;if(second.runs===first.runs)return {winner:'tie',margin:0,by:'tie'};return second.runs>first.runs?{winner:second.team,margin:this.wicketLimit-second.wickets,by:'wickets'}:{winner:first.team,margin:first.runs-second.runs,by:'runs'};}
}
