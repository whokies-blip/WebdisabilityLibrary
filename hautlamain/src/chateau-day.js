// The campaign of the day: the rules of "Castle" with the tested castles. For the page and for the server.
import * as R from './chateau-run.js';
import { POOL } from './chateau-pool.js';
export { SAMPLE, TICK, looksHuman, createPilot, RULES, ZONES } from './chateau-run.js';
const more = () => ({ pool: POOL });
export const createRun = (o) => R.createRun({ ...more(), ...o }), createRecordedRun = R.recordedWith(more), replay = R.replayWith(more);
