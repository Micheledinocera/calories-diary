# Obiettivo — compare-meals

Una schermata di confronto (compare). L'utente all'inizio pensava agli alimenti, poi ha deciso: **solo i piatti** (pasti preferiti), "così anche le quantità sono bloccate e non ci sono casini".

Scopo principale, nelle parole dell'utente: vederlo **nella schermata del giorno, vicino a ogni pasto**: "questo risolve il problema che se ho sforato un giorno e voglio aggiustarmi non devo togliere e mettere piatti in continuazione". E **nella schermata dei piatti**.

Decisioni dell'utente (2026-12-20):

- **Vista a colonne affiancate**: una colonna per piatto, una riga per valore (kcal e macro), con il valore migliore evidenziato (meno kcal, più proteine).
- **Dalla giornata**: si confrontano il **pasto attuale** e 1-2 piatti scelti; in fondo una riga **"Giornata"** con le kcal del giorno se il pasto fosse sostituito da quel piatto, rispetto al fabbisogno.
- **"Usa questo"**: sotto ogni piatto, sostituisce il pasto con il piatto in un colpo solo (svuota e riempie), dopo una conferma.
- **Dalla schermata dei piatti**: "Confronta" mette l'elenco in modalità selezione, si spuntano 2-3 piatti e si preme "Confronta".
