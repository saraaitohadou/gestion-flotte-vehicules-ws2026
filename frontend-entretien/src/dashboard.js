import { ROLES } from "./roles.js";

/**
 * Actions mises en avant sur le tableau de bord selon le role.
 * Le gestionnaire ne voit jamais "Nouvel entretien" : la creation est
 * reservee a l'administrateur (routes/api.php, POST /entretiens).
 */
export function actionsDashboard(role) {
  if (role === ROLES.ADMIN) {
    return [
      {
        to: "/entretien/nouveau",
        label: "Planifier un entretien",
        description: "Creer une intervention preventive ou corrective.",
      },
      {
        to: "/entretien/declarations",
        label: "Traiter les declarations",
        description: "Prendre en charge ou rejeter une panne signalee.",
      },
      {
        to: "/entretien/gestionnaires",
        label: "Gerer les gestionnaires",
        description: "Creer un compte ou reinitialiser un acces.",
      },
    ];
  }

  if (role === ROLES.GEST) {
    return [
      {
        to: "/entretien/liste?statut=PLANIFIE",
        label: "Demarrer un entretien",
        description: "Les entretiens planifies attendent votre validation.",
      },
      {
        to: "/entretien/liste?statut=EN_COURS",
        label: "Cloturer un entretien",
        description: "Renseigner la fin d'intervention et le kilometrage.",
      },
      {
        to: "/entretien/vehicules",
        label: "Consulter les vehicules",
        description: "Verifier la disponibilite avant une intervention.",
      },
    ];
  }

  return [];
}

const ORDRE_STATUTS = [
  ["PLANIFIE", "planifies"],
  ["EN_COURS", "enCours"],
  ["TERMINE", "termines"],
];

/**
 * Construit les compteurs et l'activite recente a partir des trois reponses
 * paginees (une par statut). Les listes sont deja triees par date decroissante
 * cote API ; on fusionne puis on retrie pour obtenir les N derniers entretiens.
 */
export function compterEtRecents(reponses, limite = 5) {
  const stats = { planifies: 0, enCours: 0, termines: 0 };
  const tous = [];
  const vus = new Set();

  for (const [statut, cle] of ORDRE_STATUTS) {
    const reponse = reponses?.[statut];
    stats[cle] = reponse?.meta?.total ?? reponse?.data?.length ?? 0;
    for (const entretien of reponse?.data ?? []) {
      if (entretien?.id != null) {
        if (vus.has(entretien.id)) continue;
        vus.add(entretien.id);
      }
      tous.push(entretien);
    }
  }

  tous.sort((a, b) => {
    const dateA = String(a?.date_entretien ?? "");
    const dateB = String(b?.date_entretien ?? "");
    if (dateA !== dateB) return dateB.localeCompare(dateA);
    return (b?.id ?? 0) - (a?.id ?? 0);
  });

  return { stats, recents: tous.slice(0, limite) };
}

/** Pourcentage arrondi, sans division par zero. */
export function pourcentage(valeur, total) {
  if (!total || total <= 0) return 0;
  return Math.round((valeur / total) * 100);
}
