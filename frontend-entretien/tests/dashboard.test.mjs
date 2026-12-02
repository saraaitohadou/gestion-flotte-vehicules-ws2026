import test from "node:test";
import assert from "node:assert/strict";

import { actionsDashboard, compterEtRecents, pourcentage } from "../src/dashboard.js";
import { ROLES } from "../src/roles.js";

test("l'administrateur voit les actions de creation et de traitement", () => {
  const actions = actionsDashboard(ROLES.ADMIN);
  const cibles = actions.map((a) => a.to);

  assert.ok(cibles.includes("/entretien/nouveau"));
  assert.ok(cibles.includes("/entretien/declarations"));
  assert.ok(cibles.includes("/entretien/gestionnaires"));
});

test("le gestionnaire ne se voit jamais proposer la creation d'un entretien", () => {
  const actions = actionsDashboard(ROLES.GEST);
  const cibles = actions.map((a) => a.to);

  assert.equal(cibles.includes("/entretien/nouveau"), false);
  assert.equal(cibles.includes("/entretien/declarations"), false);
  assert.ok(cibles.includes("/entretien/liste?statut=PLANIFIE"));
  assert.ok(cibles.includes("/entretien/liste?statut=EN_COURS"));
});

test("un role hors personnel n'a aucune action de tableau de bord", () => {
  assert.deepEqual(actionsDashboard(ROLES.CHAUF), []);
  assert.deepEqual(actionsDashboard(undefined), []);
});

test("les compteurs viennent de meta.total et les recents sont tries par date puis id", () => {
  const { stats, recents } = compterEtRecents({
    PLANIFIE: {
      meta: { total: 4 },
      data: [
        { id: 1, date_entretien: "2026-12-01", statut: "PLANIFIE" },
        { id: 2, date_entretien: "2026-11-20", statut: "PLANIFIE" },
      ],
    },
    EN_COURS: {
      meta: { total: 1 },
      data: [{ id: 3, date_entretien: "2026-12-02", statut: "EN_COURS" }],
    },
    TERMINE: {
      meta: { total: 7 },
      data: [
        { id: 4, date_entretien: "2026-12-01", statut: "TERMINE" },
        { id: 5, date_entretien: "2026-10-05", statut: "TERMINE" },
      ],
    },
  });

  assert.deepEqual(stats, { planifies: 4, enCours: 1, termines: 7 });
  assert.deepEqual(recents.map((e) => e.id), [3, 4, 1, 2, 5]);
});

test("les recents sont limites et les doublons sont ignores", () => {
  const { recents } = compterEtRecents(
    {
      PLANIFIE: { meta: { total: 1 }, data: [{ id: 9, date_entretien: "2026-12-01" }] },
      EN_COURS: { meta: { total: 1 }, data: [{ id: 9, date_entretien: "2026-12-01" }] },
      TERMINE: { meta: { total: 1 }, data: [{ id: 8, date_entretien: "2026-11-01" }] },
    },
    2,
  );

  assert.deepEqual(recents.map((e) => e.id), [9, 8]);
});

test("le pourcentage ne divise jamais par zero", () => {
  assert.equal(pourcentage(0, 0), 0);
  assert.equal(pourcentage(2, 5), 40);
  assert.equal(pourcentage(3, 3), 100);
});
