import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, messageErreur } from "../api.js";
import { useAuth } from "../components/AuthContext.jsx";
import { useToast } from "../components/Toast.jsx";
import { ROLES } from "../roles.js";

export default function DeclarerPanne() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const estChauffeur = user?.role === ROLES.CHAUF;

  const [form, setForm] = useState({ vehicule_id: "", chauffeur_id: estChauffeur ? String(user.username) : "", categorie: "PANNE", description: "", kilometrage: "" });
  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState("");
  const [saving, setSaving] = useState(false);
  const [vehicules, setVehicules] = useState([]);
  const [chauffeurs, setChauffeurs] = useState([]);
  const [erreurVehicules, setErreurVehicules] = useState("");
  const [erreurChauffeurs, setErreurChauffeurs] = useState("");
  const [chargementVehicules, setChargementVehicules] = useState(!estChauffeur);
  const [chargementChauffeurs, setChargementChauffeurs] = useState(!estChauffeur);
  const [tentative, setTentative] = useState(0);

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((er) => ({ ...er, [k]: undefined }));
    if (globalError) setGlobalError("");
  };

  useEffect(() => {
    if (estChauffeur) {
      setChargementVehicules(false);
      setChargementChauffeurs(false);
      return;
    }
    let actif = true;
    setChargementVehicules(true);
    setChargementChauffeurs(true);
    setErreurVehicules("");
    setErreurChauffeurs("");

    api.vehicules()
      .then((r) => { if (actif) setVehicules(r.data ?? []); })
      .catch((e) => { if (actif) { setVehicules([]); setErreurVehicules(messageErreur(e, "charger les véhicules")); } })
      .finally(() => { if (actif) setChargementVehicules(false); });

    api.chauffeurs()
      .then((r) => { if (actif) setChauffeurs(Array.isArray(r) ? r : (r?.data ?? [])); })
      .catch((e) => { if (actif) { setChauffeurs([]); setErreurChauffeurs(messageErreur(e, "charger les chauffeurs")); } })
      .finally(() => { if (actif) setChargementChauffeurs(false); });

    return () => { actif = false; };
  }, [estChauffeur, tentative]);

  const pretAAjouter = estChauffeur
    || (!chargementVehicules && !chargementChauffeurs && !erreurVehicules && !erreurChauffeurs);

  const envoyer = async (ev) => {
    ev.preventDefault();
    setGlobalError("");
    if (!pretAAjouter) {
      setGlobalError(erreurVehicules || erreurChauffeurs || "Veuillez attendre le chargement des listes.");
      return;
    }
    const e = {};
    if (!form.vehicule_id) e.vehicule_id = "Véhicule obligatoire.";
    if (!estChauffeur && !form.chauffeur_id) e.chauffeur_id = "Chauffeur obligatoire.";
    if (!form.description.trim()) e.description = "Description obligatoire.";
    if (form.kilometrage === "" || Number(form.kilometrage) < 0) e.kilometrage = "Kilométrage obligatoire (≥ 0).";
    setErrors(e);
    if (Object.keys(e).length) return;

    const corps = {
      vehicule_id: Number(form.vehicule_id),
      categorie: form.categorie,
      description: form.description,
      kilometrage: Number(form.kilometrage),
    };
    if (!estChauffeur) corps.chauffeur_id = Number(form.chauffeur_id);

    setSaving(true);
    try {
      await api.declarer(corps);
      toast("Panne déclarée avec succès.");
      navigate(estChauffeur ? "/pannes/mes-declarations" : "/entretien/declarations");
    } catch (err) {
      if (err.fields) setErrors(err.fields);
      setGlobalError(messageErreur(err, "déclarer la panne"));
    } finally {
      setSaving(false);
    }
  };

  const champ = (nom, label, input) => (
    <label className={`field ${errors[nom] ? "field-error" : ""}`}>
      <span>{label}</span>
      {input}
      {errors[nom] && <small className="error">{errors[nom]}</small>}
    </label>
  );

  const libelleVehicule = chargementVehicules
    ? "Chargement des véhicules..."
    : erreurVehicules
      ? "Véhicules indisponibles"
      : vehicules.length
        ? "-- Choisir un véhicule --"
        : "Aucun véhicule disponible";

  const libelleChauffeur = chargementChauffeurs
    ? "Chargement des chauffeurs..."
    : erreurChauffeurs
      ? "Chauffeurs indisponibles"
      : chauffeurs.length
        ? "-- Choisir un chauffeur --"
        : "Aucun chauffeur disponible";

  const champVehicule = estChauffeur
    ? champ("vehicule_id", "Véhicule (ID) *", <input type="number" min="1" placeholder="Ex. 1" value={form.vehicule_id} onChange={(e) => set("vehicule_id", e.target.value)} aria-invalid={Boolean(errors.vehicule_id)} />)
    : champ("vehicule_id", "Véhicule *", (
      <select value={form.vehicule_id} onChange={(e) => set("vehicule_id", e.target.value)} disabled={chargementVehicules || Boolean(erreurVehicules)} aria-invalid={Boolean(errors.vehicule_id)}>
        <option value="">{libelleVehicule}</option>
        {vehicules.map((v) => (
          <option key={v.id} value={v.id}>
            {v.immatriculation} - {v.marque} {v.modele} ({Number(v.kilometrage).toLocaleString("fr-FR")} km, {v.statut})
          </option>
        ))}
      </select>
    ));

  const champChauffeur = estChauffeur
    ? champ("chauffeur_id", "Chauffeur (ID)", <input type="number" value={form.chauffeur_id} disabled />)
    : champ("chauffeur_id", "Chauffeur *", (
      <select value={form.chauffeur_id} onChange={(e) => set("chauffeur_id", e.target.value)} disabled={chargementChauffeurs || Boolean(erreurChauffeurs)} aria-invalid={Boolean(errors.chauffeur_id)}>
        <option value="">{libelleChauffeur}</option>
        {chauffeurs.map((c) => (
          <option key={c.id_chauffeur ?? c.id} value={c.id_chauffeur ?? c.id}>
            {c.nom} {c.prenom} ({c.cin}{c.statut ? `, ${c.statut}` : ""})
          </option>
        ))}
      </select>
    ));

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Déclarer une panne</h1>
          <p className="muted">Signalez un incident mécanique ou une anomalie sur un véhicule.</p>
        </div>
      </div>

      {erreurVehicules && !estChauffeur && (
        <p className="alert alert-bad" role="alert" data-testid="vehicules-error">
          {erreurVehicules}{" "}
          <button type="button" className="btn btn-sm" onClick={() => setTentative((n) => n + 1)}>Réessayer</button>
        </p>
      )}
      {erreurChauffeurs && !estChauffeur && (
        <p className="alert alert-bad" role="alert" data-testid="chauffeurs-error">
          {erreurChauffeurs}{" "}
          <button type="button" className="btn btn-sm" onClick={() => setTentative((n) => n + 1)}>Réessayer</button>
        </p>
      )}
      {globalError && <p className="alert alert-bad" role="alert">{globalError}</p>}

      <form className="panel form" onSubmit={envoyer} noValidate>
        <fieldset disabled={!pretAAjouter || saving} style={{ border: 0, padding: 0, margin: 0 }}>
          <div className="grid-2">
            {champVehicule}
            {champChauffeur}
            {champ("categorie", "Catégorie *", (
              <select value={form.categorie} onChange={(e) => set("categorie", e.target.value)}>
                <option value="PANNE">Panne</option>
                <option value="REPARATION">Réparation</option>
              </select>
            ))}
            {champ("kilometrage", "Kilométrage actuel *", <input type="number" min="0" placeholder="Ex. 45200" value={form.kilometrage} onChange={(e) => set("kilometrage", e.target.value)} aria-invalid={Boolean(errors.kilometrage)} />)}
          </div>
          {champ("description", "Description de la panne *", (
            <textarea
              rows="3"
              placeholder="Décrivez les symptômes constatés…"
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              aria-invalid={Boolean(errors.description)}
            />
          ))}
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={!pretAAjouter || saving}>
              {saving ? "Envoi en cours..." : "Déclarer la panne"}
            </button>
          </div>
        </fieldset>
      </form>
    </>
  );
}
