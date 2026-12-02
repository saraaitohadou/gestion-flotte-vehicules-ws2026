import { ROLES } from "./roles.js";

export const STATUTS = {
  PLANIFIE: { label: "Planifié", tone: "info" },
  EN_COURS: { label: "En cours", tone: "warn" },
  TERMINE:  { label: "Terminé", tone: "ok" },
  ANNULE:   { label: "Annulé", tone: "mute" },
};

export const TYPES = {
  PREVENTIF: { label: "Préventif", tone: "info" },
  CORRECTIF: { label: "Correctif", tone: "bad" },
};

export const CATEGORIES = {
  PREVENTIF: ["VIDANGE", "PNEUS", "FREINS", "VISITE_TECHNIQUE"],
  CORRECTIF: ["PANNE", "REPARATION"],
};

export const CATEGORIE_LABELS = {
  VIDANGE: "Vidange",
  PNEUS: "Pneus",
  FREINS: "Freins",
  VISITE_TECHNIQUE: "Visite technique",
  PANNE: "Panne",
  REPARATION: "Réparation",
};

export const formatCategorie = (cat) => CATEGORIE_LABELS[cat] ?? cat;

// Miroir de VehiculeClient::STATUTS_INTERDITS_ENTRETIEN (côté API Entretien).
// Un véhicule DISPONIBLE ou EN_MAINTENANCE peut recevoir un entretien.
export const STATUTS_VEHICULE_INTERDITS_ENTRETIEN = ["HORS_SERVICE", "ARCHIVE", "EN_MISSION"];

export const peutCreerEntretien = (vehicule) =>
  Boolean(vehicule) &&
  !STATUTS_VEHICULE_INTERDITS_ENTRETIEN.includes(String(vehicule.statut ?? "").toUpperCase());

// Seul l'ADMINISTRATEUR peut creer un entretien (routes/api.php : POST /entretiens).
// L'UI ne doit donc jamais proposer ce champ/ce bouton a un gestionnaire.
export const peutPlanifierEntretien = (role, vehicule) =>
  role === ROLES.ADMIN && peutCreerEntretien(vehicule);

export const VEHICULE_BADGES = {
  DISPONIBLE: { label: "Disponible", tone: "ok" },
  EN_MAINTENANCE: { label: "En maintenance", tone: "info" },
  EN_MISSION: { label: "En mission", tone: "warn" },
  HORS_SERVICE: { label: "Hors service", tone: "bad" },
  ARCHIVE: { label: "Archivé", tone: "mute" },
};

export const formatDate = (iso) =>
  iso ? new Date(`${iso}T00:00:00`).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) : "-";

export const formatMoney = (n) =>
  new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n ?? 0) + " MAD";

export const formatKm = (n) => (n == null ? "-" : new Intl.NumberFormat("fr-FR").format(n) + " km");
