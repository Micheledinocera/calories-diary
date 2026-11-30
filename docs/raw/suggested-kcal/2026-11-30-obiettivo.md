# Obiettivo — suggested-kcal

Studiamo una maniera per avere un fabbisogno suggerito dall'app.

Oggi il fabbisogno calorico giornaliero si inserisce a mano nella schermata **Obiettivi** (vedi [Prodotto](../../wiki/business/prodotto.md)).


## idea

in base ai pesi fatti e alle medie relative a quei periodi si può stimare a grandi linee qual’è il fabbisogno medio. 
Questo calcolo va fatto sugli ultimi n mesi (3?) e viene suggerito nella schermata dell’utente dove si seleziona il fabbisogno giornaliero ma senza segnalazioni invasive.

capire come ha senso fare questo calcolo, una prima idea è quello di calcolare la media delle calorie tra le 2 pesate presenti e “pesarle” rispetto alla differenza di peso. Se una giornata non ha presente il fabbisogno non viene contato nella media (sarà impreciso ma mi sembra il male minore) ad esempio se ho preso 2 pesi 1 di lunedì e 1 di venerdì ma non compare il fabbisogno di martedì la media verrà fatta solo sui fabbisogni mappati col numero di giorni relativo.