import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { vehicules as api, chauffeurs as apiChauffeurs } from '../api'
import { Alerte, BTN, Badge, STATUTS, STATUT_LABELS, SkeletonRows, SupprimerModal, inp, km } from '../ui'
import { useToast } from '../Toast'
import VehiculeForm from '../VehiculeForm'

export default function VehiculeDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const toast = useToast()
  const [v, setV] = useState(null)
  const [dispo, setDispo] = useState(null)
  const [chauffeurAffecte, setChauffeurAffecte] = useState(null)
  const [chauffeursDispos, setChauffeursDispos] = useState([])
  const [chauffeurChoisi, setChauffeurChoisi] = useState('')
  const [msg, setMsg] = useState(null)
  const [statut, setStatut] = useState('')
  const [nouveauKm, setNouveauKm] = useState('')
  const [busy, setBusy] = useState(false)
  const [edition, setEdition] = useState(false)
  const [suppression, setSuppression] = useState(false)

  const charger = useCallback(() =>
    Promise.all([
      api.obtenir(id),
      api.disponibilite(id),
      apiChauffeurs.lister().catch(() => []),
      apiChauffeurs.disponibles().catch(() => []),
    ])
      .then(([a, b, tousChauffeurs, dispos]) => {
        setV(a)
        setDispo(b.disponible)
        const chfs = Array.isArray(tousChauffeurs) ? tousChauffeurs : []
        const affecte = chfs.find((c) => Number(c.vehicule_id) === Number(id)) ?? null
        setChauffeurAffecte(affecte)
        setChauffeursDispos(Array.isArray(dispos) ? dispos : [])
        setChauffeurChoisi(affecte && affecte.statut === 'DISPONIBLE' ? String(affecte.id_chauffeur) : '')
      })
      .catch((e) => setMsg({ ok: false, texte: e.message })),
  [id])

  useEffect(() => { charger() }, [charger])

  const agir = async (fn, texte) => {
    setBusy(true)
    setMsg(null)
    try {
      await fn()
      setMsg({ ok: true, texte })
      toast(texte)
      setStatut('')
      setChauffeurChoisi('')
      setNouveauKm('')
      await charger()
    } catch (e) {
      setMsg({ ok: false, texte: e.message })
      toast(e.message, 'bad')
    } finally {
      setBusy(false)
    }
  }

  const appliquerChangementStatut = async () => {
    if (statut === 'EN_MISSION') {
      if (!chauffeurChoisi) {
        throw new Error('Veuillez sélectionner un chauffeur disponible avant de passer en mission.')
      }
      await apiChauffeurs.affecter(Number(chauffeurChoisi), Number(id))
      return
    }

    if (v.statut === 'EN_MISSION' && statut === 'DISPONIBLE' && chauffeurAffecte?.statut === 'EN_MISSION') {
      await apiChauffeurs.cloturerMission(chauffeurAffecte.id_chauffeur)
      return
    }

    await api.changerStatut(id, statut)
  }

  const supprimer = async () => {
    setBusy(true)
    try {
      await api.supprimer(id)
      toast(`Véhicule ${v.immatriculation} supprimé.`)
      nav('/vehicules')
    } catch (e) {
      setMsg({ ok: false, texte: e.message })
      toast(e.message, 'bad')
      setSuppression(false)
      setBusy(false)
    }
  }

  if (!v) {
    return msg
      ? (
        <div className="space-y-3">
          <Alerte>{msg.texte}</Alerte>
          <Link to="/vehicules" className={BTN.ghost}>← Retour à la liste</Link>
        </div>
      )
      : (
        <div className="rounded-xl border border-[#d9dfe7] bg-white p-6">
          <SkeletonRows rows={4} />
        </div>
      )
  }

  const options = Object.keys(STATUTS).filter((s) => s !== v.statut)
  const carte = 'rounded-xl border border-[#d9dfe7] bg-white p-5 shadow-2xs'
  const exigeChauffeur = statut === 'EN_MISSION'

  return (
    <div className="space-y-5">
      <div>
        <Link to="/vehicules" className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline">
          ← Retour à la liste
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">
              {v.immatriculation}
            </h1>
            <Badge statut={v.statut} />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={BTN.ghost} onClick={() => setEdition(true)}>Modifier</button>
            <button
              type="button"
              className="inline-flex items-center justify-center rounded-lg border border-[#efb7b1] bg-white px-4 py-2 text-sm font-semibold text-[#b3342a] hover:bg-[#f9e0dd] cursor-pointer transition-colors"
              onClick={() => setSuppression(true)}
            >
              Supprimer
            </button>
          </div>
        </div>
      </div>

      {msg && <Alerte ok={msg.ok}>{msg.texte}</Alerte>}

      <div className={`${carte} grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6`}>
        {[
          ['Marque', v.marque],
          ['Modèle', v.modele],
          ['Année', v.annee],
          ['Carburant', v.typeCarburant],
          ['Kilométrage', km(v.kilometrage)],
        ].map(([l, val]) => (
          <div key={l}>
            <p className="text-xs font-semibold text-[#5d6b7e]">{l}</p>
            <p className="mt-0.5 font-bold text-ink tabular-nums">{val}</p>
          </div>
        ))}
        <div>
          <p className="text-xs font-semibold text-[#5d6b7e]">Chauffeur affecté</p>
          {chauffeurAffecte ? (
            <div className="mt-0.5">
              <p className="font-bold text-ink">{chauffeurAffecte.prenom} {chauffeurAffecte.nom}</p>
              <p className="text-xs text-[#5d6b7e]">Permis : {chauffeurAffecte.numero_permis}</p>
            </div>
          ) : (
            <p className="mt-0.5 text-sm italic text-[#5d6b7e]">Aucun chauffeur</p>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <section className={carte}>
          <h2 className="mb-3 text-base font-bold text-ink">Disponibilité</h2>
          <p className={`flex items-center gap-2.5 rounded-lg p-3 font-semibold text-sm ${dispo ? 'bg-[#e2f2e8] text-[#2f7d4f]' : 'bg-[#f9e0dd] text-[#b3342a]'}`}>
            <span className={`h-2.5 w-2.5 rounded-full ${dispo ? 'bg-[#2f7d4f]' : 'bg-[#b3342a]'}`} aria-hidden="true" />
            {dispo ? 'Disponible pour une mission' : 'Actuellement indisponible'}
          </p>
          <p className="mt-3 text-xs text-[#5d6b7e] leading-relaxed">
            {dispo
              ? 'Ce véhicule peut être affecté à un chauffeur.'
              : "Ce véhicule ne peut pas être affecté à un chauffeur tant qu'il n'est pas disponible."}
          </p>
        </section>

        <section className={carte}>
          <h2 className="mb-3 text-base font-bold text-ink">Changer le statut</h2>
          <label className="block text-xs font-semibold text-[#5d6b7e]">
            <span>Nouveau statut</span>
            <select className={inp()} value={statut} onChange={(e) => setStatut(e.target.value)}>
              <option value="">Choisir un statut…</option>
              {options.map((s) => (
                <option key={s} value={s}>{STATUT_LABELS[s] ?? s}</option>
              ))}
            </select>
          </label>

          {exigeChauffeur && (
            <div className="mt-3">
              <label className="block text-xs font-semibold text-ink">
                Chauffeur obligatoire (Nom et N° Permis) *
                <select
                  className={inp()}
                  value={chauffeurChoisi}
                  onChange={(e) => setChauffeurChoisi(e.target.value)}
                >
                  <option value="">-- Sélectionner un chauffeur disponible --</option>
                  {chauffeursDispos.map((c) => (
                    <option key={c.id_chauffeur} value={c.id_chauffeur}>
                      {c.prenom} {c.nom} — Permis {c.numero_permis} ({c.categorie_permis})
                    </option>
                  ))}
                </select>
              </label>
              {chauffeursDispos.length === 0 && (
                <p className="mt-1.5 text-xs text-[#b3342a]">Aucun chauffeur disponible avec permis valide.</p>
              )}
            </div>
          )}

          <button
            type="button"
            className={`${BTN.primary} mt-4 w-full`}
            disabled={busy || !statut || (exigeChauffeur && !chauffeurChoisi)}
            onClick={() => agir(appliquerChangementStatut, `Statut changé en « ${STATUT_LABELS[statut] ?? statut} ».`)}
          >
            {busy ? 'Mise à jour…' : 'Appliquer le statut'}
          </button>
        </section>

        <section className={carte}>
          <h2 className="mb-3 text-base font-bold text-ink">Mettre à jour le kilométrage</h2>
          <label className="block text-xs font-semibold text-[#5d6b7e]">
            <span>Nouveau relevé (km)</span>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={v.kilometrage}
                className={`${inp()} tabular-nums`}
                placeholder={`Ex. ${Number(v.kilometrage) + 100}`}
                value={nouveauKm}
                onChange={(e) => setNouveauKm(e.target.value)}
              />
              <span className="mt-1 text-sm font-medium text-[#5d6b7e]">km</span>
            </div>
          </label>
          <p className="mt-2 text-xs text-[#5d6b7e]">
            Doit être supérieur ou égal à <strong className="tabular-nums">{km(v.kilometrage)}</strong>.
          </p>
          <button
            type="button"
            className={`${BTN.primary} mt-4 w-full`}
            disabled={busy || nouveauKm === '' || Number(nouveauKm) < Number(v.kilometrage)}
            onClick={() => agir(() => api.majKilometrage(id, +nouveauKm), 'Kilométrage mis à jour.')}
          >
            {busy ? 'Enregistrement…' : 'Enregistrer le kilométrage'}
          </button>
        </section>
      </div>

      {edition && (
        <VehiculeForm
          vehicule={v}
          onClose={() => setEdition(false)}
          onSaved={() => {
            setEdition(false)
            setMsg({ ok: true, texte: 'Véhicule modifié.' })
            toast('Véhicule modifié.')
            charger()
          }}
        />
      )}
      {suppression && (
        <SupprimerModal
          v={v}
          busy={busy}
          onCancel={() => setSuppression(false)}
          onConfirm={supprimer}
        />
      )}
    </div>
  )
}
