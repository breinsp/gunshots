// Numbers that look drawn by chance, and are the same every time for the same seed.

function stirred(x) {
  x ^= x >>> 16;
  x = Math.imul(x, 0x21f0aaad);
  x ^= x >>> 15;
  x = Math.imul(x, 0x735a2d97);
  return x ^ x >>> 15;
}

export class Chance {
  constructor(seed) {
    this.first = stirred(seed ^ 0x5bd1e995);
    this.second = stirred(seed + 0x3c6ef372 | 0);
    this.drawn = 0;
  }

  /** Between 0 and 1, never quite either. */
  next() {
    const x = stirred(stirred(Math.imul(this.drawn++, 0x9e3779b9) + this.first | 0) ^ this.second);
    return ((x >>> 0) + 0.5) / 4294967296;
  }

  many(count, draw) {
    const drawn = new Float64Array(count);
    for (let i = 0; i < count; i++) drawn[i] = draw();
    return drawn;
  }

  one(low, high) {
    return low + (high - low) * this.next();
  }

  uniform(low, high, count) {
    return this.many(count, () => this.one(low, high));
  }

  normal(count) {
    const drawn = new Float64Array(count);
    for (let i = 0; i < count; i += 2) {
      const far = Math.sqrt(-2 * Math.log(this.next())), turn = 2 * Math.PI * this.next();
      drawn[i] = far * Math.cos(turn);
      if (i + 1 < count) drawn[i + 1] = far * Math.sin(turn);
    }
    return drawn;
  }

  exponential(mean, count) {
    return this.many(count, () => -mean * Math.log(this.next()));
  }

  /** Whole numbers from 0 up to, but not including, `end`. */
  whole(end, count) {
    return Array.from({length: count}, () => Math.floor(end * this.next()));
  }
}
