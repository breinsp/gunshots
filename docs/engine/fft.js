// Fourier transforms of real signals whose length is a power of two, or three times one.

const plans = new Map();

function plan(size) {
  let made = plans.get(size);
  if (!made) {
    const cos = new Float64Array(size), sin = new Float64Array(size);
    for (let i = 0; i < size; i++) {
      cos[i] = Math.cos(2 * Math.PI * i / size);
      sin[i] = -Math.sin(2 * Math.PI * i / size);
    }
    made = {cos, sin, re: new Float64Array(size), im: new Float64Array(size)};
    plans.set(size, made);
  }
  return made;
}

// Stockham's way: four at a time (three once, if need be), and in order at the end. Overwrites `re` and `im`.
// With `re` and `im` handed over the wrong way round it is the inverse, `size` times too large.
function transform(re, im) {
  const size = re.length, {cos, sin, re: spareRe, im: spareIm} = plan(size);
  let xr = re, xi = im, yr = spareRe, yi = spareIm;
  let left = size, done = 1;
  const next = by => {
    [xr, yr] = [yr, xr];
    [xi, yi] = [yi, xi];
    left /= by;
    done *= by;
  };
  if (left % 3 === 0) {
    const third = left / 3, high = Math.sqrt(3) / 2;
    for (let j = 0; j < third; j++) {
      const ar = xr[j], ai = xi[j], br = xr[j + third], bi = xi[j + third], cr = xr[j + 2 * third], ci = xi[j + 2 * third];
      const sumR = br + cr, sumI = bi + ci, offR = high * (bi - ci), offI = high * (cr - br);
      const midR = ar - sumR / 2, midI = ai - sumI / 2;
      const pr = midR + offR, pi = midI + offI, qr = midR - offR, qi = midI - offI;
      yr[3 * j] = ar + sumR;
      yi[3 * j] = ai + sumI;
      yr[3 * j + 1] = pr * cos[j] - pi * sin[j];
      yi[3 * j + 1] = pr * sin[j] + pi * cos[j];
      yr[3 * j + 2] = qr * cos[2 * j] - qi * sin[2 * j];
      yi[3 * j + 2] = qr * sin[2 * j] + qi * cos[2 * j];
    }
    next(3);
  }
  while (left >= 4) {
    const quarter = left / 4, apart = quarter * done;
    for (let j = 0; j < quarter; j++) {
      const w1r = cos[j * done], w1i = sin[j * done];
      const w2r = cos[2 * j * done], w2i = sin[2 * j * done];
      const w3r = cos[3 * j * done], w3i = sin[3 * j * done];
      const from = j * done, to = 4 * j * done;
      for (let k = 0; k < done; k++) {
        const a = from + k, b = a + apart, c = b + apart, d = c + apart;
        const sumR = xr[a] + xr[c], sumI = xi[a] + xi[c], offR = xr[a] - xr[c], offI = xi[a] - xi[c];
        const sum2R = xr[b] + xr[d], sum2I = xi[b] + xi[d], off2R = xi[b] - xi[d], off2I = xr[d] - xr[b];
        const p = to + k, q = p + done, r = q + done, s = r + done;
        yr[p] = sumR + sum2R;
        yi[p] = sumI + sum2I;
        const qr = offR + off2R, qi = offI + off2I;
        yr[q] = qr * w1r - qi * w1i;
        yi[q] = qr * w1i + qi * w1r;
        const rr = sumR - sum2R, ri = sumI - sum2I;
        yr[r] = rr * w2r - ri * w2i;
        yi[r] = rr * w2i + ri * w2r;
        const sr = offR - off2R, si = offI - off2I;
        yr[s] = sr * w3r - si * w3i;
        yi[s] = sr * w3i + si * w3r;
      }
    }
    next(4);
  }
  if (left === 2) {
    for (let k = 0; k < done; k++) {
      const ar = xr[k], ai = xi[k], br = xr[k + done], bi = xi[k + done];
      yr[k] = ar + br;
      yi[k] = ai + bi;
      yr[k + done] = ar - br;
      yi[k + done] = ai - bi;
    }
    next(2);
  }
  if (xr !== re) {
    re.set(xr);
    im.set(xi);
  }
}

/** The smallest size that holds `count` and can be transformed. */
export function roomFor(count) {
  const size = 2 ** Math.ceil(Math.log2(Math.max(count, 4)));
  return size >= 16 && 0.75 * size >= count ? 0.75 * size : size;
}

/** What `samples`, with silence after them up to `size`, consist of: the pitches 0 to size / 2. */
export function forward(samples, size) {
  const half = size / 2, zr = new Float64Array(half), zi = new Float64Array(half);
  const {length} = samples;
  for (let i = 0; i < half; i++) { // two samples make one complex number
    zr[i] = 2 * i < length ? samples[2 * i] : 0;
    zi[i] = 2 * i + 1 < length ? samples[2 * i + 1] : 0;
  }
  transform(zr, zi);
  const re = new Float64Array(half + 1), im = new Float64Array(half + 1), {cos, sin} = plan(size);
  for (let k = 0; k <= half; k++) {
    const at = k % half, back = (half - k) % half;
    const evenR = (zr[at] + zr[back]) / 2, evenI = (zi[at] - zi[back]) / 2;
    const oddR = (zi[at] + zi[back]) / 2, oddI = (zr[back] - zr[at]) / 2;
    const wr = k === half ? -1 : cos[k], wi = k === half ? 0 : sin[k];
    re[k] = evenR + oddR * wr - oddI * wi;
    im[k] = evenI + oddR * wi + oddI * wr;
  }
  return {re, im, size};
}

/** The samples again. Of them the first `count`. */
export function backward({re, im, size}, count = size) {
  const half = size / 2, zr = new Float64Array(half), zi = new Float64Array(half), {cos, sin} = plan(size);
  for (let k = 0; k < half; k++) {
    const back = half - k;
    const evenR = re[k] + re[back], evenI = im[k] - im[back];
    const offR = re[k] - re[back], offI = im[k] + im[back];
    const oddR = offR * cos[k] + offI * sin[k], oddI = offI * cos[k] - offR * sin[k];
    zr[k] = evenR - oddI;
    zi[k] = evenI + oddR;
  }
  transform(zi, zr);
  const samples = new Float64Array(count);
  for (let i = 0; i < count; i++) samples[i] = (i % 2 ? zi[i >> 1] : zr[i >> 1]) / size;
  return samples;
}

/** `samples` heard once for every entry in `over`, that much later and that loud. */
export function spread(samples, over) {
  const count = samples.length + over.length - 1, size = roomFor(count);
  const a = forward(samples, size), b = forward(over, size);
  for (let k = 0; k <= size / 2; k++) {
    const re = a.re[k] * b.re[k] - a.im[k] * b.im[k];
    a.im[k] = a.re[k] * b.im[k] + a.im[k] * b.re[k];
    a.re[k] = re;
  }
  return backward(a, count);
}
