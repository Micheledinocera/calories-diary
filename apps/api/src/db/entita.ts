import { Alimento } from "../modules/alimenti/alimento.entity.js";
import { Porzione } from "../modules/alimenti/porzione.entity.js";
import { UsoAlimento } from "../modules/alimenti/uso-alimento.entity.js";
import { ProdottoCatalogo } from "../modules/catalogo/prodotto-catalogo.entity.js";
import { Condivisione } from "../modules/condivisioni/condivisione.entity.js";
import { Pasto } from "../modules/diario/pasto.entity.js";
import { Peso } from "../modules/diario/peso.entity.js";
import { Voce } from "../modules/diario/voce.entity.js";
import { PastoPreferito } from "../modules/pasti-preferiti/pasto-preferito.entity.js";
import { Tag } from "../modules/pasti-preferiti/tag.entity.js";
import { UsoPastoPreferito } from "../modules/pasti-preferiti/uso-pasto-preferito.entity.js";
import { VocePreferita } from "../modules/pasti-preferiti/voce-preferita.entity.js";
import { Utente } from "../modules/utenti/utente.entity.js";

/** Every entity of the app, one import per module. */
export const entita = [
  Utente,
  Pasto,
  Voce,
  Peso,
  ProdottoCatalogo,
  Alimento,
  Porzione,
  UsoAlimento,
  Condivisione,
  PastoPreferito,
  VocePreferita,
  Tag,
  UsoPastoPreferito,
];
