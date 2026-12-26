# Meteo vicino a te

Piccola app meteo in italiano che funziona direttamente nel browser: cerca una città oppure autorizza la posizione del dispositivo. Mostra condizioni attuali, previsioni di oggi e dei due giorni successivi, temperature minime/massime e media giornaliera, probabilità di pioggia, alba/tramonto, vento, umidità, UV e una stima della fase e dell'illuminazione lunare.

## Avvio

Apri `index.html` in un browser moderno. Per la geolocalizzazione, il browser richiede un contesto sicuro: usa HTTPS (per esempio GitHub Pages) oppure `localhost`. La ricerca per città non richiede autorizzazioni.

## Fonti e limiti

- Geocodifica e previsioni: [Open-Meteo](https://open-meteo.com/), senza chiave API. La temperatura media è calcolata dalle temperature orarie previste.
- Alba, tramonto e durata del giorno provengono dai dati giornalieri Open-Meteo.
- Fase e percentuale di illuminazione lunare sono stime calcolate nel browser; questa versione non fornisce orari di levata/tramonto della Luna.
- Questa prima versione usa un fornitore meteo, non confronta più servizi meteorologici indipendenti. Aggiungerne altri richiede integrazioni specifiche e, per alcuni, chiavi API.

## Pubblicazione

Il progetto è statico e si può pubblicare con GitHub Pages dalle impostazioni del repository, selezionando il branch `main` e la cartella `/ (root)`.
