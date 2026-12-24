// What you are trying to do right now, whoever you are at this moment: living, locked up, possessed or a ghost.
// Plain words and plain data, worked out only from what the room has told this player.
import {RULES} from './shared/night.js?v=7f2a83a0';
import {mapOf} from './shared/maps.js?v=7f2a83a0';
export const SECONDS=['no','one','two','three','four','five','six','seven','eight','nine','ten'];
const alive=(n,seat)=>!!n.people.find(p=>p.seat===seat)?.alive;
// Catch the spirit and it lets go of the last neighbour it took who is still gone.
export const next=n=>[...n.log].reverse().find(l=>l.taken>=0&&!alive(n,l.taken))?.taken??-1;
const more=(n,one)=>n===1?`1 more ${one}`:`${n} more ${one}s`;

// "now" is the one line that stays on screen. "tell" is the longer version, shown when your part changes.
export function goal(n,{name,dread=0,press=0,batt=100,touch=false}){
 const y=n.you;if(!y||n.phase!=='lights'&&n.phase!=='dark')return null;const {METER,ALTAR,say,look}=mapOf(n.map),power=say('M'),shrine=say('P'),dark=n.phase==='dark',use=touch?'Use':'E',host=n.spirit,taken=n.log.at(-1)?.taken??-1;
 if(!y.alive){
  const back=next(n),mine=back===y.seat,tell=['You still want the living to win. You can walk through walls, but they can’t see or hear you.',`You can knock with ${use}. The living hear it and know that danger is near.`,mine?'If they lock up the right person, you come back to life.':`If they lock up the right person, ${name(back)} comes back first.`];
  if(dark&&host>=0)return{role:'ghost',key:'ghost',title:`You are a ghost. It is in ${name(host)}`,now:taken>=0?`It can’t take anyone else in this power cut. Knock beside ${name(host)} to point them out.`:`Follow ${name(host)}. Knock with ${use} when they get near someone, to warn them.`,tell,to:'spirit'};
  if(host>=0)return{role:'ghost',key:'ghost',title:`You are a ghost. It is still in ${name(host)}`,now:`Knock beside ${name(host)} with ${use}, to point them out to the living.`,tell,to:'spirit'};
  return{role:'ghost',key:'ghost',title:'You are a ghost',now:'It is in nobody right now. When the lights go out, you will see who it picks.',tell};
 }
 if(y.locked)return{role:'locked',key:'locked',title:`You are locked in ${say('L')}`,now:dark?'Nothing can reach you here. You get out when the lights come back.':'You get out after the next power cut. Nothing can reach you until then.'};
 if(y.possessed){
  if(!dark)return{role:'spirit',key:'still',title:'It is still in you',now:n.fuses?`Act normal. If nobody is watching, pull a fuse out in ${power}.`:'Act normal. At the next power cut it moves to somebody else.',tell:['They didn’t catch you, so you play for the spirit until the next power cut.',n.fuses?`You can pull fuses out in ${power}. Don’t be seen doing it.`:'There are no fuses to pull out yet, so blend in.','You can’t take anyone while the lights are on.']};
  if(n.done)return taken>=0?{role:'spirit',key:'done',title:`You took ${name(taken)}`,now:'Get away from here. When the lights come back, act innocent.'}:{role:'spirit',key:'burned',title:'A charm stopped you',now:'They know it was you. You can’t take anyone else now, so think of a good lie.'};
  if(press>=10)return{role:'spirit',key:'spirit',urgent:true,title:'The crowd choked the torches',now:`Friends can’t protect anyone whose torch has died. Press ${use} beside one of them.`};
  return{role:'spirit',key:'spirit',title:'The spirit is in you',now:`Get close to someone who is alone, then press ${use} to take them.${y.blow&&!touch?' Press R to blow out the torches near you.':''}`,tell:['Only you know. You play for the spirit until the next power cut, so lie when the lights come back.',`Get close to someone who is alone and press ${use}. You can take one person.${n.fuses?` Or pull a fuse out in ${power}.`:''}`,`Once in each power cut, ${touch?'press Blow out':'press R'} near a group. Their torches go out for ${SECONDS[RULES.out/1000]} seconds, and only a friend right beside them can protect them.`,`Your torch is on, like everyone’s. Torches die when people crowd together, and then friends can’t protect each other.`]};
 }
 if(dark&&press>=10)return{role:'living',key:'dark',urgent:true,title:'Your torch has died',now:'You stood too close together for too long. Step apart now: until it lights again, friends can’t protect you.'};
 if(dark&&press>=5)return{role:'living',key:'dark',urgent:true,title:'Too close together',now:'Crowding is killing your torch. Take a few steps apart, but stay in sight of each other.'};
 if(dark&&batt<=0&&dread<=3)return{role:'living',key:'dark',urgent:true,title:'Your battery is flat',now:`Stay where other people’s torches reach. A battery from ${look} fills yours again.`,to:y.item===1?METER:null};
 if(dark)return{role:'living',key:'dark',title:'Stay in sight of each other',now:dread>3?'Your torch is stuttering: the spirit is very close. Keep other people in sight.':y.item===1?`You can still fit that fuse, but don’t go to ${power} alone.`:'The spirit can only take someone who is alone. Keep two friends in sight, a few steps away.',tell:['The spirit is in one of you. It can only take someone who is alone.','Keep two friends in sight, because one of them could be it. If your torch stutters, it is close.','Don’t crowd. If you stand right beside anyone for too long, your torch dies and friends can’t protect you.','Notice who goes where. When the lights come back, you vote.'],to:y.item===1?METER:null};
 const left=n.need-n.fuses,last=n.cut>=n.cuts;
 return{role:'living',key:'lights',title:last?'Last chance':'Get the lights back',to:y.item===1?METER:y.item===4?ALTAR:null,
  now:y.item===1?`Take the fuse to ${power} and fit it.`:y.item===3?'This charm saves you once, while you hold it. Picking up a fuse means leaving it behind.':y.item===4?`Light the lamp in ${shrine} as the lights go. Nobody can be taken in there while it burns.`:last?`Fit ${more(left,'fuse')} before the lights fail for good, or the spirit wins.`:`Search ${look}. You need ${more(left,'fuse')}.`};
}
// What this vote can win or lose.
export function stakes(n,name){
 const y=n.you,back=next(n),comes=back<0?'':back===y?.seat?' and you come back to life':` and ${name(back)} comes back to life`,wins=n.traps+1>=n.trapsNeeded;
 const right=wins?'the spirit is caught for the last time and the living win':`the spirit is caught (${n.traps+1} of ${n.trapsNeeded})${comes}`;
 if(!y)return'';
 if(!y.alive)return n.spirit>=0?`It is in ${name(n.spirit)}, but the living can’t hear you. If they vote for the right person, ${right}.`:'The living can’t hear you.';
 if(y.possessed)return`It is still in you. If they vote for you, ${right}. Make them doubt somebody else.`;
 return`Vote for the person you think the spirit was in. If you are right, ${right}. If you are wrong, somebody innocent is locked up through the next power cut.`;
}
// The verdict, in terms of what it means for you.
export function outcome(n,name){
 const v=n.verdict,me=n.you?.seat,who=v.who===me?'you':name(v.who);
 if(v.who<0)return{cls:'',head:'Nobody was locked up.',text:`${v.tie?'The vote was tied.':'Most of you chose to wait.'} The spirit is still free.`};
 if(v.right)return{cls:'right',head:`Right. It was in ${who}.`,text:`${v.back>=0?(v.back===me?'You come':name(v.back)+' comes')+' back to life. ':''}The spirit has been caught ${n.traps} of ${n.trapsNeeded} times. ${n.traps>=n.trapsNeeded?'It has nowhere left to go.':'At the next power cut it gets into somebody else.'}`};
 return{cls:'wrong',head:`Wrong. It was not in ${who}.`,text:`${v.who===me?'You are':who+' is'} locked in ${mapOf(n.map).say('L')} until the next power cut is over. The spirit is still free.`};
}
