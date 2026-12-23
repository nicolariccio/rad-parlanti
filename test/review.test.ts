import { describe, expect, it } from 'vitest';
import { daRipassare, diRegione, giorno, valuta, type Scheda } from '../src/review';

const oggi = new Date(2026, 11, 30);
const scheda = (extra: Partial<Scheda> = {}): Scheda => ({
  id: 'a', parola: 'p', significato: 's', parlante: '', livello: 0, scadenza: giorno(oggi), ...extra,
});

describe('ripasso', () => {
  it('saputa: sale di livello e torna dopo l’intervallo, anche a cavallo d’anno', () => {
    expect(valuta(scheda(), true, oggi)).toMatchObject({ livello: 1, scadenza: '2026-12-31' });
    expect(valuta(scheda({ livello: 1 }), true, oggi)).toMatchObject({ livello: 2, scadenza: '2027-01-02' });
  });
  it('non saputa: ricomincia e resta per oggi', () => {
    expect(valuta(scheda({ livello: 4 }), false, oggi)).toMatchObject({ livello: 0, scadenza: '2026-12-30' });
  });
  it('filtra per regione; senza filtro restano tutte, anche quelle senza regione', () => {
    const lista = [scheda({ id: 'v', regione: 'Veneto' }), scheda({ id: 's', regione: 'Sicilia' }), scheda({ id: 'n' })];
    expect(diRegione(lista, 'Veneto').map((s) => s.id)).toEqual(['v']);
    expect(diRegione(lista, '')).toHaveLength(3);
  });
  it('il livello non supera il massimo', () => {
    expect(valuta(scheda({ livello: 5 }), true, oggi).livello).toBe(5);
  });
  it('propone solo le schede scadute, le più vecchie per prime', () => {
    const lista = [
      scheda({ id: 'domani', scadenza: '2026-12-31' }),
      scheda({ id: 'oggi' }),
      scheda({ id: 'vecchia', scadenza: '2026-12-01' }),
    ];
    expect(daRipassare(lista, oggi).map((s) => s.id)).toEqual(['vecchia', 'oggi']);
  });
});
