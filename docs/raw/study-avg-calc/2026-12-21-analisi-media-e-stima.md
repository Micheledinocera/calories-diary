# Analisi — media di un periodo e fabbisogno stimato

## Media di un periodo — check veloce: ok

`mediaKcal` (`apps/web/app/utils/diario.ts`): somma delle kcal dei giorni con kcal > 0 diviso il loro numero. Usata da `MediaPeriodo.vue`, export e link pubblico.

- Escludere i giorni vuoti è giusto: un giorno non registrato non è un digiuno.
- La UI dice su quanti giorni si basa ("5 giorni registrati su 7"), quindi il limite è trasparente.
- Limite noto e accettato: un giorno registrato a metà conta come completo. Non si può distinguere senza un segnale esplicito ("giornata completa"), che oggi non c'è.

Nessuna modifica proposta.

## Fabbisogno stimato — com'è oggi

`apps/api/src/modules/obiettivi/stima.ts`: **stima = media kcal dei giorni registrati − pendenza dei minimi quadrati del peso (kg/giorno) × 7.700**, arrotondata a 50. Periodo: dalla prima pesata entro 3 mesi dall'ultima, fino all'ultima. Soglie: 3 pesate, 14 giorni registrati, risultato tra 500 e 10.000.

Punti di forza:

- Bilancio energetico sui dati reali dell'utente: è il metodo dei calcolatori "adattivi", migliore delle formule (Mifflin-St Jeor ecc.) quando ci sono dati.
- **Corregge da solo la sotto-stima sistematica** delle porzioni: se l'utente registra sempre il 10% in meno, anche la stima esce il 10% più bassa, ed è proprio il numero da usare come obiettivo con lo stesso modo di registrare.
- La regressione su tutte le pesate è molto meglio della differenza tra due pesate.

## Punti deboli

1. **Soglie troppo basse rispetto al rumore del peso** (il problema principale). Il peso oscilla di ~0,5–1 kg al giorno (acqua, sale, intestino). L'errore della pendenza è σ / √Σ(x − x̄)²:
   - 3 pesate a 0, 7, 14 giorni, σ = 0,7 kg → errore ≈ 0,07 kg/giorno → **± ~550 kcal**;
   - pesate settimanali per 8 settimane → ± ~110 kcal;
   - pesata quotidiana per 90 giorni → ± ~20 kcal.

   Con le soglie minime la stima compare ma può sbagliare di centinaia di kcal, e mostrata "arrotondata a 50" sembra più precisa di quanto sia. Manca anche una durata minima del periodo: 14 giorni registrati possono stare in 14 giorni di calendario.
2. **Media su 3 mesi, ritardo rispetto ai cambiamenti**: se l'alimentazione o il peso cambiano (passaggio da mantenimento a dieta, adattamento metabolico, peso più basso), la stima resta legata al trimestre intero. Una retta su 3 mesi con due fasi diverse dà anche una pendenza che non corrisponde alla variazione reale di peso tra inizio e fine.
3. **7.700 kcal/kg vale per il grasso**: nelle prime settimane di una dieta (o dopo un cambio forte di carboidrati/sale) si perdono acqua e glicogeno, con molte meno kcal per kg: la pendenza è gonfiata e la stima esce **troppo alta**. Su periodi lunghi l'effetto si diluisce.
4. **Giorni non registrati assunti "nella media"**: la media esclude i giorni vuoti, ma il peso risente anche di quelli. Se i giorni saltati sono quelli in cui si mangia di più (caso tipico), la stima esce troppo bassa. Oggi la percentuale di copertura (giorni registrati / giorni del periodo) non entra né nelle soglie né nel messaggio.
5. Dettaglio: le kcal dell'ultimo giorno (dopo l'ultima pesata) non hanno ancora effetto sul peso misurato; quelle prima della prima pesata sì. Effetto trascurabile su periodi lunghi.

## Alternative

- **A. Tenere il metodo, rendere le soglie oneste** (minimo intervento): durata minima del periodo (es. 28 giorni), copertura minima (es. 70–80% dei giorni registrati), calcolo dell'errore standard della pendenza e stima mostrata solo sotto una soglia di incertezza (es. ± 150 kcal), oppure mostrata come intervallo ("1.600–1.800 kcal").
- **B. Tendenza del peso con media mobile esponenziale** (come i calcolatori adattivi): peso "di tendenza" lisciato giorno per giorno, variazione = tendenza finale − tendenza iniziale, kcal con media pesata verso i giorni recenti. Segue meglio i cambiamenti e regge al rumore; più complesso da spiegare e testare.
- **C. Formula di partenza (Mifflin-St Jeor × livello di attività)** quando i dati non bastano: richiede sesso, età, altezza e attività, dati personali che oggi l'app non chiede. Utile solo come primo valore, poi la sostituisce la stima dai dati.

Proposta iniziale: **A** subito (piccolo, migliora molto l'affidabilità), valutare **B** dopo se la stima "insegue" male i cambi di fase. C solo se serve un fabbisogno ai nuovi utenti.

## Domande aperte

- Meglio nascondere la stima quando è incerta, o mostrarla sempre con un intervallo?
- Che durata minima e che copertura minima sono accettabili per l'utente (quanto aspettare prima di vedere una stima)?
- Conviene pesare di più le settimane recenti (B), o la stima deve restare la media semplice del trimestre?
