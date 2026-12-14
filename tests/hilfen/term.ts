/**
 * Unabhängiger Term-Auswerter mit exakten Brüchen (BigInt) für die Mathe-Tests.
 * Unterstützt + − * / ^, Klammern, Dezimalzahlen, Variablen, unäres Minus, sqrt(), pi (als 3.14).
 */
export class Q {
  readonly z: bigint;
  readonly n: bigint;
  constructor(z: bigint, n: bigint = 1n) {
    if (n === 0n) throw new Error('Division durch 0');
    if (n < 0n) {
      z = -z;
      n = -n;
    }
    const g = gcd(z < 0n ? -z : z, n);
    this.z = z / g;
    this.n = n / g;
  }
  static von(s: string | number): Q {
    const t = String(s).trim().replace(',', '.');
    if (t.includes('/')) {
      const [a, b] = t.split('/');
      return Q.von(a!).div(Q.von(b!));
    }
    const neg = t.startsWith('-');
    const u = neg ? t.slice(1) : t;
    const [ganz, dez = ''] = u.split('.');
    const z = BigInt((ganz || '0') + dez) * (neg ? -1n : 1n);
    return new Q(z, 10n ** BigInt(dez.length));
  }
  add(o: Q) {
    return new Q(this.z * o.n + o.z * this.n, this.n * o.n);
  }
  sub(o: Q) {
    return new Q(this.z * o.n - o.z * this.n, this.n * o.n);
  }
  mul(o: Q) {
    return new Q(this.z * o.z, this.n * o.n);
  }
  div(o: Q) {
    return new Q(this.z * o.n, this.n * o.z);
  }
  pow(e: Q): Q {
    if (e.n !== 1n) throw new Error('nur ganzzahlige Exponenten');
    let r = new Q(1n);
    const k = e.z < 0n ? -e.z : e.z;
    for (let i = 0n; i < k; i++) r = r.mul(this);
    return e.z < 0n ? new Q(1n).div(r) : r;
  }
  eq(o: Q) {
    return this.z === o.z && this.n === o.n;
  }
  toNumber() {
    return Number(this.z) / Number(this.n);
  }
  toString() {
    return this.n === 1n ? String(this.z) : `${this.z}/${this.n}`;
  }
}
function gcd(a: bigint, b: bigint): bigint {
  while (b) [a, b] = [b, a % b];
  return a || 1n;
}

type Tok = { t: 'zahl'; v: string } | { t: 'op'; v: string } | { t: 'name'; v: string };

function tokens(s: string): Tok[] {
  const out: Tok[] = [];
  const re = /\s*(?:(\d+(?:\.\d+)?)|([A-Za-z_]+)|(\*\*|[-+*/^()]))/y;
  let m: RegExpExecArray | null;
  let pos = 0;
  while (pos < s.length) {
    re.lastIndex = pos;
    m = re.exec(s);
    if (!m) {
      if (/^\s*$/.test(s.slice(pos))) break;
      throw new Error(`Unbekanntes Zeichen in "${s}" bei ${pos}`);
    }
    if (m[1]) out.push({ t: 'zahl', v: m[1] });
    else if (m[2]) out.push({ t: 'name', v: m[2] });
    else out.push({ t: 'op', v: m[3] === '**' ? '^' : m[3]! });
    pos = re.lastIndex;
  }
  return out;
}

export function werte(term: string, vars: Record<string, Q | string | number> = {}): Q {
  const t = tokens(term);
  let i = 0;
  const v: Record<string, Q> = {};
  for (const [k, x] of Object.entries(vars)) v[k] = x instanceof Q ? x : Q.von(x);
  const peek = () => t[i];
  const nimm = () => t[i++];
  function ausdruck(): Q {
    let x = produkt();
    while (peek()?.t === 'op' && (peek()!.v === '+' || peek()!.v === '-')) {
      const op = nimm()!.v;
      const y = produkt();
      x = op === '+' ? x.add(y) : x.sub(y);
    }
    return x;
  }
  function produkt(): Q {
    let x = unaer();
    for (;;) {
      const p = peek();
      if (p?.t === 'op' && (p.v === '*' || p.v === '/')) {
        nimm();
        const y = unaer();
        x = p.v === '*' ? x.mul(y) : x.div(y);
      } else if (p && (p.t === 'name' || p.t === 'zahl' || (p.t === 'op' && p.v === '('))) {
        // implizite Multiplikation: 3x, 2(x+1)
        x = x.mul(unaer());
      } else return x;
    }
  }
  function unaer(): Q {
    if (peek()?.t === 'op' && peek()!.v === '-') {
      nimm();
      return new Q(0n).sub(unaer());
    }
    if (peek()?.t === 'op' && peek()!.v === '+') {
      nimm();
      return unaer();
    }
    return potenz();
  }
  function potenz(): Q {
    const b = atom();
    if (peek()?.t === 'op' && peek()!.v === '^') {
      nimm();
      return b.pow(unaer());
    }
    return b;
  }
  function atom(): Q {
    const k = nimm();
    if (!k) throw new Error(`Term endet zu früh: ${term}`);
    if (k.t === 'zahl') return Q.von(k.v);
    if (k.t === 'name') {
      if (k.v === 'pi') return Q.von('3.14');
      if (k.v === 'sqrt') {
        const a = atom();
        const r = Math.round(Math.sqrt(a.toNumber()) * 1e6) / 1e6;
        const q = Q.von(String(Math.round(r)));
        if (!q.mul(q).eq(a)) throw new Error(`sqrt nicht ganzzahlig: ${a}`);
        return q;
      }
      const w = v[k.v];
      if (!w) throw new Error(`Variable ${k.v} fehlt in ${term}`);
      return w;
    }
    if (k.v === '(') {
      const x = ausdruck();
      const z = nimm();
      if (!z || z.v !== ')') throw new Error(`Klammer fehlt in ${term}`);
      return x;
    }
    throw new Error(`Unerwartet ${k.v} in ${term}`);
  }
  const erg = ausdruck();
  if (i !== t.length) throw new Error(`Rest im Term ${term}`);
  return erg;
}
