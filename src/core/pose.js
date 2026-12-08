/**
 * Head angles in degrees, from the person's point of view (option-free, used by the `face` event):
 *   yaw   > 0 : the head turns to the person's right
 *   pitch > 0 : the head tilts up (chin up)
 *   roll  > 0 : the right ear goes down towards the right shoulder
 *
 * The size of yaw and pitch comes from MediaPipe's face transformation matrix. Its axes can be
 * flipped depending on the camera and the browser, so the direction is checked against the
 * face landmarks (where the nose moves) while the person moves, and corrected if needed.
 * Roll is measured directly from the line between the outer eye corners.
 */
const DEG = 180 / Math.PI;
const AXES = ['yaw', 'pitch'];

export class PoseReader {
  constructor() {
    this.reset();
  }

  reset() {
    // Expected directions of the matrix angles (yaw > 0 = person's left, pitch > 0 = chin down).
    this.sign = { yaw: -1, pitch: -1 };
    this.acc = { yaw: 0, pitch: 0 };
    this.mean = null;
  }

  /**
   * @param {object} head raw features by name (see RAW_KEYS)
   * @param {Array<{x:number,y:number}>} [landmarks] face landmarks (normalised image coordinates)
   * @param {number} [aspect] video width / height
   * @param {boolean} [mouse] mouse simulation: the pointer stands for the head
   * @returns {{yaw:number, pitch:number, roll:number}}
   */
  read(head, landmarks, aspect = 4 / 3, mouse = false) {
    if (mouse) {
      // The pointer position on the screen, seen as in a mirror: right of the screen = person's right.
      return {
        yaw: round((head.noseX - 0.5) * 2 * 80),
        pitch: round((0.5 - head.noseY) * 2 * 60),
        roll: round((head.roll || 0) * DEG),
      };
    }
    const mat = { yaw: head.yaw, pitch: head.pitch };
    // Where the nose sits between the eyes: a geometric clue with a known direction.
    const geo = { yaw: -head.noseX, pitch: -head.noseY };
    if (!this.mean) this.mean = { mat: { ...mat }, geo: { ...geo } };
    for (const k of AXES) {
      const dm = mat[k] - this.mean.mat[k];
      const dg = geo[k] - this.mean.geo[k];
      this.mean.mat[k] += (mat[k] - this.mean.mat[k]) * 0.05;
      this.mean.geo[k] += (geo[k] - this.mean.geo[k]) * 0.05;
      this.acc[k] = this.acc[k] * 0.99 + dm * dg;
      if (Math.abs(this.acc[k]) > 0.02) this.sign[k] = Math.sign(this.acc[k]);
    }
    let roll;
    const r = landmarks?.[33];
    const l = landmarks?.[263];
    if (r && l) roll = -Math.atan2(l.y - r.y, (l.x - r.x) * aspect) * DEG;
    else roll = (head.roll || 0) * DEG;
    return {
      yaw: round(this.sign.yaw * mat.yaw * DEG),
      pitch: round(this.sign.pitch * mat.pitch * DEG),
      roll: round(roll),
    };
  }
}

const round = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : 0);
