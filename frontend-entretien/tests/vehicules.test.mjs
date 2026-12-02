import test from "node:test";
import assert from "node:assert/strict";

import { ROLES } from "../src/roles.js";
import { peutCreerEntretien, peutPlanifierEntretien, STATUTS_VEHICULE_INTERDITS_ENTRETIEN } from "../src/utils.js";

test("les statuts interdits mirrent ceux du backend Entretien", () => {
  assert.deepEqual(STATUTS_VEHICULE_INTERDITS_ENTRETIEN, ["HORS_SERVICE", "ARCHIVE", "EN_MISSION"]);
});

test("un vehicule disponible ou en maintenance accepte un entretien", () => {
  assert.equal(peutCreerEntretien({ id: 1, statut: "DISPONIBLE" }), true);
  assert.equal(peutCreerEntretien({ id: 2, statut: "EN_MAINTENANCE" }), true);
});

test("les vehicules hors service, archives ou en mission sont refuses", () => {
  for (const statut of STATUTS_VEHICULE_INTERDITS_ENTRETIEN) {
    assert.equal(peutCreerEntretien({ id: 1, statut }), false, statut);
  }
});

test("la comparaison des statuts ignore la casse et gere un vehicule absent", () => {
  assert.equal(peutCreerEntretien({ statut: "en_mission" }), false);
  assert.equal(peutCreerEntretien(null), false);
});

test("seul l'administrateur peut planifier un entretien depuis la liste des vehicules", () => {
  const disponible = { id: 1, statut: "DISPONIBLE" };

  assert.equal(peutPlanifierEntretien(ROLES.ADMIN, disponible), true);
  assert.equal(peutPlanifierEntretien(ROLES.GEST, disponible), false);
  assert.equal(peutPlanifierEntretien(ROLES.CHAUF, disponible), false);
  assert.equal(peutPlanifierEntretien(undefined, disponible), false);

  // Meme un administrateur ne peut pas planifier sur un vehicule interdit.
  assert.equal(peutPlanifierEntretien(ROLES.ADMIN, { id: 2, statut: "EN_MISSION" }), false);
});
