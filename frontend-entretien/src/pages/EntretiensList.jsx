import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, ARCHIVES } from "../api.js";
import { useAuth } from "../components/AuthContext.jsx";
import { StatusBadge, TypeBadge } from "../components/Badges.jsx";
import { ROLES } from "../roles.js";
import { STATUTS, TYPES, formatCategorie, formatDate, formatKm, formatMoney } from "../utils.js";

export default function EntretiensList() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const statut = params.get("statut") ?? "";
  const type = params.get("type") ?? "";
  const vehicule = params.get("vehicule_id") ?? "";
  const archivesParam = params.get("archives");
  const archives = Object.values(ARCHIVES).includes(archivesParam) ? archivesParam : ARCHIVES.MASQUER;
  const page = Number(params.get("page") ?? 1);

  const charger = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.list({
        statut,
        type,
        vehicule_id: vehicule,
        archives: archives === ARCHIVES.MASQUER ? "" : archives,
        page,
      });
      setRows(res.data ?? []);
      setMeta(res.meta ?? null);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [statut, type, vehicule, archives, page]);

  useEffect(() => { charger(); }, [charger]);

  const setFiltre = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    next.delete("page");
    setParams(next);
  };

  const allerPage = (p) => {
    const next = new URLSearchParams(params);
    next.set("page", String(p));
    setParams(next);
  };

  const filtreActif = Boolean(statut || type || vehicule || archives !== ARCHIVES.MASQUER);

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Entretiens</h1>
          <p className="muted">{meta ? `${meta.total} entretien${meta.total > 1 ? "s" : ""}` : "Liste des entretiens"}</p>
        </div>
        {user?.role === ROLES.ADMIN && <Link className="btn btn-primary" to="/entretien/nouveau">+ Nouvel entretien</Link>}
      </div>

      <section className="filters" aria-label="Filtres des entretiens">
        <label className="field">
          <span>Statut</span>
          <select value={statut} onChange={(e) => setFiltre("statut", e.target.value)}>
            <option value="">Tous</option>
            {Object.entries(STATUTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Type</span>
          <select value={type} onChange={(e) => setFiltre("type", e.target.value)}>
            <option value="">Tous</option>
            {Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Véhicule (ID)</span>
          <input type="number" min="1" placeholder="Ex. 1" value={vehicule} onChange={(e) => setFiltre("vehicule_id", e.target.value)} />
        </label>
        <label className="field">
          <span>Archives</span>
          <select
            value={archives}
            onChange={(e) => setFiltre("archives", e.target.value === ARCHIVES.MASQUER ? "" : e.target.value)}
          >
            <option value={ARCHIVES.MASQUER}>Masquer</option>
            <option value={ARCHIVES.INCLURE}>Inclure</option>
            <option value={ARCHIVES.SEULEMENT}>Seulement</option>
          </select>
        </label>
        {filtreActif && (
          <button type="button" className="btn btn-ghost" onClick={() => setParams({})}>Réinitialiser</button>
        )}
      </section>

      {error && <p className="alert alert-bad" role="alert">{error}</p>}

      <div className="table-wrap">
        {loading ? (
          <div style={{ padding: 20 }} className="skeleton-stack" aria-busy="true" aria-label="Chargement des entretiens">
            <div className="skeleton-line" />
            <div className="skeleton-line" />
            <div className="skeleton-line" />
            <div className="skeleton-line" />
          </div>
        ) : rows.length === 0 ? (
          <div className="empty-box">
            <h3>Aucun entretien trouvé</h3>
            <p>{filtreActif ? "Aucun entretien ne correspond aux filtres sélectionnés." : "Aucun entretien n'est encore planifié."}</p>
            {filtreActif ? (
              <button type="button" className="btn" onClick={() => setParams({})}>Réinitialiser les filtres</button>
            ) : (
              user?.role === ROLES.ADMIN && <Link className="btn btn-primary" to="/entretien/nouveau">+ Nouvel entretien</Link>
            )}
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Véhicule</th>
                <th>Type</th>
                <th>Catégorie</th>
                <th>Date</th>
                <th>Kilométrage</th>
                <th className="right">Coût</th>
                <th>Statut</th>
                <th className="right">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id}>
                  <td><strong>#{e.id}</strong></td>
                  <td>Véhicule #{e.vehicule_id}</td>
                  <td><TypeBadge type={e.type} /></td>
                  <td>{formatCategorie(e.categorie)}</td>
                  <td>{formatDate(e.date_entretien)}</td>
                  <td>{formatKm(e.kilometrage)}</td>
                  <td className="right">{formatMoney(e.cout)}</td>
                  <td>
                    <StatusBadge statut={e.statut} />
                    {e.archive && <span className="badge badge-mute" style={{ marginLeft: 6 }}>Archivé</span>}
                  </td>
                  <td className="right">
                    <Link className="btn btn-sm" to={`/entretien/${e.id}`}>Détails</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {meta && meta.last_page > 1 && (
        <nav className="pager" aria-label="Pagination">
          <button type="button" className="btn btn-sm" disabled={page <= 1} onClick={() => allerPage(page - 1)}>Précédent</button>
          <span className="muted small tabular">Page {meta.current_page} / {meta.last_page}</span>
          <button type="button" className="btn btn-sm" disabled={page >= meta.last_page} onClick={() => allerPage(page + 1)}>Suivant</button>
        </nav>
      )}
    </>
  );
}
