import { vehicules as api } from './api'
import { useState } from 'react'
import { Alerte, BTN, Badge, CARBURANTS, Field, Modal, inp, km } from './ui'

const ANNEE_MAX = new Date().getFullYear()

// vehicule = null  -> création ; vehicule = {...} -> modification
export default function VehiculeForm({ vehicule, onClose, onSaved }) {
  const edition = Boolean(vehicule?.id)
  const [f, setF] = useState({
    immatriculation: vehicule?.immatriculation ?? '',
    marque: vehicule?.marque ?? '',
    modele: vehicule?.modele ?? '',
    annee: vehicule?.annee ?? '',
    kilometrage: vehicule?.kilometrage ?? 0,
    typeCarburant: vehicule?.typeCarburant ?? 'Diesel',
  })
  const [err, setErr] = useState({})
  const [enCours, setEnCours] = useState(false)
  const set = (k) => (e) => {
    setF((prev) => ({ ...prev, [k]: e.target.value }))
    setErr((prev) => ({ ...prev, [k]: undefined, global: undefined }))
  }

  const valider = () => {
    const e = {}
    if (!f.immatriculation.trim()) e.immatriculation = 'Champ obligatoire'
    if (!f.marque.trim()) e.marque = 'Champ obligatoire'
    if (!f.modele.trim()) e.modele = 'Champ obligatoire'
    if (!(+f.annee >= 1950 && +f.annee <= ANNEE_MAX)) e.annee = `Entre 1950 et ${ANNEE_MAX}`
    if (f.kilometrage === '' || +f.kilometrage < 0) e.kilometrage = 'Valeur invalide'
    else if (edition && +f.kilometrage < vehicule.kilometrage)
      e.kilometrage = `Ne peut pas être inférieur à ${km(vehicule.kilometrage)}`
    return e
  }

  const envoyer = async (ev) => {
    ev.preventDefault()
    const e = valider()
    setErr(e)
    if (Object.keys(e).length) return
    setEnCours(true)
    const data = {
      immatriculation: f.immatriculation.trim().toUpperCase(),
      marque: f.marque.trim(),
      modele: f.modele.trim(),
      annee: +f.annee,
      kilometrage: +f.kilometrage,
      typeCarburant: f.typeCarburant,
    }
    try {
      const r = edition ? await api.modifier(vehicule.id, data) : await api.creer(data)
      onSaved(r)
    } catch (x) {
      setErr(/immatriculation/i.test(x.message) ? { immatriculation: x.message } : { global: x.message })
      setEnCours(false)
    }
  }

  return (
    <Modal
      onClose={enCours ? () => {} : onClose}
      title={edition ? `Modifier le véhicule ${vehicule.immatriculation}` : 'Ajouter un véhicule'}
    >
      <form onSubmit={envoyer} noValidate>
        <p className="mb-5 -mt-2 text-sm text-[#5d6b7e]">
          {edition ? 'Mettez à jour les informations du véhicule.' : "Les champs marqués d'une étoile (*) sont obligatoires."}
        </p>
        {err.global && <Alerte>{err.global}</Alerte>}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Immatriculation" required error={err.immatriculation}>
            <input
              className={`${inp(err.immatriculation)} uppercase`}
              placeholder="Ex. 12345-A-1"
              value={f.immatriculation}
              onChange={set('immatriculation')}
              aria-invalid={Boolean(err.immatriculation)}
              autoFocus
            />
          </Field>
          <Field label="Marque" required error={err.marque}>
            <input
              className={inp(err.marque)}
              placeholder="Ex. Renault"
              value={f.marque}
              onChange={set('marque')}
              aria-invalid={Boolean(err.marque)}
            />
          </Field>
          <Field label="Modèle" required error={err.modele}>
            <input
              className={inp(err.modele)}
              placeholder="Ex. Kangoo"
              value={f.modele}
              onChange={set('modele')}
              aria-invalid={Boolean(err.modele)}
            />
          </Field>
          <Field label="Année" required error={err.annee} hint={`Entre 1950 et ${ANNEE_MAX}`}>
            <input
              type="number"
              min="1950"
              max={ANNEE_MAX}
              className={`${inp(err.annee)} tabular-nums`}
              value={f.annee}
              onChange={set('annee')}
              aria-invalid={Boolean(err.annee)}
            />
          </Field>
          <Field
            label="Kilométrage"
            error={err.kilometrage}
            hint={edition ? `Minimum actuel : ${km(vehicule.kilometrage)}` : undefined}
          >
            <input
              type="number"
              min={edition ? vehicule.kilometrage : 0}
              className={`${inp(err.kilometrage)} tabular-nums`}
              value={f.kilometrage}
              onChange={set('kilometrage')}
              aria-invalid={Boolean(err.kilometrage)}
            />
          </Field>
          <Field label="Type de carburant" required>
            <select className={inp()} value={f.typeCarburant} onChange={set('typeCarburant')}>
              {CARBURANTS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
        </div>

        {edition ? (
          <div className="mt-5 flex flex-wrap items-center gap-3 rounded-lg bg-[#f7f9fb] border border-[#d9dfe7] px-3.5 py-2.5 text-sm">
            <strong className="text-ink">Statut actuel :</strong>
            <Badge statut={vehicule.statut} />
            <span className="text-xs text-[#5d6b7e]">Le statut se modifie depuis la fiche du véhicule.</span>
          </div>
        ) : (
          <p className="mt-5 rounded-lg bg-[#dcedf3]/60 border border-[#b9d9e4] p-3 text-sm text-[#095a72]">
            Le véhicule sera créé avec le statut <strong>Disponible</strong>.
          </p>
        )}

        <div className="mt-6 flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-4 border-t border-[#d9dfe7]">
          <button type="button" className={BTN.ghost} onClick={onClose} disabled={enCours}>Annuler</button>
          <button type="submit" className={BTN.primary} disabled={enCours}>
            {enCours ? 'Enregistrement…' : edition ? 'Enregistrer les modifications' : 'Ajouter le véhicule'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
