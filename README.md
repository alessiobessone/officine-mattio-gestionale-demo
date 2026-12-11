# Officine Mattio — DEMO del gestionale

Edizione dimostrativa autonoma, con 48 ordini, sei clienti e lavorazioni inventate. Si apre direttamente nella DEMO. Tutte le modifiche sono temporanee; **Ripristina DEMO** ricrea il campione iniziale.

## Avvio locale

Richiede Node.js 24 o successivo. Non occorre installare dipendenze.

```sh
npm start
```

Aprire http://127.0.0.1:4173. Per preparare i file statici:

```sh
npm run build
node scripts/serve.mjs --dist
```

## Funzioni dimostrative

Ordini, filtri e visualizzazioni, materiali mancanti/ricevuti, scalette reparti, ToDo, comunicazioni simulate, clienti e istruzioni, letture Virtual Lab inventate, assistenza, analisi, esportazioni e PDF situazione ordine per agente. Il banner **Presentazione DEMO** suggerisce una scaletta in italiano, inglese e francese.

Non sono inclusi backend, database, migrazioni, integrazioni operative, credenziali, storico Git o documenti interni. Autenticazione, email, backup e collegamenti ai servizi reali sono disabilitati. I PDF e gli export sono creati nel browser. Non inserire dati personali o aziendali reali nella dimostrazione.

## Consultazione e diritti

Il codice del progetto è reso visibile per consultazione. Non viene concessa una licenza di riuso del codice del progetto. Le librerie e i font di terzi mantengono le proprie licenze e attribuzioni, elencate in THIRD_PARTY_NOTICES.md. La presenza dei marchi nella dimostrazione non concede diritti sui marchi.

Questa edizione ha una cronologia autonoma e non contiene il repository del gestionale operativo.
