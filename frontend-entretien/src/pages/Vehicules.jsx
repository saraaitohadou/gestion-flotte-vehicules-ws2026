import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, messageErreur } from "../api.js";
import { useAuth } from "../components/AuthContext.jsx";
import { ROLES } from "../roles.js";
import { formatKm, peutPlanifierEntretien, VEHICULE_BADGES } from "../utils.js";

const listeVehicules = (reponse) => {
  const liste = Array.isArray(reponse) ? reponse : (reponse?.data ?? []);
  return Array.isArray(liste) ? liste : [];
};

export default function Vehicules() {
  const { user } = useAuth();
  const estAdmin = user?.role === ROLES.ADMIN;
  const [vehicules, setVehicules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [recherche, setRecherche] = useState("");
  const [tentative, setTentative] = useState(0);

  useEffect(() => {
    let actif = true;
    setLoading(true);
    setError("");
    api.vehicules()
      .then((r) => { if (actif) setVehicules(listeVehicules(r)); })
      .catch((e) => {
        if (!actif) return;
        setVehicules([]);
        setError(messageErreur(e, "charger les véhicules"));
      })
      .finally(() => { if (actif) setLoading(false); });
    return () => { actif = false; };
  }, [tentative]);

  const filtre = recherche.trim().toLocaleLowerCase("fr-FR");
  const visibles = vehicules.filter((v) => {
    if (!filtre) return true;
    return [v.immatriculation, v.marque, v.modele]
      .filter(Boolean)
      .some((valeur) => String(valeur).toLocaleLowerCase("fr-FR").includes(filtre));
  });

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Véhicules</h1>
          <p className="muted">
            {loading ? "Chargement..." : `${visibles.length} véhicule${visibles.length > 1 ? "s" : ""}`}
          </p>
        </div>
        {estAdmin && <Link className="btn btn-primary" to="/entretien/nouveau">+ Nouvel entretien</Link>}
      </div>

      {error && (
        <p className="alert alert-bad" role="alert" data-testid="vehicules-error">
          {error}{" "}
          <button type="button" className="btn btn-sm" onClick={() => setTentative((n) => n + 1)}>
            Réessayer
          </button>
        </p>
      )}

      <section className="filters" aria-label="Recherche de véhicule">
        <label className="field grow">
          <span>Rechercher un véhicule</span>
          <input
            type="search"
            placeholder="Immatriculation, marque ou modèle"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
          />
        </label>
        {recherche && (
          <button type="button" className="btn btn-ghost" onClick={() => setRecherche("")}>Effacer</button>
        )}
      </section>

      <div className="table-wrap">
        {loading ? (
          <div style={{ padding: 20 }} className="skeleton-stack" aria-busy="true" aria-label="Chargement des véhicules">
            <div className="skeleton-line" />
            <div className="skeleton-line" />
            <div className="skeleton-line" />
          </div>
        ) : visibles.length === 0 ? (
          <div className="empty-box">
            <h3>Aucun véhicule trouvé</h3>
            <p>{recherche ? "Aucun véhicule ne correspond à votre recherche." : "Aucun véhicule disponible."}</p>
            {recherche && (
              <button type="button" className="btn" onClick={() => setRecherche("")}>Effacer la recherche</button>
            )}
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Immatriculation</th>
                <th>Marque / modèle</th>
                <th>Kilométrage</th>
                <th>Statut</th>
                {estAdmin && <th className="right">Action</th>}
              </tr>
            </thead>
            <tbody>
              {visibles.map((v) => {
                const autorise = peutPlanifierEntretien(user?.role, v);
                const badge = VEHICULE_BADGES[String(v.statut ?? "").toUpperCase()] ?? { label: v.statut ?? "-", tone: "mute" };
                const lien = `/entretien/nouveau?vehicule_id=${encodeURIComponent(v.id)}&source=vehicules`;
                return (
                  <tr key={v.id}>
                    <td><strong>{v.immatriculation ?? `#${v.id}`}</strong></td>
                    <td>{[v.marque, v.modele].filter(Boolean).join(" ") || "-"}</td>
                    <td>{formatKm(v.kilometrage)}</td>
                    <td><span className={`badge badge-${badge.tone}`}>{badge.label}</span></td>
                    {estAdmin && (
                      <td className="right">
                        {autorise ? (
                          <Link className="btn btn-sm btn-primary" to={lien}>Planifier un entretien</Link>
                        ) : (
                          <span className="muted small" title="Statut interdit pour la création d'un entretien">Indisponible</span>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
