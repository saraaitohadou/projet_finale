import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import { CATEGORIES, STATUTS, formatDate, initiales, normaliser, permisEtat } from "../utils.js";
import { PermisBadge, StatusBadge } from "../components/Badges.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { useToast } from "../components/Toast.jsx";

const PAR_PAGE = 10;

export default function ChauffeursList() {
  const toast = useToast();
  const [params] = useSearchParams();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [q, setQ] = useState("");
  const [statut, setStatut] = useState(params.get("statut") ?? "");
  const [categorie, setCategorie] = useState("");
  const [permis, setPermis] = useState("");
  const [page, setPage] = useState(1);

  const [aSupprimer, setASupprimer] = useState(null);
  const [busy, setBusy] = useState(false);

  const charger = useCallback(() => {
    setLoading(true);
    api.list({ statut, categorie_permis: categorie })
      .then((data) => { setItems(Array.isArray(data) ? data : (data?.items ?? [])); setError(""); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [statut, categorie]);

  useEffect(() => { charger(); }, [charger]);
  useEffect(() => { setPage(1); }, [q, statut, categorie, permis]);

  const filtres = useMemo(() => {
    const terme = normaliser(q.trim());
    return items.filter((c) => {
      if (permis && permisEtat(c.date_expiration_permis).key !== permis) return false;
      if (!terme) return true;
      return normaliser([c.nom, c.prenom, c.cin, c.numero_permis, c.telephone].join(" ")).includes(terme);
    });
  }, [items, q, permis]);

  const pages = Math.max(1, Math.ceil(filtres.length / PAR_PAGE));
  const visibles = filtres.slice((page - 1) * PAR_PAGE, page * PAR_PAGE);
  const filtreActif = q || statut || categorie || permis;

  const reinitialiser = () => { setQ(""); setStatut(""); setCategorie(""); setPermis(""); };

  const supprimer = async () => {
    setBusy(true);
    try {
      await api.remove(aSupprimer.id_chauffeur);
      toast(`${aSupprimer.prenom} ${aSupprimer.nom} a été désactivé.`);
      setASupprimer(null);
      charger();
    } catch (e) {
      toast(e.message, "bad");
      setASupprimer(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Chauffeurs</h1>
          <p className="muted">{loading ? "Chargement..." : `${filtres.length} chauffeur${filtres.length > 1 ? "s" : ""}`}</p>
        </div>
        <Link className="btn btn-primary" to="/chauffeurs/nouveau">+ Ajouter un chauffeur</Link>
      </header>

      <section className="filters" aria-label="Recherche et filtres">
        <label className="field grow">
          <span>Rechercher</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom, prénom, CIN, n° de permis, téléphone" />
        </label>
        <label className="field">
          <span>Statut</span>
          <select value={statut} onChange={(e) => setStatut(e.target.value)}>
            <option value="">Tous</option>
            {["DISPONIBLE", "EN_MISSION", "EN_CONGE"].map((s) => <option key={s} value={s}>{STATUTS[s].label}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Catégorie de permis</span>
          <select value={categorie} onChange={(e) => setCategorie(e.target.value)}>
            <option value="">Toutes</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="field">
          <span>État du permis</span>
          <select value={permis} onChange={(e) => setPermis(e.target.value)}>
            <option value="">Tous</option>
            <option value="valide">Valide</option>
            <option value="bientot">Expire sous 30 jours</option>
            <option value="expire">Expiré</option>
          </select>
        </label>
        {filtreActif && <button type="button" className="btn btn-ghost" onClick={reinitialiser}>Effacer les filtres</button>}
      </section>

      {error && <p className="alert alert-bad" role="alert">{error}</p>}

      <div className="table-wrap">
        {loading ? (
          <div style={{ padding: 20 }} className="skeleton-stack" aria-busy="true" aria-label="Chargement des chauffeurs">
            <div className="skeleton-line" />
            <div className="skeleton-line" />
            <div className="skeleton-line" />
            <div className="skeleton-line" />
          </div>
        ) : visibles.length === 0 ? (
          <div className="empty-box">
            <div className="empty-icon-circle" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </div>
            <h3>{filtreActif ? "Aucun chauffeur trouvé" : "Aucun chauffeur enregistré"}</h3>
            <p>{filtreActif ? "Aucun chauffeur ne correspond aux critères sélectionnés." : "Ajoutez votre premier conducteur pour commencer."}</p>
            {filtreActif ? (
              <button type="button" className="btn" onClick={reinitialiser}>Effacer les filtres</button>
            ) : (
              <Link className="btn btn-primary" to="/chauffeurs/nouveau">+ Ajouter un chauffeur</Link>
            )}
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Chauffeur</th><th>CIN</th><th>Permis</th><th>Expiration</th><th>Véhicule</th><th>Statut</th><th className="right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((c) => (
                <tr key={c.id_chauffeur}>
                  <td>
                    <Link to={`/chauffeurs/${c.id_chauffeur}`} className="person">
                      <span className="avatar">{initiales(c)}</span>
                      <span><strong>{c.prenom} {c.nom}</strong><span className="muted small block">{c.telephone || "Pas de téléphone"}</span></span>
                    </Link>
                  </td>
                  <td>{c.cin}</td>
                  <td>{c.numero_permis} <span className="muted small">(cat. {c.categorie_permis})</span></td>
                  <td>{formatDate(c.date_expiration_permis)} <PermisBadge date={c.date_expiration_permis} /></td>
                  <td>
                    {c.vehicule_id ? (
                      <span className="badge badge-info" title={c.vehicule ? `${c.vehicule.marque || ""} ${c.vehicule.modele || ""} (${c.vehicule.immatriculation || ""})` : `Véhicule #${c.vehicule_id}`}>
                        #{c.vehicule_id} {c.vehicule?.immatriculation ? `(${c.vehicule.immatriculation})` : ""}
                      </span>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                  <td><StatusBadge statut={c.statut} /></td>
                  <td className="right actions">
                    <Link className="btn btn-sm" to={`/chauffeurs/${c.id_chauffeur}`}>Profil</Link>
                    <Link className="btn btn-sm" to={`/chauffeurs/${c.id_chauffeur}/modifier`}>Modifier</Link>
                    <button type="button" className="btn btn-sm btn-danger-ghost" onClick={() => setASupprimer(c)} disabled={c.statut === "EN_MISSION"} title={c.statut === "EN_MISSION" ? "Clôturez d'abord la mission" : undefined}>
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {pages > 1 && (
        <nav className="pager" aria-label="Pagination">
          <button type="button" className="btn btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Précédent</button>
          <span className="muted small tabular">Page {page} sur {pages}</span>
          <button type="button" className="btn btn-sm" disabled={page === pages} onClick={() => setPage(page + 1)}>Suivant</button>
        </nav>
      )}

      {aSupprimer && (
        <ConfirmDialog title="Désactiver ce chauffeur ?" confirmLabel="Désactiver" busy={busy} onConfirm={supprimer} onCancel={() => setASupprimer(null)}>
          <p><strong>{aSupprimer.prenom} {aSupprimer.nom}</strong> n&apos;apparaîtra plus dans la liste. Ses données sont conservées et vous pourrez le réactiver plus tard.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
