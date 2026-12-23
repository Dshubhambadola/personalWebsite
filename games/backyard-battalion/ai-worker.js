import {planAction} from './ai.js?v=01a1694c';
self.onmessage=({data})=>{try{self.postMessage({epoch:data.epoch,action:planAction(data.snapshot,data.level,data.seed,data.options)});}catch(error){self.postMessage({epoch:data.epoch,error:String(error)});}};
