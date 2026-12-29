export { GazeAccess, DEFAULTS } from './gazeaccess.js';
export { GazeModel } from './core/model.js';
export { RidgeRegression } from './core/regression.js';
export { OneEuroFilter, PointFilter, smoothingToParams } from './core/filters.js';
export { extractFeatures, buildVector, RAW_KEYS, RAW_INDEX } from './core/features.js';
export { TargetFinder, INTERACTIVE_SELECTOR, isEditable } from './core/targets.js';
export { WebcamTracker, DEFAULT_ASSETS } from './trackers/webcam.js';
export { MouseTracker } from './trackers/mouse.js';

import { GazeAccess } from './gazeaccess.js';

/** Create (once) the page's GazeAccess instance. */
export function init(options) {
  if (typeof window !== 'undefined' && window.__gazeAccess) return window.__gazeAccess;
  const instance = new GazeAccess(options);
  if (typeof window !== 'undefined') window.__gazeAccess = instance;
  return instance;
}
export { describeHand, fingerStates, fingerCurls, gestureName, simulatedHand, SIM_ASPECT, handDistance, PINCH, drawHand, HAND_CONNECTIONS, FINGERS, FINGER_JOINTS } from './core/hands.js';
