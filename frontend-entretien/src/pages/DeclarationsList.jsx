import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../components/AuthContext.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { useToast } from "../components/Toast.jsx";
import { ROLES } from "../roles.js";
import { formatCategorie, formatKm } from "../utils.js";

const TONES = { DECLAREE: "warn", TRAITEE: "ok", REJETEE: "mute" };
const LABELS = { DECLAREE: "Déclarée", TRAITEE: "Traitée", REJETEE: "Rejetée" };
const dt = (iso) => (iso ? new Date(iso).toLocaleString("fr-FR") : "-");

function DeclBadge({ statut }) {
  return <span className={`badge badge-${TONES[statut] ?? "mute"}`}>{LABELS[statut] ?? statut}</span>;
}

// gestion=true : page ADMIN avec boutons de traitement ; sinon "Mes déclarations" du chauffeur
export default function DeclarationsList({ gestion }) {
  const { user } = useAuth();
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [filtre, setFiltre] = useState(gestion ? "DECLAREE" : "");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");
  const [rejet, setRejet] = useState(null);
  const [motif, setMotif] = useState("");

  const charger = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.declarations({ statut: filtre });
      let data = res.data ?? [];
      if (!gestion && user?.role === ROLES.CHAUF) {
        data = data.filter((d) => String(d.chauffeur_id) === String(user.username));
      }
      setRows(data);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [filtre, gestion, user]);

  useEffect(() => { charger(); }, [charger]);

  const agir = async (d, fn, msg) => {
    setBusy(d.id);
    setError("");
    try {
      await fn(d.id);
      toast(msg);
      setRejet(null);
      setMotif("");
      await charger();
    } catch (e) {
      setRejet(null);
      setError(e.code ? `${e.message} (${e.code})` : e.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{gestion ? "Déclarations de panne" : "Mes déclarations"}</h1>
          <p className="muted">{loading ? "Chargement..." : `${rows.length} déclaration${rows.length > 1 ? "s" : ""}`}</p>
        </div>
        {!gestion && user?.role === ROLES.CHAUF && (
          <Link className="btn btn-primary" to="/pannes/nouvelle">+ Déclarer une panne</Link>
        )}
      </div>

      <section className="filters" aria-label="Filtre des déclarations">
        <label className="field">
          <span>Statut</span>
          <select value={filtre} onChange={(e) => setFiltre(e.target.value)}>
            <option value="">Tous</option>
            {Object.entries(LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        {filtre && (
          <button type="button" className="btn btn-ghost" onClick={() => setFiltre("")}>Tous les statuts</button>
        )}
      </section>

      {error && <p className="alert alert-bad" role="alert">{error}</p>}

      <div className="table-wrap">
        {loading ? (
          <div style={{ padding: 20 }} className="skeleton-stack" aria-busy="true" aria-label="Chargement des déclarations">
            <div className="skeleton-line" />
            <div className="skeleton-line" />
            <div className="skeleton-line" />
          </div>
        ) : rows.length === 0 ? (
          <div className="empty-box">
            <h3>Aucune déclaration</h3>
            <p>{filtre ? "Aucune déclaration avec ce statut." : "Aucune déclaration de panne enregistrée."}</p>
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Véhicule</th>
                <th>Chauffeur</th>
                <th>Catégorie</th>
                <th>Description</th>
                <th>Kilométrage</th>
                <th>Statut</th>
                <th>Traitement</th>
                {gestion && <th className="right">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((d) => (
                <tr key={d.id}>
                  <td><strong>#{d.id}</strong></td>
                  <td>Véhicule #{d.vehicule_id}</td>
                  <td>
                    #{d.chauffeur_id}
                    {d.chauffeur_verifie === false && (
                      <span className="badge badge-warn" style={{ marginLeft: 6 }} title="Service Chauffeur injoignable lors de la déclaration">Non vérifié</span>
                    )}
                  </td>
                  <td>{formatCategorie(d.categorie)}</td>
                  <td style={{ maxWidth: 280 }}>{d.description}</td>
                  <td>{formatKm(d.kilometrage)}</td>
                  <td><DeclBadge statut={d.statut} /></td>
                  <td className="small">
                    {d.statut === "TRAITEE" && d.entretien_id && (
                      <>
                        {user?.role !== ROLES.CHAUF
                          ? <Link to={`/entretien/${d.entretien_id}`}>Entretien #{d.entretien_id}</Link>
                          : <>Entretien #{d.entretien_id}</>}
                        <br /><span className="muted">par {d.traite_par ?? "-"} · {dt(d.traite_at)}</span>
                      </>
                    )}
                    {d.statut === "REJETEE" && (
                      <>
                        <span className="muted">par {d.traite_par ?? "-"} · {dt(d.traite_at)}</span>
                        {d.motif_rejet && <><br />Motif : {d.motif_rejet}</>}
                      </>
                    )}
                    {d.statut === "DECLAREE" && <span className="muted">En attente</span>}
                  </td>
                  {gestion && (
                    <td className="right actions">
                      {d.statut === "DECLAREE" && (
                        <>
                          <button type="button" className="btn btn-sm btn-primary" disabled={busy === d.id} onClick={() => agir(d, (i) => api.prendreEnCharge(i), "Déclaration prise en charge.")}>
                            Prendre en charge
                          </button>
                          <button type="button" className="btn btn-sm btn-danger-ghost" disabled={busy === d.id} onClick={() => { setMotif(""); setRejet(d); }}>
                            Rejeter
                          </button>
                        </>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {rejet && (
        <ConfirmDialog
          title={`Rejeter la déclaration #${rejet.id} ?`}
          confirmLabel="Rejeter"
          busy={busy === rejet.id}
          onCancel={() => setRejet(null)}
          onConfirm={() => agir(rejet, (i) => api.rejeter(i, motif.trim() ? { motif: motif.trim() } : undefined), "Déclaration rejetée.")}
        >
          <label className="field">
            <span>Motif (optionnel)</span>
            <textarea rows="3" maxLength="500" placeholder="Précisez la raison du rejet…" value={motif} onChange={(e) => setMotif(e.target.value)} />
          </label>
        </ConfirmDialog>
      )}
    </>
  );
}
