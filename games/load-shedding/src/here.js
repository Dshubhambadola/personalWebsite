// The place this browser is showing now. Only one is ever drawn at a time, so the page can keep it in one spot; the
// rules never read this, because a room server runs many nights at once.
import {MAPS,mapOf} from './shared/maps.js?v=00f91a65';
export {MAPS};
export let here=MAPS.chawl;
export const go=id=>here=mapOf(id);
