// Ripetizione a intervalli (sistema di Leitner): logica pura, senza interfaccia.

export const REGIONI = [
  'Abruzzo', 'Basilicata', 'Calabria', 'Campania', 'Emilia-Romagna', 'Friuli-Venezia Giulia', 'Lazio',
  'Liguria', 'Lombardia', 'Marche', 'Molise', 'Piemonte', 'Puglia', 'Sardegna', 'Sicilia', 'Toscana',
  'Trentino-Alto Adige', 'Umbria', 'Valle d’Aosta', 'Veneto',
];

export interface Scheda {
  id: string;
  parola: string;
  significato: string;
  parlante: string;
  regione?: string;
  paese?: string;
  audio?: Blob;
  livello: number; // 0 = da imparare
  scadenza: string; // AAAA-MM-GG, primo giorno in cui va ripassata
}

/** Giorni di attesa per ogni livello raggiunto. */
export const INTERVALLI = [0, 1, 3, 7, 14, 30];

/** Data locale in formato AAAA-MM-GG. */
export function giorno(d: Date): string {
  const due = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${due(d.getMonth() + 1)}-${due(d.getDate())}`;
}

/** Schede di una regione; con stringa vuota, tutte. */
export function diRegione(schede: Scheda[], regione: string): Scheda[] {
  return regione ? schede.filter((s) => s.regione === regione) : schede;
}

export function daRipassare(schede: Scheda[], oggi: Date): Scheda[] {
  const limite = giorno(oggi);
  return schede
    .filter((s) => s.scadenza <= limite)
    .sort((a, b) => a.scadenza.localeCompare(b.scadenza) || a.livello - b.livello);
}

/** Nuovo stato della scheda dopo una risposta. */
export function valuta(scheda: Scheda, saputa: boolean, oggi: Date): Scheda {
  const livello = saputa ? Math.min(scheda.livello + 1, INTERVALLI.length - 1) : 0;
  const prossima = new Date(oggi.getFullYear(), oggi.getMonth(), oggi.getDate() + INTERVALLI[livello]);
  return { ...scheda, livello, scadenza: giorno(prossima) };
}
