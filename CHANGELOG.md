# Storia delle modifiche

Le versioni corrispondono a `VERSION` in `sw.js`. La cronologia dettagliata dello sviluppo precedente a questo repository è conservata altrove; qui è riassunta.

## v25 — 2026-11-26 · Pulsanti «strumento di bordo» e info dinamiche
- **Pulsanti in metallo 3D** come in RZ Flight Dashboard (v1.47): ombra sotto, si abbassano al tocco; **spia** accesa (nel colore principale) sulle azioni principali, rossa su «Ripristina tutto», spenta sugli altri. Pulsanti −/+ del vento e «?» tondi in metallo; schermata iniziale (Avvio e tendina) e finestre con lo stesso stile.
- **Vento / Carico alare** come le schede: quella attiva è incassata e illuminata.
- **Info dinamiche** (come RZ Flight Dashboard v1.50): all'ingresso in una pagina i riquadri entrano a cascata; ΔCdG, peso totale, ballast e carico alare salgono fino al valore, e quando cambia il vento scorrono dal valore precedente al nuovo. Il riquadro «Modello in uso» si solleva al passaggio del mouse.
- **Setup → Colori**: casella «Animazioni (numeri e schede)»; le animazioni si spengono anche con «riduci movimento» del sistema. I valori finali sono sempre esatti.
- Test: `tests/v25.spec.js` (valori finali esatti con le animazioni, cascata, casella in Setup, «riduci movimento», pulsanti con spia); nei test generali le animazioni sono spente (`reducedMotion: 'reduce'`).

## v24 — 2026-11-26 · Carico alare, vento per riga, passi regolari, logo
- **Scelta per carico alare**: nella pagina del vento, in alto, «Vento» oppure «Carico alare». Con «Carico alare» si sceglie il carico alare voluto (g/dm², con − + e il cursore) e l'app prende la configurazione più vicina; sotto si vedono il carico alare scelto e il vento della configurazione. La scelta resta anche riaprendo l'app.
- **Tabella delle configurazioni (Setup)**: nuova colonna **g/dm²** (carico alare) e **«Vento da» modificabile riga per riga**. Una riga con più ballast non parte mai da un vento più basso (le altre si adeguano); il bottone «Distribuisci il vento da 0 a 10 m/s» torna ai valori automatici. Il vento scritto a mano (campo `windMan`) passa nei backup, nelle tabelle Excel (anche se cambiato in Excel), nel Drive e in RZ Hub (firmware V14.2).
- **Passi di ballast più regolari**: le configurazioni generate non saltano più quelle leggere (prima da 0 g si poteva passare a 120 g saltando 60 g) e non ce ne sono più due quasi uguali. Su 300 modelli di prova i salti evitabili scendono da 139 a 8 (solo quando le configurazioni sono già 19). RZ Hub usa la stessa regola (verificato su 2005 modelli: uguali).
- **Barra in alto**: logo RZ (nel colore principale) al posto dell'esagono; il titolo diventa «Ballast Archive».
- Test: `tests/v24.spec.js` (logo, scelta per carico alare, vento per riga, backup), regola «nessun salto evitabile» e riferimento delle configurazioni aggiornato.

## Test dei calcoli — 2026-11-26 (l'app non cambia: resta v23)
- Nuovi test automatici `tests/calcoli.spec.js`: ΔCdG (numeri fatti a mano, configurazioni di fabbrica del Pike), soglie ✔ / ~ / ✘, regole della generazione delle configurazioni su 41 modelli e confronto con un riferimento salvato (`tests/fixtures/regen-riferimento.json`). Avvisano se una modifica futura cambia i calcoli senza volerlo.

## v23 — 2026-11-16 · Google Drive (cartella «RZ Dati»)
- Nuovo riquadro **Google Drive** in Archivio → Dati: «Collega Google Drive», «Sincronizza ora», «Scollega». I modelli si allineano con la cartella **«RZ Dati»** del Drive dedicato al modellismo, condivisa con RZ Hub e le altre app RZ (formato descritto in `rz-hub/docs/rz-dati-formato.md`).
- `RZ Dati/modelli.json` (schema 2) senza immagini; le foto in `RZ Dati/immagini/<id>.jpg`. Vince la versione più recente di ogni modello (`updatedAt`); un modello eliminato lascia una traccia (`deleted`) e sparisce anche dagli altri dispositivi.
- Sincronizzazione automatica all'apertura e qualche secondo dopo ogni modifica; con il Drive collegato l'app non chiede più di salvare un backup su file (lo fa la sincronizzazione). Senza internet funziona come prima.
- Accesso a Google senza librerie esterne (redirect OAuth, token di circa un'ora); la CSP ammette solo `https://www.googleapis.com` in `connect-src` (`tools/csp.py` aggiornato).
- Modelli: nuovo campo facoltativo `alias` (nomi del modello nella radio, per collegare i log di volo).
- Service worker: le richieste verso altri siti (Google Drive) non passano più dalla cache.
- Test: Drive finto (unione, immagini, eliminazioni, ritorno da Google con il token).

## v22 — 2026-11-11 · Trasloco su GitHub Pages
- L'app si trova ora su **https://rzannori.github.io/RZBallastArchive/** (repository pubblico con solo l'app).
- **Content-Security-Policy** con hash degli script inline e strumento `tools/csp.py` per aggiornarla e controllarla.
- **Test automatici** (Playwright): CSP, blocco di codice iniettato, nomi con HTML che restano testo, backup (anche da quelli esportati dal vecchio indirizzo), tabelle Excel, funzionamento offline in una sottocartella.
- Registrazione esplicita del service worker (`./sw.js`, `scope: './'`); valori numerici della scheda modello protetti con `esc()`.
- Sul vecchio indirizzo l'ultima versione mostra un avviso con il nuovo indirizzo e invita a esportare il backup.

## v21 — 2026-11-09 · Sito non indicizzato
- `noindex, nofollow`: il sito non compare nei motori di ricerca; il link si condivide su richiesta.

## v20 — 2026-11-06 · Logo RZ nella schermata iniziale
- Il logo RZ con l'aliante sostituisce esagono e «RZ»; logo e «Archive» seguono il colore principale scelto in Setup, dimensionati per non coprire la foto.

## v19 — 2026-11-05 · Freccia indietro
- Freccia «‹» accanto al logo nella barra in alto per tornare alla schermata iniziale.

## v18 · Logo come pulsante Home
- Toccando logo e titolo si torna alla schermata iniziale; tolto il tasto ⌂.

## v17 · Cambio rapido del modello
- Nella pagina del vento, toccando «Modello in uso» si apre l'elenco dei modelli; in archivio basta toccare il nome.

## v16 · Navigazione semplificata
- Tolte le schede in alto: Setup e Archivio si aprono dalla schermata iniziale.
- Riquadro «Modello in uso» con il nome in grande nella pagina del vento.
- Scorrimento col dito: verso destra per tornare indietro, verso sinistra per il dettaglio pesi.

## v14–v15 · Tabelle Excel
- In Setup: esporta un file `.xlsx` con un foglio per modello (dati, pesi, formule spiegate e configurazioni con formule vive) e lo reimporta dopo averlo modificato in Excel o Numbers.

## v13 · Scheda modello spiegata
- Un «?» con spiegazione su ogni voce della scheda (distanza dal CdG, tolleranze, peso RTF…).
- Lunghezza e spessore dei pesi in una sezione a parte: servono solo al disegno.
- Corretto: la lunghezza scritta a mano non viene più ricalcolata cambiando il peso.
- Nuova sezione della guida sulle voci della scheda.

## v12 · «Ripristina tutto» al sicuro
- Spostato in fondo alla pagina Modelli, in un riquadro separato.

## v11 · Nuova foto
- Schermata iniziale con la foto dell'aliante ritagliata su uno sfondo nei colori dell'app.

## v10 · Pulsante «Avvio»
- Nella schermata iniziale un solo pulsante «Avvio» con tendina: ultimo modello, archivio, demo, guida, Setup.

## v9 · Doppia conferma
- «Ripristina tutto» chiede due conferme e propone prima di salvare un backup.

## v8 · Schermata iniziale e gesti
- Pulsanti iniziali più compatti, pulsante Setup, scorrimento col dito tra le pagine.

## v7 · Interfaccia
- Indietro sotto il tasto Home, testo del disegno a schermo intero che ruota con il disegno, Setup riordinato, in italiano «pesi» al posto di «slug».

## v6 · Colori
- Logo, titolo e pulsanti seguono il colore principale; tema scuro anche per i controlli del telefono.

## v5 · Avviso aggiornamenti
- Barra «Nuova versione disponibile → Aggiorna» quando arriva una nuova versione.

## v4 · Prima pubblicazione
- App installabile e utilizzabile offline da un indirizzo web.

## v2–v3 · Backup
- Esporta e importa tutti i modelli (con immagini) in un file, da salvare su telefono, iCloud, Google Drive o Dropbox.
- Dopo le modifiche l'app chiede di salvare un backup; avviso finché manca.
- Dati versionati (`schema: 1`) con migrazione automatica.

## v1 · Prima versione
- Scelta della configurazione di ballast in base al vento (0–10 m/s), ΔCdG come prima informazione, pianta animata dei pesi, archivio modelli con calibrazione dell'immagine, Setup, guida e aiuti; italiano, inglese e francese.
