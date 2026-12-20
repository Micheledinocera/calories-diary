# Implementazione — compare-meals

Scelte prese durante l'implementazione, non discusse una per una con l'utente:

- **Una sola pagina**, `/pasti-preferiti/confronto`. Query: `piatti` (id separati da virgola); dalla giornata anche `giorno`, `tipo` e `pasto` (id, se il pasto è salvato). L'URL tiene lo stato: indietro e ricarica funzionano.
- **Quanti**: dalla giornata il pasto attuale più **al massimo 2 piatti** (tre colonne stanno su un telefono); dalla schermata dei piatti da 2 a **3 piatti**.
- **Righe**: kcal, carboidrati, proteine, grassi, arrotondati come nel resto dell'app. Evidenziati in verde **le kcal più basse e le proteine più alte**; carboidrati e grassi non hanno un "meglio" assoluto e restano neutri. Nessuna evidenza con una sola colonna o se i valori mostrati sono uguali.
- **Giornata**: kcal del giorno togliendo il pasto attuale e aggiungendo il piatto, con lo scarto dal fabbisogno ("1.183 in meno", verde, o rosso se oltre). Nella giornata i totali di un piatto **escludono gli alimenti archiviati dall'utente**, perché il diario li salta; il sottotitolo lo dice ("2 alimenti, 1 archiviati esclusi").
- **Usa questo**: chiede conferma solo se il pasto ha già alimenti ("Sostituire pranzo?"), poi una sola scrittura: `POST /diario/:giorno/preferiti` con il nuovo campo `sostituisci: true`, che toglie le voci del pasto (riportando giù l'uso dei loro alimenti, come "svuota") e aggiunge quelle del piatto. Il pasto resta lo stesso (stesso id e posizione), si collega al piatto e il piatto conta un uso. Poi si torna alla giornata, già aggiornata.
- **Dalla giornata**: pulsante "Confronta" sotto ogni pasto, accanto ad "Aggiungi alimento", visibile solo quando la giornata è modificabile. I piatti si aggiungono con lo stesso foglio di "Aggiungi preferito" (con il titolo "Confronta con pranzo"), si tolgono con la X sotto il nome.
- **Dalla schermata dei piatti**: "Confronta" accanto a "Nuovo" mette l'elenco in selezione (spunte, oltre 3 le altre si disattivano), "Annulla" esce; il pulsante "Confronta N piatti" resta in basso, sopra la barra del telefono.
- Provato nel browser (viewport del telefono) con un utente demo locale e tre piatti: confronto dal pranzo, "Usa questo" (pranzo sostituito, giornata come prevista), selezione e confronto dalla schermata dei piatti.
