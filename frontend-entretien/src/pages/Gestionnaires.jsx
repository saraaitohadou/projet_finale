import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import { useToast } from "../components/Toast.jsx";

const dt = (iso) => (iso ? new Date(iso).toLocaleString("fr-FR") : "-");

export default function Gestionnaires() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ username: "", password: "" });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [reset, setReset] = useState(null); // { id, username, password }
  const [resetError, setResetError] = useState("");
  const [resetBusy, setResetBusy] = useState(false);

  const charger = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.gestionnaires();
      setRows(res.data ?? []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { charger(); }, [charger]);

  const creer = async (ev) => {
    ev.preventDefault();
    setError("");
    const e = {};
    if (form.username.trim().length < 3) e.username = "3 caractères minimum.";
    if (form.password.length < 8) e.password = "8 caractères minimum.";
    setErrors(e);
    if (Object.keys(e).length) return;

    setSaving(true);
    try {
      await api.creerGestionnaire({ username: form.username.trim(), password: form.password });
      toast("Gestionnaire créé.");
      setForm({ username: "", password: "" });
      await charger();
    } catch (err) {
      if (err.fields) setErrors(err.fields);
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const basculer = async (g) => {
    setError("");
    try {
      await api.basculerGestionnaire(g.id, !g.actif);
      toast(g.actif ? "Compte désactivé." : "Compte activé.");
      await charger();
    } catch (err) {
      setError(err.message);
    }
  };

  const changerMdp = async () => {
    if (!reset || reset.password.length < 8) {
      setResetError("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }
    setResetError("");
    setResetBusy(true);
    try {
      await api.motDePasseGestionnaire(reset.id, reset.password);
      toast(`Mot de passe modifié pour ${reset.username}.`);
      setReset(null);
    } catch (err) {
      setResetError(err.message);
    } finally {
      setResetBusy(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Gestionnaires</h1>
          <p className="muted">Comptes autorisés à gérer les entretiens.</p>
        </div>
      </div>

      {error && <p className="alert alert-bad" role="alert">{error}</p>}

      <form className="panel form" onSubmit={creer} noValidate>
        <h2>Nouveau gestionnaire</h2>
        <fieldset disabled={saving} style={{ border: 0, padding: 0, margin: 0 }}>
          <div className="grid-2">
            <label className={`field ${errors.username ? "field-error" : ""}`}>
              <span>Identifiant *</span>
              <input
                value={form.username}
                placeholder="Ex. gest.atelier"
                onChange={(e) => { setForm({ ...form, username: e.target.value }); setErrors((er) => ({ ...er, username: undefined })); }}
                autoComplete="off"
                aria-invalid={Boolean(errors.username)}
              />
              {errors.username ? <small className="error">{errors.username}</small> : <small className="muted">3 caractères minimum</small>}
            </label>
            <label className={`field ${errors.password ? "field-error" : ""}`}>
              <span>Mot de passe *</span>
              <input
                type="password"
                placeholder="••••••••"
                value={form.password}
                onChange={(e) => { setForm({ ...form, password: e.target.value }); setErrors((er) => ({ ...er, password: undefined })); }}
                autoComplete="new-password"
                aria-invalid={Boolean(errors.password)}
              />
              {errors.password ? <small className="error">{errors.password}</small> : <small className="muted">8 caractères minimum</small>}
            </label>
          </div>
          <button type="submit" className="btn btn-primary" style={{ marginTop: 12 }}>
            {saving ? "Création..." : "Créer le compte"}
          </button>
        </fieldset>
      </form>

      <div className="table-wrap">
        {loading ? (
          <div style={{ padding: 20 }} className="skeleton-stack" aria-busy="true" aria-label="Chargement des gestionnaires">
            <div className="skeleton-line" />
            <div className="skeleton-line" />
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr><th>#</th><th>Identifiant</th><th>Statut</th><th>Créé par</th><th>Créé le</th><th className="right">Actions</th></tr>
            </thead>
            <tbody>
              {rows.length === 0 && <tr><td className="empty" colSpan="6">Aucun gestionnaire enregistré.</td></tr>}
              {rows.map((g) => (
                <tr key={g.id}>
                  <td>#{g.id}</td>
                  <td><strong>{g.username}</strong></td>
                  <td><span className={`badge badge-${g.actif ? "ok" : "mute"}`}>{g.actif ? "Actif" : "Désactivé"}</span></td>
                  <td>{g.cree_par ?? "-"}</td>
                  <td>{dt(g.created_at)}</td>
                  <td className="right actions">
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => { setResetError(""); setReset({ id: g.id, username: g.username, password: "" }); }}
                    >
                      Mot de passe
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${g.actif ? "btn-danger-ghost" : ""}`}
                      onClick={() => basculer(g)}
                    >
                      {g.actif ? "Désactiver" : "Activer"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {reset && (
        <ConfirmDialog
          title={`Changer le mot de passe de ${reset.username}`}
          confirmLabel="Mettre à jour"
          tone="primary"
          busy={resetBusy}
          onCancel={() => setReset(null)}
          onConfirm={changerMdp}
        >
          <label className={`field ${resetError ? "field-error" : ""}`}>
            <span>Nouveau mot de passe</span>
            <input
              type="password"
              placeholder="8 caractères minimum"
              value={reset.password}
              autoFocus
              onChange={(e) => { setReset({ ...reset, password: e.target.value }); if (resetError) setResetError(""); }}
            />
            {resetError && <small className="error">{resetError}</small>}
          </label>
        </ConfirmDialog>
      )}
    </>
  );
}
