export const TOTAL_BALLS=12,TARGET=24,MAX_WICKETS=3,CONTACT_DELAY=9/30,TIMING_WINDOW=.18;
export function judgeTiming(error){const a=Math.abs(error);return a>.18?{hit:false,quality:0,label:error<0?'TOO EARLY':'TOO LATE'}:{hit:true,quality:Math.max(.15,1-a/.20),label:a<.055?'MIDDLE OF THE BAT':a<.115?'GOOD CONNECTION':error<0?'EARLY EDGE':'LATE EDGE'};}
export function matchStatus(runs,wickets,balls){return runs>=TARGET?'won':wickets>=MAX_WICKETS||balls>=TOTAL_BALLS?'lost':'playing';}
export function boundaryRuns(height){return height>3.18?6:4;}
export function overLabel(balls){return `${Math.floor(balls/6)}.${balls%6}`;}
export function outgoingVelocity(quality,angle,loft){const speed=14+quality*11,a=angle*Math.PI/180;return{x:Math.sin(a)*speed,y:loft?7+quality*5:2+quality*1.8,z:-Math.cos(a)*speed};}
// A valid swing must reach its contact frame before a delivery can be called missed.
export function deliveryEvent(time,arrival,swingAt,judgement){if(swingAt!==null&&judgement?.hit){return time>=swingAt+CONTACT_DELAY?'hit':null;}return time>arrival*1.055?'miss':null;}
