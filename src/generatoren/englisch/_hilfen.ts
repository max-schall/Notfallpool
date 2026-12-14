const EINER = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const ZEHNER = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** Englisches Zahlwort für 0–999 (britisch: „one hundred and five“). */
export function zahlwort(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 999) throw new Error(`zahlwort: ${n}`);
  if (n < 20) return EINER[n]!;
  if (n < 100) return ZEHNER[Math.floor(n / 10)]! + (n % 10 ? '-' + EINER[n % 10]! : '');
  const h = Math.floor(n / 100);
  const rest = n % 100;
  return `${EINER[h]!} hundred${rest ? ' and ' + zahlwort(rest) : ''}`;
}

/** Uhrzeit auf Englisch (britisch, 12-Stunden-Zählung): 3:15 → „quarter past three“. */
export function uhrzeitWort(h: number, m: number): string {
  const stunde = (x: number) => zahlwort(((x + 11) % 12) + 1);
  if (m === 0) return `${stunde(h)} o'clock`;
  if (m === 15) return `quarter past ${stunde(h)}`;
  if (m === 30) return `half past ${stunde(h)}`;
  if (m === 45) return `quarter to ${stunde(h + 1)}`;
  const einheit = (x: number) => (x % 5 === 0 ? '' : x === 1 ? ' minute' : ' minutes');
  if (m < 30) return `${zahlwort(m)}${einheit(m)} past ${stunde(h)}`;
  const r = 60 - m;
  return `${zahlwort(r)}${einheit(r)} to ${stunde(h + 1)}`;
}

/** Ersetzt {name}/{name2}. */
export function mitNamen(text: string, n1: string, n2: string): string {
  return text.replace(/\{name2\}/g, n2).replace(/\{name\}/g, n1);
}
