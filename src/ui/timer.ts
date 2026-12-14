export interface TimerZustand {
  gesamt: number; // Sekunden
  rest: number;
  laeuft: boolean;
}

/** Ein Timer pro Block; Anzeige wird über onTick aktualisiert. */
export class BlockTimer {
  private zustaende: TimerZustand[];
  private intervall: number | undefined;
  private letzter = 0;

  constructor(
    minuten: number[],
    private readonly onTick: () => void,
  ) {
    this.zustaende = minuten.map((m) => ({ gesamt: m * 60, rest: m * 60, laeuft: false }));
  }

  zustand(i: number): TimerZustand {
    return this.zustaende[i]!;
  }

  umschalten(i: number): void {
    const z = this.zustaende[i];
    if (!z) return;
    if (z.rest <= 0) {
      z.rest = z.gesamt;
      z.laeuft = false;
    } else {
      z.laeuft = !z.laeuft;
    }
    this.sicherstellen();
    this.onTick();
  }

  zuruecksetzen(i: number): void {
    const z = this.zustaende[i];
    if (!z) return;
    z.rest = z.gesamt;
    z.laeuft = false;
    this.sicherstellen();
    this.onTick();
  }

  private sicherstellen(): void {
    const irgendeiner = this.zustaende.some((z) => z.laeuft);
    if (irgendeiner && this.intervall === undefined) {
      this.letzter = Date.now();
      this.intervall = window.setInterval(() => this.tick(), 250);
    } else if (!irgendeiner && this.intervall !== undefined) {
      window.clearInterval(this.intervall);
      this.intervall = undefined;
    }
  }

  private tick(): void {
    const jetzt = Date.now();
    const dt = (jetzt - this.letzter) / 1000;
    this.letzter = jetzt;
    for (const z of this.zustaende) {
      if (!z.laeuft) continue;
      z.rest = Math.max(0, z.rest - dt);
      if (z.rest <= 0) z.laeuft = false;
    }
    this.sicherstellen();
    this.onTick();
  }

  stopp(): void {
    if (this.intervall !== undefined) window.clearInterval(this.intervall);
    this.intervall = undefined;
  }
}

export function formatZeit(sek: number): string {
  const s = Math.ceil(sek);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
