/**
 * Ridge regression with feature standardisation, solved in closed form.
 * Small and dependency-free: calibration sets are a few hundred samples
 * with a few dozen features, so a dense normal-equation solve is instant.
 */

/** Solve A x = b for symmetric positive definite A (Cholesky). Mutates nothing. */
export function solveSPD(A, b) {
  const n = A.length;
  const L = Array.from({ length: n }, () => new Float64Array(n));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = A[i][j];
      for (let k = 0; k < j; k++) sum -= L[i][k] * L[j][k];
      if (i === j) {
        L[i][i] = Math.sqrt(Math.max(sum, 1e-12));
      } else {
        L[i][j] = sum / L[j][j];
      }
    }
  }
  const y = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let sum = b[i];
    for (let k = 0; k < i; k++) sum -= L[i][k] * y[k];
    y[i] = sum / L[i][i];
  }
  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let sum = y[i];
    for (let k = i + 1; k < n; k++) sum -= L[k][i] * x[k];
    x[i] = sum / L[i][i];
  }
  return x;
}

export class RidgeRegression {
  constructor(lambda = 1) {
    this.lambda = lambda;
    this.mean = null;
    this.std = null;
    this.weights = null; // [output][feature + 1 (bias)]
  }

  /**
   * @param {number[][]} X samples x features
   * @param {number[][]} Y samples x outputs
   * @param {number[]} [w] optional per-sample weights
   */
  fit(X, Y, w) {
    const n = X.length;
    if (!n) throw new Error('RidgeRegression.fit: no samples');
    const d = X[0].length;
    const outs = Y[0].length;
    const mean = new Float64Array(d);
    const std = new Float64Array(d);
    for (const row of X) for (let j = 0; j < d; j++) mean[j] += row[j] / n;
    for (const row of X) for (let j = 0; j < d; j++) std[j] += (row[j] - mean[j]) ** 2 / n;
    for (let j = 0; j < d; j++) std[j] = Math.sqrt(std[j]) || 1;
    this.mean = mean;
    this.std = std;

    // Normal equations on standardised features + bias column (bias not penalised).
    const D = d + 1;
    const A = Array.from({ length: D }, () => new Float64Array(D));
    const B = Array.from({ length: outs }, () => new Float64Array(D));
    const z = new Float64Array(D);
    for (let i = 0; i < n; i++) {
      const wi = w ? w[i] : 1;
      for (let j = 0; j < d; j++) z[j] = (X[i][j] - mean[j]) / std[j];
      z[d] = 1;
      for (let a = 0; a < D; a++) {
        const za = z[a] * wi;
        for (let b = a; b < D; b++) A[a][b] += za * z[b];
        for (let o = 0; o < outs; o++) B[o][a] += za * Y[i][o];
      }
    }
    for (let a = 0; a < D; a++) for (let b = 0; b < a; b++) A[a][b] = A[b][a];
    for (let j = 0; j < d; j++) A[j][j] += this.lambda;
    A[d][d] += 1e-9;
    this.weights = B.map((b) => solveSPD(A, b));
    return this;
  }

  predict(x) {
    if (!this.weights) throw new Error('RidgeRegression: not fitted');
    const d = this.mean.length;
    return this.weights.map((wt) => {
      let s = wt[d];
      for (let j = 0; j < d; j++) s += wt[j] * ((x[j] - this.mean[j]) / this.std[j]);
      return s;
    });
  }

  toJSON() {
    return {
      lambda: this.lambda,
      mean: Array.from(this.mean),
      std: Array.from(this.std),
      weights: this.weights.map((w) => Array.from(w)),
    };
  }

  static fromJSON(o) {
    const r = new RidgeRegression(o.lambda);
    r.mean = Float64Array.from(o.mean);
    r.std = Float64Array.from(o.std);
    r.weights = o.weights.map((w) => Float64Array.from(w));
    return r;
  }
}
