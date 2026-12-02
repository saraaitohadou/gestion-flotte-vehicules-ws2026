import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, messageErreur } from "../api.js";
import { StatusBadge, TypeBadge } from "../components/Badges.jsx";
import { useAuth } from "../components/AuthContext.jsx";
import { actionsDashboard, compterEtRecents, pourcentage } from "../dashboard.js";
import { LIBELLES, ROLES } from "../roles.js";
import { formatDate } from "../utils.js";

const REPARTITION = [
  { cle: "enCours", label: "En cours", tone: "warn" },
  { cle: "planifies", label: "Planifiés", tone: "info" },
  { cle: "termines", label: "Terminés", tone: "ok" },
];

export default function EntretienDashboard() {
  const { user } = useAuth();
  const role = user?.role;
  const estAdmin = role === ROLES.ADMIN;
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [tentative, setTentative] = useState(0);

  useEffect(() => {
    let actif = true;
    setError("");

    (async () => {
      try {
        // Une requête par statut : meta.total donne le compteur et data les
        // derniers entretiens de ce statut. On evite ainsi un appel en plus.
        const [planifies, enCours, termines] = await Promise.all([
          api.list({ statut: "PLANIFIE", per_page: 5 }),
          api.list({ statut: "EN_COURS", per_page: 5 }),
          api.list({ statut: "TERMINE", per_page: 5 }),
        ]);

        const { stats, recents } = compterEtRecents({
          PLANIFIE: planifies,
          EN_COURS: enCours,
          TERMINE: termines,
        });

        let declarations = 0;
        if (estAdmin) {
          const reponse = await api.declarations({ statut: "DECLAREE" });
          declarations = reponse?.data?.length ?? 0;
        }

        if (actif) setData({ ...stats, declarations, recents });
      } catch (e) {
        if (actif) setError(messageErreur(e, "charger le tableau de bord"));
      }
    })();

    return () => { actif = false; };
  }, [estAdmin, tentative]);

  const actions = actionsDashboard(role);
  const dateDuJour = new Date().toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const totalSuivi = data ? data.planifies + data.enCours + data.termines : 0;

  const kpis = data && [
    {
      to: "/entretien/liste?statut=EN_COURS",
      tone: "warn",
      label: "Entretiens en cours",
      valeur: data.enCours,
      detail: "interventions en atelier",
    },
    {
      to: "/entretien/liste?statut=PLANIFIE",
      tone: "info",
      label: "Entretiens planifiés",
      valeur: data.planifies,
      detail: "à démarrer",
    },
    {
      to: "/entretien/liste?statut=TERMINE",
      tone: "ok",
      label: "Entretiens terminés",
      valeur: data.termines,
      detail: "clôturés",
    },
    ...(estAdmin ? [{
      to: "/entretien/declarations",
      tone: data.declarations > 0 ? "bad" : "ok",
      label: "Déclarations à traiter",
      valeur: data.declarations,
      detail: data.declarations > 0 ? "pannes signalées" : "aucune en attente",
    }] : []),
  ];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Tableau de bord</h1>
          <p className="muted">
            Bonjour {user?.username ?? ""} · {LIBELLES[role] ?? "Utilisateur"} · {dateDuJour}
          </p>
        </div>
        {estAdmin && <Link className="btn btn-primary" to="/entretien/nouveau">+ Nouvel entretien</Link>}
      </div>

      {error && (
        <p className="alert alert-bad" role="alert">
          {error}{" "}
          <button type="button" className="btn btn-sm" onClick={() => setTentative((n) => n + 1)}>
            Réessayer
          </button>
        </p>
      )}

      {!data && !error && (
        <>
          <div className="kpis" aria-busy="true" aria-label="Chargement des indicateurs">
            <div className="skeleton-kpi" />
            <div className="skeleton-kpi" />
            <div className="skeleton-kpi" />
            {estAdmin && <div className="skeleton-kpi" />}
          </div>
          <div className="panel skeleton-stack" aria-busy="true" aria-label="Chargement de l'activité">
            <div className="skeleton-line" />
            <div className="skeleton-line" />
          </div>
        </>
      )}

      {data && (
        <>
          <div className="kpis">
            {kpis.map((c) => (
              <Link key={c.label} className={`kpi kpi-${c.tone}`} to={c.to}>
                <span>{c.label}</span>
                <span className="kpi-value">{c.valeur}</span>
                <span className="small muted">{c.detail}</span>
              </Link>
            ))}
          </div>

          <div className="grid-2">
            <section className="panel" aria-labelledby="actions-titre">
              <div className="panel-head">
                <h2 id="actions-titre">À faire maintenant</h2>
                <span className="muted small">{LIBELLES[role] ?? "Utilisateur"}</span>
              </div>
              <div className="action-list">
                {actions.map((a) => (
                  <Link key={a.to} to={a.to} className="action-item">
                    <span>
                      <strong>{a.label}</strong>
                      <span className="muted small block">{a.description}</span>
                    </span>
                    <span className="action-arrow" aria-hidden="true">→</span>
                  </Link>
                ))}
              </div>
            </section>

            <section className="panel" aria-labelledby="repartition-titre">
              <h2 id="repartition-titre">Répartition</h2>
              <div className="bars">
                {REPARTITION.map(({ cle, label, tone }) => {
                  const pct = pourcentage(data[cle], totalSuivi);
                  return (
                    <div key={cle} className="bar-row">
                      <div className="bar-labels">
                        <span>{label}</span>
                        <strong className="tabular">{data[cle]}</strong>
                      </div>
                      <div className="bar-track" role="img" aria-label={`${label} : ${pct}%`}>
                        <div className={`bar-fill bar-fill-${tone}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="muted small" style={{ marginTop: 14, marginBottom: 0 }}>
                Total suivi : {totalSuivi} entretien{totalSuivi > 1 ? "s" : ""} non archivé{totalSuivi > 1 ? "s" : ""}.
              </p>
            </section>
          </div>

          <section className="panel" aria-labelledby="recents-titre">
            <div className="panel-head">
              <h2 id="recents-titre">Derniers entretiens</h2>
              <Link className="btn btn-sm" to="/entretien/liste">Voir tout</Link>
            </div>

            {data.recents.length === 0 ? (
              <div className="empty-box">
                <h3>Aucun entretien pour le moment</h3>
                <p>
                  {estAdmin
                    ? "Planifiez le premier entretien pour suivre l'activité du parc."
                    : "Les entretiens planifiés par l'administrateur apparaîtront ici."}
                </p>
                {estAdmin && <Link className="btn btn-primary" to="/entretien/nouveau">+ Nouvel entretien</Link>}
              </div>
            ) : (
              <div className="table-wrap" style={{ marginBottom: 0 }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Véhicule</th>
                      <th>Type</th>
                      <th>Date</th>
                      <th>Statut</th>
                      <th className="right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recents.map((e) => (
                      <tr key={e.id}>
                        <td><strong>#{e.id}</strong></td>
                        <td>Véhicule #{e.vehicule_id}</td>
                        <td><TypeBadge type={e.type} /></td>
                        <td>{formatDate(e.date_entretien)}</td>
                        <td><StatusBadge statut={e.statut} /></td>
                        <td className="right">
                          <Link className="btn btn-sm" to={`/entretien/${e.id}`}>Détails</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}
