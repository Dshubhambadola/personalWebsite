// The places a night can happen. The first is the one everybody has.
import {CHAWL} from './house.js?v=88828286';import {MINE} from './mine.js?v=88828286';
export const MAPS={chawl:CHAWL,mine:MINE};
export const mapOf=id=>Object.hasOwn(MAPS,id??'')?MAPS[id]:CHAWL;
