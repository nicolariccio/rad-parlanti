import './style.css';
import { REGIONI, daRipassare, diRegione, giorno, valuta, type Scheda } from './review';
import * as store from './store';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

let schede: Scheda[] = [];
let coda: Scheda[] = [];
let urlCarta = '';
let audioCarta: HTMLAudioElement | undefined;

function mostraErrore(testo: string) {
  $('errore').textContent = testo;
  $('errore').hidden = !testo;
}

const filtro = $<HTMLSelectElement>('filtro');
for (const menu of [filtro, document.querySelector<HTMLSelectElement>('[name=regione]')!]) {
  menu.append(...REGIONI.map((r) => new Option(r)));
}

// ---- Ripasso ----

function mostraCarta() {
  audioCarta?.pause();
  if (urlCarta) URL.revokeObjectURL(urlCarta);
  urlCarta = '';
  audioCarta = undefined;

  const s = coda[0];
  $('carta').hidden = !s;
  $('ancora').hidden = !!s || diRegione(schede, filtro.value).length === 0;
  if (!s) {
    $('stato').textContent = diRegione(schede, filtro.value).length
      ? 'Per oggi hai finito.'
      : filtro.value
        ? 'Non hai ancora schede per questa regione.'
        : 'Non hai ancora schede: aggiungi la prima parola qui sotto.';
    return;
  }
  $('stato').textContent = `Da ripassare: ${coda.length}`;
  $('parola').textContent = s.parola;
  $('chi').textContent = [s.paese, s.regione, s.parlante && `detto da ${s.parlante}`].filter(Boolean).join(' · ');
  $('significato').textContent = s.significato;
  $('significato').hidden = true;
  $('voto').hidden = true;
  $('mostra').hidden = false;
  $('ascolta').hidden = !s.audio;
  if (s.audio) {
    urlCarta = URL.createObjectURL(s.audio);
    audioCarta = new Audio(urlCarta);
  }
}

async function rispondi(saputa: boolean) {
  const [s, ...resto] = coda;
  if (!s) return;
  coda = []; // ignora un secondo tocco mentre salva
  const nuova = valuta(s, saputa, new Date());
  try {
    await store.salva(nuova);
    schede = schede.map((x) => (x.id === nuova.id ? nuova : x));
    // Una scheda sbagliata torna in fondo alla stessa sessione.
    coda = saputa ? resto : [...resto, nuova];
    mostraErrore('');
  } catch {
    coda = [s, ...resto];
    mostraErrore('Non sono riuscito a salvare la risposta. Riprova.');
  }
  mostraCarta();
}

$('ascolta').onclick = () => {
  if (!audioCarta) return;
  audioCarta.currentTime = 0;
  audioCarta.play().catch(() => mostraErrore('Questo browser non riesce a riprodurre l’audio.'));
};
$('mostra').onclick = () => {
  $('significato').hidden = false;
  $('voto').hidden = false;
  $('mostra').hidden = true;
};
$('si').onclick = () => rispondi(true);
$('no').onclick = () => rispondi(false);
$('ancora').onclick = () => {
  coda = [...diRegione(schede, filtro.value)];
  mostraCarta();
};
filtro.onchange = () => {
  coda = daRipassare(diRegione(schede, filtro.value), new Date());
  mostraCarta();
};

// ---- Elenco ----

function mostraElenco() {
  $('conto').textContent = String(schede.length);
  $('elenco').replaceChildren(
    ...schede.map((s) => {
      const li = document.createElement('li');
      const testo = document.createElement('span');
      testo.textContent = `${s.parola} — ${s.significato}${s.regione ? ` (${s.regione})` : ''}`;
      const via = document.createElement('button');
      via.type = 'button';
      via.textContent = 'Elimina';
      via.onclick = async () => {
        if (!confirm(`Eliminare "${s.parola}"?`)) return;
        await store.elimina(s.id);
        schede = schede.filter((x) => x.id !== s.id);
        coda = coda.filter((x) => x.id !== s.id);
        mostraElenco();
        mostraCarta();
      };
      li.append(testo, via);
      return li;
    }),
  );
}

// ---- Nuova scheda ----

const modulo = $<HTMLFormElement>('modulo');
const anteprima = $<HTMLAudioElement>('anteprima');
let audio: Blob | undefined;
let registratore: MediaRecorder | undefined;

function usaAudio(b: Blob | undefined) {
  if (anteprima.src) URL.revokeObjectURL(anteprima.src);
  audio = b;
  anteprima.hidden = !b;
  if (b) anteprima.src = URL.createObjectURL(b);
  else anteprima.removeAttribute('src');
}

$('file').onchange = (e) => usaAudio((e.target as HTMLInputElement).files?.[0]);

$('registra').onclick = async () => {
  if (registratore) return registratore.stop();
  const bottone = $<HTMLButtonElement>('registra');
  bottone.disabled = true;
  try {
    const flusso = await navigator.mediaDevices.getUserMedia({ audio: true });
    const pezzi: Blob[] = [];
    const r = new MediaRecorder(flusso);
    r.ondataavailable = (e) => pezzi.push(e.data);
    r.onstop = () => {
      flusso.getTracks().forEach((t) => t.stop()); // spegne il microfono
      registratore = undefined;
      bottone.textContent = '● Registra di nuovo';
      $<HTMLButtonElement>('salva').disabled = false;
      usaAudio(new Blob(pezzi, { type: r.mimeType }));
    };
    r.start();
    registratore = r;
    bottone.textContent = '■ Ferma';
    $<HTMLButtonElement>('salva').disabled = true;
    mostraErrore('');
  } catch {
    mostraErrore('Microfono non disponibile (serve il permesso, e un indirizzo https o localhost). Puoi scegliere un file audio.');
  } finally {
    bottone.disabled = false;
  }
};

modulo.onsubmit = async (e) => {
  e.preventDefault();
  const dati = new FormData(modulo);
  const campo = (nome: string) => String(dati.get(nome) ?? '').trim();
  if (!campo('parola') || !campo('significato')) return mostraErrore('Scrivi la parola e il significato.');
  const s: Scheda = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    parola: campo('parola'),
    significato: campo('significato'),
    parlante: campo('parlante'),
    regione: campo('regione'),
    paese: campo('paese'),
    audio,
    livello: 0,
    scadenza: giorno(new Date()),
  };
  try {
    await store.salva(s);
  } catch {
    return mostraErrore('Non sono riuscito a salvare. Lo spazio sul dispositivo potrebbe essere pieno.');
  }
  schede.push(s);
  const visibile = diRegione([s], filtro.value).length > 0;
  if (visibile) coda.push(s);
  modulo.reset();
  usaAudio(undefined);
  $('registra').textContent = '● Registra';
  mostraErrore('');
  mostraElenco();
  // Non cambiare la carta che l'utente sta guardando.
  if (coda.length <= 1) mostraCarta();
  else $('stato').textContent = `Da ripassare: ${coda.length}`;
};

// ---- Avvio ----

try {
  schede = await store.tutte();
  coda = daRipassare(schede, new Date());
  mostraElenco();
  mostraCarta();
} catch {
  mostraErrore('Non riesco ad aprire l’archivio del browser. In navigazione privata può non funzionare.');
}
