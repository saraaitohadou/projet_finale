import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, messageErreur } from "../api.js";
import { useAuth } from "../components/AuthContext.jsx";
import { StatusBadge, TypeBadge } from "../components/Badges.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { useToast } from "../components/Toast.jsx";
import { ROLES } from "../roles.js";
import { formatCategorie, formatDate, formatKm, formatMoney } from "../utils.js";

const dt = (iso) => (iso ? new Date(iso).toLocaleString("fr-FR") : "-");

export default function EntretienDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [e, setE] = useState(null);
  const [vehicule, setVehicule] = useState(null);
  const [historique, setHistorique] = useState([]);
  const [erreurHistorique, setErreurHistorique] = useState("");
  const [carburant, setCarburant] = useState(null);
  const [erreurCarburant, setErreurCarburant] = useState("");
  const [chargementCarburant, setChargementCarburant] = useState(false);
  const [onglet, setOnglet] = useState("infos");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null); // "annuler" | "archiver"

  const charger = useCallback(async () => {
    setLoading(true);
    setError("");
    setErreurHistorique("");
    try {
      const { data } = await api.get(id);
      setE(data);
      try {
        const v = await api.vehicule(data.vehicule_id);
        setVehicule(v.data ?? null);
      } catch {
        setVehicule(null);
      }
      try {
        const h = await api.historiqueVehicule(data.vehicule_id);
        setHistorique(h.data ?? []);
      } catch (err) {
        setHistorique([]);
        setErreurHistorique(messageErreur(err, "charger l'historique du véhicule"));
      }

      setChargementCarburant(true);
      setErreurCarburant("");
      try {
        const c = await api.carburantVehicule(data.vehicule_id);
        setCarburant(c.data ?? null);
      } catch (err) {
        setCarburant(null);
        setErreurCarburant(messageErreur(err, "charger les statistiques carburant"));
      } finally {
        setChargementCarburant(false);
      }
    } catch (err) {
      setError(messageErreur(err, "charger l'entretien"));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { charger(); }, [charger]);

  const agir = async (fn, message, redirect) => {
    setBusy(true);
    setError("");
    try {
      await fn();
      toast(message);
      setConfirm(null);
      if (redirect) navigate(redirect);
      else await charger();
    } catch (err) {
      setConfirm(null);
      setError(messageErreur(err, "réaliser l'action"));
    } finally {
      setBusy(false);
    }
  };

  if (loading && !e) {
    return (
      <div className="panel skeleton-stack" aria-busy="true" aria-label="Chargement de l'entretien">
        <div className="skeleton-line" />
        <div className="skeleton-line" />
        <div className="skeleton-line" />
      </div>
    );
  }
  if (!e) {
    return (
      <>
        <p className="alert alert-bad" role="alert">{error || "Entretien introuvable."}</p>
        <Link className="btn" to="/entretien/liste">← Retour à la liste</Link>
      </>
    );
  }

  const estAdmin = user?.role === ROLES.ADMIN;
  const estGestionnaire = user?.role === ROLES.GEST;
  const actif = !e.archive && ["PLANIFIE", "EN_COURS"].includes(e.statut);
  const archivable = estAdmin && !e.archive && ["TERMINE", "ANNULE"].includes(e.statut);

  const ligne = (label, valeur) => (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "9px 0", borderTop: "1px solid var(--line)" }}>
      <span className="muted">{label}</span><strong className="tabular">{valeur}</strong>
    </div>
  );

  return (
    <>
      <div className="page-head">
        <div>
          <Link className="back" to="/entretien/liste">← Retour à la liste</Link>
          <h1>Entretien #{e.id}</h1>
          <p style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 6, flexWrap: "wrap" }}>
            <TypeBadge type={e.type} /> <StatusBadge statut={e.statut} />
            {e.archive && <span className="badge badge-mute">Archivé</span>}
          </p>
        </div>
        <div className="actions">
          {estGestionnaire && e.statut === "PLANIFIE" && !e.archive && (
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => agir(() => api.demarrer(e.id), "Entretien démarré.")}>Démarrer</button>
          )}
          {estGestionnaire && e.statut === "EN_COURS" && !e.archive && (
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => agir(() => api.terminer(e.id), "Entretien terminé.")}>Terminer</button>
          )}
          {actif && <button type="button" className="btn btn-danger-ghost" disabled={busy} onClick={() => setConfirm("annuler")}>Annuler l&apos;entretien</button>}
          {actif && <Link className="btn" to={`/entretien/${e.id}/modifier`}>Modifier</Link>}
          {archivable && <button type="button" className="btn" disabled={busy} onClick={() => setConfirm("archiver")}>Archiver</button>}
        </div>
      </div>

      {error && <p className="alert alert-bad" role="alert">{error}</p>}

      <div className="tabs" role="tablist" aria-label="Sections de l'entretien">
        <button type="button" role="tab" aria-selected={onglet === "infos"} className={`tab-btn ${onglet === "infos" ? "active" : ""}`} onClick={() => setOnglet("infos")}>
          Informations
        </button>
        <button type="button" role="tab" aria-selected={onglet === "histo"} className={`tab-btn ${onglet === "histo" ? "active" : ""}`} onClick={() => setOnglet("histo")}>
          Historique du véhicule #{e.vehicule_id} ({historique.length})
        </button>
        <button type="button" role="tab" aria-selected={onglet === "statuts"} className={`tab-btn ${onglet === "statuts" ? "active" : ""}`} onClick={() => setOnglet("statuts")}>
          Statuts ({e.historique?.length ?? 0})
        </button>
        <button type="button" role="tab" aria-selected={onglet === "carburant"} className={`tab-btn ${onglet === "carburant" ? "active" : ""}`} onClick={() => setOnglet("carburant")}>
          Carburant
        </button>
      </div>

      {onglet === "infos" && (
        <div className="grid-2">
          <div className="panel">
            <h2>Détails</h2>
            {ligne("Véhicule", vehicule?.immatriculation ? `${vehicule.immatriculation} (#${e.vehicule_id})` : `#${e.vehicule_id}`)}
            {ligne("Statut véhicule", vehicule
              ? `${vehicule.statut} (${formatKm(vehicule.kilometrage)})`
              : "État indisponible")}
            {ligne("Catégorie", formatCategorie(e.categorie))}
            {ligne("Date", formatDate(e.date_entretien))}
            {ligne("Kilométrage", formatKm(e.kilometrage))}
            {ligne("Coût", formatMoney(e.cout))}
            {ligne("Prochaine échéance", `${formatDate(e.prochaine_echeance?.date)} / ${formatKm(e.prochaine_echeance?.kilometrage)}`)}
            {e.description && (
              <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--line)" }}>
                <span className="muted small block" style={{ marginBottom: 4 }}>Description</span>
                <p style={{ margin: 0 }}>{e.description}</p>
              </div>
            )}
          </div>
          <div className="panel">
            <h2>Suivi</h2>
            {ligne("Début", dt(e.date_debut))}
            {ligne("Fin", dt(e.date_fin))}
            {ligne("Créé par", e.responsables?.cree_par ?? "-")}
            {ligne("Démarré par", e.responsables?.demarre_par ?? "-")}
            {ligne("Terminé par", e.responsables?.termine_par ?? "-")}
            {ligne("Annulé par", e.responsables?.annule_par ?? "-")}
            {ligne("Archivé par", e.responsables?.archive_par ?? "-")}
          </div>
        </div>
      )}

      {onglet === "statuts" && (
        <div className="panel">
          {(e.historique ?? []).length === 0 ? <p className="muted">Aucun changement de statut enregistré.</p> : (
            <ol style={{ margin: 0, paddingLeft: 20 }}>
              {e.historique.map((h, i) => (
                <li key={i} style={{ padding: "8px 0" }}>
                  <strong>{h.ancien_statut ? `${h.ancien_statut} → ${h.nouveau_statut}` : `Créé (${h.nouveau_statut})`}</strong>
                  <span className="muted"> · par {h.action_par ?? "-"} · {dt(h.date)}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      {onglet === "histo" && (
        <div className="table-wrap">
          {erreurHistorique && <p className="alert alert-bad" style={{ margin: 16 }} role="alert">{erreurHistorique}</p>}
          {historique.length === 0 ? <p className="muted" style={{ padding: 24 }}>Aucun entretien pour ce véhicule.</p> : (
            <table className="table">
              <thead>
                <tr>
                  <th>#</th><th>Type</th><th>Catégorie</th><th>Date</th><th>Kilométrage</th><th>Statut</th><th className="right">Action</th>
                </tr>
              </thead>
              <tbody>
                {historique.map((h) => (
                  <tr key={h.id} style={{ background: h.id === e.id ? "var(--info-bg)" : undefined }}>
                    <td>#{h.id}</td>
                    <td><TypeBadge type={h.type} /></td>
                    <td>{formatCategorie(h.categorie)}</td>
                    <td>{formatDate(h.date_entretien)}</td>
                    <td>{formatKm(h.kilometrage)}</td>
                    <td><StatusBadge statut={h.statut} /></td>
                    <td className="right"><Link className="btn btn-sm" to={`/entretien/${h.id}`}>Détails</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {onglet === "carburant" && (
        <div className="panel">
          <h2>Statistiques carburant — véhicule #{e.vehicule_id}</h2>
          {erreurCarburant ? (
            <p className="alert alert-bad" role="alert">{erreurCarburant}</p>
          ) : chargementCarburant ? (
            <div className="skeleton-stack" aria-busy="true">
              <div className="skeleton-line" />
              <div className="skeleton-line" />
            </div>
          ) : carburant ? (
            <>
              {ligne("Pleins", carburant.nombre_pleins)}
              {ligne("Total", `${Number(carburant.total_litres).toLocaleString("fr-FR")} L`)}
              {ligne("Coût total", formatMoney(carburant.cout_total))}
              {ligne("Distance", formatKm(carburant.distance_km))}
              {ligne("Consommation", carburant.consommation_l_100km == null ? "-" : `${carburant.consommation_l_100km} L/100 km`)}
              {ligne("Coût au km", carburant.cout_au_km == null ? "-" : `${carburant.cout_au_km} MAD/km`)}
            </>
          ) : (
            <p className="muted">Aucune statistique carburant disponible.</p>
          )}
        </div>
      )}

      {confirm === "annuler" && (
        <ConfirmDialog
          title="Annuler l'entretien ?"
          confirmLabel="Annuler l'entretien"
          busy={busy}
          onCancel={() => setConfirm(null)}
          onConfirm={() => agir(() => api.annuler(e.id), "Entretien annulé.")}
        >
          <p>Le statut passera à <strong>Annulé</strong>. Cette action est définitive.</p>
        </ConfirmDialog>
      )}
      {confirm === "archiver" && (
        <ConfirmDialog
          title="Archiver l'entretien ?"
          confirmLabel="Archiver"
          tone="primary"
          busy={busy}
          onCancel={() => setConfirm(null)}
          onConfirm={() => agir(() => api.archiver(e.id), "Entretien archivé.", "/entretien/liste")}
        >
          <p>L&apos;entretien sera déplacé dans les archives sans suppression de données.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
