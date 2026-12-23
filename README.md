# Detto

Ripasso di parole e modi di dire dei dialetti di tutta Italia, con la voce di chi li parla.

Scelta tecnica: web app in TypeScript e Vite, senza server. Gira nel browser di telefono e computer;
schede e audio restano sul dispositivo (IndexedDB).

## Avvio

Serve [Node.js](https://nodejs.org) 22.12 o successivo.

```bash
npm install
npm run dev
```

Apri `http://localhost:5173`.

Dal telefono sulla stessa rete Wi-Fi usa l'indirizzo `Network:` stampato nel terminale. Lì il browser
non concede il microfono (serve https): puoi comunque scegliere un file audio.

## Uso

1. **Aggiungi** una parola: testo, significato, regione, paese, chi parla e la voce (registrata o da file).
2. **Ripassa:** scegli una regione o tutte, ascolta, pensa al significato, scoprilo e di' se lo sapevi.

Le schede sapute tornano dopo 1, 3, 7, 14 e 30 giorni. Quelle sbagliate tornano subito.

## Limiti

- Parte vuota: i contenuti li raccogli tu.
- I dati stanno solo in quel browser e non c'è ancora una copia di sicurezza. Cancellare i dati del sito li elimina.
- Alcuni file audio (per esempio `.opus` o `.ogg`) non si sentono su tutti i browser.

## Comandi

- `npm test`: test della logica di ripasso
- `npm run build`: versione da pubblicare in `dist/`
