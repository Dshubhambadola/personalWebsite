import {planAction} from './ai.js?v=3';
self.onmessage=({data})=>{try{self.postMessage({epoch:data.epoch,action:planAction(data.snapshot,data.level,data.seed)});}catch(error){self.postMessage({epoch:data.epoch,error:String(error)});}};
