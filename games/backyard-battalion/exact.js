// Browsers may round sin, cos, exp and hypot differently in the last digit. Online matches replay the
// same moves on two machines, so the rules use these versions, built only from exact operations.
const TAU=6.283185307179586,LN2=.6931471805599453;
export function sin(x){x-=TAU*Math.round(x/TAU);if(x>TAU/4)x=TAU/2-x;else if(x<-TAU/4)x=-TAU/2-x;const s=x*x;let term=x,sum=x;for(let n=2;n<22;n+=2){term*=-s/(n*(n+1));sum+=term;}return sum;}
export const cos=x=>sin(x+TAU/4);
export function exp(x){if(x<-700)return 0;const k=Math.round(x/LN2),r=x-k*LN2;let term=1,sum=1;for(let n=1;n<18;n++){term*=r/n;sum+=term;}for(let i=0;i<k;i++)sum*=2;for(let i=0;i>k;i--)sum*=.5;return sum;}
export const hypot=(a,b,c=0)=>Math.sqrt(a*a+b*b+c*c);
