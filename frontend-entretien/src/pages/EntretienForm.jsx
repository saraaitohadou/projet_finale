import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api, messageErreur } from "../api.js";
import { useToast } from "../components/Toast.jsx";
import { CATEGORIES, TYPES, formatCategorie } from "../utils.js";

const aujourdhui = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const VIDE = { vehicule_id: "", type: "PREVENTIF", categorie: "VIDANGE", description: "", date_entretien: "", kilometrage: "", cout: "" };

export default function EntretienForm() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const edition = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const vehiculePreselectionne = !edition ? String(params.get("vehicule_id") ?? "") : "";
  const depuisVehicules = !edition && params.get("source") === "vehicules";

  const [form, setForm] = useState(() => ({ ...VIDE, vehicule_id: vehiculePreselectionne }));
  const [kmManuel, setKmManuel] = useState(false);
  const [statut, setStatut] = useState(null);
  const [archive, setArchive] = useState(false);
  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState("");
  const [loading, setLoading] = useState(edition);
  const [saving, setSaving] = useState(false);
  const [vehicules, setVehicules] = useState([]);
  const [vehiculesLoading, setVehiculesLoading] = useState(true);
  const [vehiculesError, setVehiculesError] = useState("");
  const [tentativeVehicules, setTentativeVehicules] = useState(0);

  useEffect(() => {
    let actif = true;
    setVehiculesLoading(true);
    setVehiculesError("");
    api.vehicules()
      .then((r) => { if (actif) setVehicules(r.data ?? []); })
      .catch((e) => {
        if (!actif) return;
        setVehicules([]);
        setVehiculesError(messageErreur(e, "charger les véhicules"));
      })
      .finally(() => { if (actif) setVehiculesLoading(false); });
    return () => { actif = false; };
  }, [tentativeVehicules]);

  useEffect(() => {
    if (edition) return;
    setForm((f) => ({ ...f, vehicule_id: vehiculePreselectionne }));
    setKmManuel(false);
  }, [vehiculePreselectionne, edition]);

  useEffect(() => {
    if (edition || kmManuel || !form.vehicule_id || vehiculesLoading) return;
    const v = vehicules.find((x) => String(x.id) === String(form.vehicule_id));
    if (!v || v.kilometrage == null) return;
    setForm((f) => f.kilometrage === String(v.kilometrage) ? f : { ...f, kilometrage: String(v.kilometrage) });
  }, [edition, kmManuel, form.vehicule_id, form.kilometrage, vehiculesLoading, vehicules]);

  useEffect(() => {
    if (!edition) return;
    (async () => {
      try {
        const { data } = await api.get(id);
        setForm({
          vehicule_id: data.vehicule_id, type: data.type, categorie: data.categorie,
          description: data.description ?? "", date_entretien: data.date_entretien ?? "",
          kilometrage: data.kilometrage ?? "", cout: data.cout ?? "",
        });
        setStatut(data.statut);
        setArchive(data.archive);
      } catch (e) {
        setGlobalError(messageErreur(e, "charger l'entretien"));
      } finally {
        setLoading(false);
      }
    })();
  }, [id, edition]);

  const modifiable = !edition || (!archive && ["PLANIFIE", "EN_COURS"].includes(statut));
  const pretAAjouter = modifiable && !vehiculesLoading && !vehiculesError;

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((er) => ({ ...er, [k]: undefined }));
    if (globalError) setGlobalError("");
  };
  const changerType = (t) => setForm((f) => ({ ...f, type: t, categorie: CATEGORIES[t][0] }));

  const changerVehicule = (val) => {
    const v = vehicules.find((x) => String(x.id) === String(val));
    setKmManuel(false);
    setForm((f) => ({
      ...f,
      vehicule_id: val,
      kilometrage: v?.kilometrage == null ? "" : String(v.kilometrage),
    }));
    setErrors((er) => ({ ...er, vehicule_id: undefined }));
  };

  const valider = () => {
    const e = {};
    if (!form.vehicule_id) e.vehicule_id = "Véhicule obligatoire.";
    if (!form.description.trim()) e.description = "Description obligatoire.";
    if (!form.date_entretien) e.date_entretien = "Date obligatoire.";
    else if (!edition && form.date_entretien < aujourdhui()) e.date_entretien = "La date ne peut pas être dans le passé.";
    if (form.kilometrage === "" || Number(form.kilometrage) < 0) e.kilometrage = "Kilométrage obligatoire (≥ 0).";
    if (form.cout === "" || Number(form.cout) < 0) e.cout = "Coût obligatoire (≥ 0).";
    return e;
  };

  const envoyer = async (ev) => {
    ev.preventDefault();
    setGlobalError("");
    if (vehiculesError || vehiculesLoading) {
      setGlobalError(vehiculesError || "Veuillez attendre le chargement des véhicules.");
      return;
    }
    const e = valider();
    setErrors(e);
    if (Object.keys(e).length) return;

    const body = {
      ...form,
      vehicule_id: Number(form.vehicule_id),
      kilometrage: Number(form.kilometrage),
      cout: Number(form.cout),
    };
    setSaving(true);
    try {
      const res = edition ? await api.update(id, body) : await api.create(body);
      toast(edition ? "Entretien modifié." : "Entretien créé.");
      navigate(`/entretien/${res.data.id}`);
    } catch (err) {
      if (err.fields) setErrors(err.fields);
      setGlobalError(messageErreur(err, "enregistrer l'entretien"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="panel form skeleton-stack" aria-busy="true" aria-label="Chargement du formulaire">
        <div className="skeleton-line" />
        <div className="skeleton-line" />
        <div className="skeleton-line" />
      </div>
    );
  }

  const champ = (nom, label, input) => (
    <label className={`field ${errors[nom] ? "field-error" : ""}`}>
      <span>{label}</span>
      {input}
      {errors[nom] && <small className="error">{errors[nom]}</small>}
    </label>
  );

  const libelleVehicule = vehiculesLoading
    ? "Chargement des véhicules..."
    : vehiculesError
      ? "Véhicules indisponibles"
      : vehicules.length
        ? "-- Choisir un véhicule --"
        : "Aucun véhicule disponible";

  return (
    <>
      <div className="page-head">
        <div>
          <Link className="back" to={edition ? `/entretien/${id}` : depuisVehicules ? "/entretien/vehicules" : "/entretien/liste"}>← Retour</Link>
          <h1>{edition ? `Modifier l'entretien #${id}` : "Nouvel entretien"}</h1>
        </div>
      </div>

      {!modifiable && (
        <p className="alert alert-bad" role="alert">
          Cet entretien ne peut plus être modifié (statut {statut}{archive ? ", archivé" : ""}).
        </p>
      )}
      {vehiculesError && (
        <p className="alert alert-bad" role="alert" data-testid="vehicules-error">
          {vehiculesError}{" "}
          <button type="button" className="btn btn-sm" onClick={() => setTentativeVehicules((n) => n + 1)}>
            Réessayer
          </button>
        </p>
      )}
      {globalError && <p className="alert alert-bad" role="alert">{globalError}</p>}

      <form className="panel form" onSubmit={envoyer} noValidate>
        <fieldset disabled={!pretAAjouter || saving} style={{ border: 0, padding: 0, margin: 0 }}>
          <div className="grid-2">
            {champ("vehicule_id", "Véhicule *",
              <select
                value={form.vehicule_id}
                onChange={(e) => changerVehicule(e.target.value)}
                disabled={edition || vehiculesLoading || Boolean(vehiculesError)}
                aria-invalid={Boolean(errors.vehicule_id)}
              >
                <option value="">{libelleVehicule}</option>
                {vehicules.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.immatriculation} - {v.marque} {v.modele} ({Number(v.kilometrage).toLocaleString("fr-FR")} km, {v.statut})
                  </option>
                ))}
              </select>)}
            {champ("type", "Type *",
              <select value={form.type} onChange={(e) => changerType(e.target.value)}>
                {Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>)}
            {champ("categorie", "Catégorie *",
              <select value={form.categorie} onChange={(e) => set("categorie", e.target.value)}>
                {CATEGORIES[form.type].map((c) => <option key={c} value={c}>{formatCategorie(c)}</option>)}
              </select>)}
            {champ("date_entretien", "Date prévue *",
              <input
                type="date"
                min={edition ? undefined : aujourdhui()}
                value={form.date_entretien}
                onChange={(e) => set("date_entretien", e.target.value)}
                aria-invalid={Boolean(errors.date_entretien)}
              />)}
            {champ("kilometrage", "Kilométrage *",
              <input
                type="number"
                min="0"
                value={form.kilometrage}
                onChange={(e) => { setKmManuel(true); set("kilometrage", e.target.value); }}
                aria-invalid={Boolean(errors.kilometrage)}
              />)}
            {champ("cout", "Coût estimé (MAD) *",
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.cout}
                onChange={(e) => set("cout", e.target.value)}
                aria-invalid={Boolean(errors.cout)}
              />)}
          </div>
          {champ("description", "Description *",
            <textarea
              rows="3"
              placeholder="Décrivez les opérations d'entretien prévues…"
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              aria-invalid={Boolean(errors.description)}
            />)}

          <div className="form-actions">
            <Link className="btn" to={edition ? `/entretien/${id}` : depuisVehicules ? "/entretien/vehicules" : "/entretien/liste"}>Annuler</Link>
            <button type="submit" className="btn btn-primary" disabled={!pretAAjouter || saving}>
              {saving ? "Enregistrement..." : edition ? "Enregistrer les modifications" : "Créer l'entretien"}
            </button>
          </div>
        </fieldset>
      </form>
    </>
  );
}
