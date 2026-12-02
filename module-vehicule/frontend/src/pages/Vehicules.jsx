import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { vehicules as api, chauffeurs as apiChauffeurs } from '../api'
import { Alerte, BTN, Badge, CARBURANTS, STATUT_LABELS, SkeletonRows, SupprimerModal, inp, km } from '../ui'
import { useToast } from '../Toast'
import VehiculeForm from '../VehiculeForm'

export default function Vehicules() {
  const [searchParams, setSearchParams] = useSearchParams()
  const toast = useToast()
  const [liste, setListe] = useState([])
  const [parVehicule, setParVehicule] = useState({})
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [filtreStatut, setFiltreStatut] = useState(() => searchParams.get('statut') || '')
  const [filtreCarburant, setFiltreCarburant] = useState('')
  const [erreur, setErreur] = useState('')
  const [form, setForm] = useState(null)
  const [aSupprimer, setASupprimer] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const charger = useCallback(() => {
    setLoading(true)
    Promise.all([
      api.lister(),
      apiChauffeurs.lister().catch(() => []),
    ])
      .then(([vehs, chfs]) => {
        const listeVehs = Array.isArray(vehs) ? vehs : (vehs?.data ?? vehs?.vehicules ?? [])
        setListe(listeVehs)
        const map = {}
        for (const c of Array.isArray(chfs) ? chfs : []) {
          if (c.vehicule_id != null) {
            map[Number(c.vehicule_id)] = c
          }
        }
        setParVehicule(map)
        setErreur('')
      })
      .catch((e) => setErreur(e.message))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { charger() }, [charger])

  const changeStatut = (val) => {
    setFiltreStatut(val)
    const next = new URLSearchParams(searchParams)
    if (val) next.set('statut', val)
    else next.delete('statut')
    setSearchParams(next, { replace: true })
  }

  const resetFiltres = () => {
    setQ('')
    setFiltreCarburant('')
    changeStatut('')
  }

  const filtres = liste.filter((v) => {
    if (filtreStatut && v.statut !== filtreStatut) return false
    if (filtreCarburant && v.typeCarburant !== filtreCarburant) return false
    if (!q.trim()) return true
    const ch = parVehicule[Number(v.id)]
    const texteChauffeur = ch ? `${ch.nom} ${ch.prenom} ${ch.numero_permis}` : ''
    return `${v.immatriculation} ${v.marque} ${v.modele} ${texteChauffeur}`.toLowerCase().includes(q.trim().toLowerCase())
  })

  const supprimer = async () => {
    if (!aSupprimer) return
    setDeleting(true)
    try {
      await api.supprimer(aSupprimer.id)
      toast(`Véhicule ${aSupprimer.immatriculation} supprimé.`)
      setASupprimer(null)
      charger()
    } catch (e) {
      toast(e.message, 'bad')
      setASupprimer(null)
    } finally {
      setDeleting(false)
    }
  }

  const hasFilters = Boolean(q.trim() || filtreStatut || filtreCarburant)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">Liste des véhicules</h1>
          <p className="text-sm text-[#5d6b7e] mt-1">
            {loading ? 'Chargement du parc…' : `${filtres.length} véhicule${filtres.length > 1 ? 's' : ''} affiché${filtres.length > 1 ? 's' : ''} sur ${liste.length}`}
          </p>
        </div>
        <button type="button" className={BTN.primary} onClick={() => setForm({})}>
          + Ajouter un véhicule
        </button>
      </div>

      {erreur && <Alerte>{erreur}</Alerte>}

      <section aria-label="Recherche et filtres" className="rounded-xl border border-[#d9dfe7] bg-white p-4 shadow-2xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <label className="block text-xs font-semibold text-[#5d6b7e] sm:col-span-2 lg:col-span-1">
            <span>Rechercher</span>
            <input
              type="search"
              className={inp()}
              placeholder="Immatriculation, marque, chauffeur…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
          <label className="block text-xs font-semibold text-[#5d6b7e]">
            <span>Statut</span>
            <select className={inp()} value={filtreStatut} onChange={(e) => changeStatut(e.target.value)}>
              <option value="">Tous les statuts</option>
              {Object.entries(STATUT_LABELS).map(([code, label]) => (
                <option key={code} value={code}>{label}</option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-semibold text-[#5d6b7e]">
            <span>Carburant</span>
            <select className={inp()} value={filtreCarburant} onChange={(e) => setFiltreCarburant(e.target.value)}>
              <option value="">Tous les carburants</option>
              {CARBURANTS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <div className="flex items-center justify-end">
            {hasFilters && (
              <button type="button" onClick={resetFiltres} className={`${BTN.ghost} w-full sm:w-auto`}>
                Réinitialiser les filtres
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="rounded-xl border border-[#d9dfe7] bg-white shadow-2xs overflow-hidden">
        {loading ? (
          <div className="p-5"><SkeletonRows rows={6} /></div>
        ) : filtres.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 px-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#dcedf3] text-brand flex items-center justify-center mb-3">
              <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M5 17h14v-5l-2-5H7l-2 5v5z" />
                <circle cx="7.5" cy="17.5" r="1.5" />
                <circle cx="16.5" cy="17.5" r="1.5" />
              </svg>
            </div>
            <h2 className="text-base font-bold text-ink">Aucun véhicule trouvé</h2>
            <p className="text-sm text-[#5d6b7e] mt-1 max-w-sm">
              {hasFilters
                ? 'Aucun véhicule ne correspond aux critères sélectionnés.'
                : 'Votre parc automobile est vide pour le moment.'}
            </p>
            <div className="mt-4">
              {hasFilters ? (
                <button type="button" className={BTN.ghost} onClick={resetFiltres}>Effacer les filtres</button>
              ) : (
                <button type="button" className={BTN.primary} onClick={() => setForm({})}>+ Ajouter le premier véhicule</button>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="bg-[#f7f9fb] border-b border-[#d9dfe7] text-xs font-semibold text-[#5d6b7e]">
                <tr>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">Immatriculation</th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">Véhicule</th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">Année</th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">Kilométrage</th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">Carburant</th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">Chauffeur affecté</th>
                  <th scope="col" className="px-4 py-3 whitespace-nowrap">Statut</th>
                  <th scope="col" className="px-4 py-3 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d9dfe7]">
                {filtres.map((v) => {
                  const ch = parVehicule[Number(v.id)]
                  return (
                    <tr key={v.id} className="hover:bg-[#f7fafc] transition-colors">
                      <td className="px-4 py-3.5 font-bold text-ink whitespace-nowrap">
                        <Link to={`/vehicules/${v.id}`} className="hover:text-brand hover:underline">
                          {v.immatriculation}
                        </Link>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="font-medium text-ink">{v.marque}</span>{' '}
                        <span className="text-[#5d6b7e]">{v.modele}</span>
                      </td>
                      <td className="px-4 py-3.5 tabular-nums text-[#5d6b7e]">{v.annee}</td>
                      <td className="px-4 py-3.5 tabular-nums whitespace-nowrap font-medium">{km(v.kilometrage)}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap">{v.typeCarburant}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {ch ? (
                          <div>
                            <p className="font-semibold text-ink leading-tight">{ch.prenom} {ch.nom}</p>
                            <p className="text-xs text-[#5d6b7e]">Permis : {ch.numero_permis}</p>
                          </div>
                        ) : (
                          <span className="text-xs italic text-[#5d6b7e]">Non affecté</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5"><Badge statut={v.statut} /></td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            className="rounded-lg border border-[#d9dfe7] bg-white px-2.5 py-1 text-xs font-semibold text-ink hover:bg-[#f3f6f9]"
                            to={`/vehicules/${v.id}`}
                          >
                            Détails
                          </Link>
                          <button
                            type="button"
                            className="rounded-lg border border-[#d9dfe7] bg-white px-2.5 py-1 text-xs font-semibold text-ink hover:bg-[#f3f6f9] cursor-pointer"
                            onClick={() => setForm(v)}
                          >
                            Modifier
                          </button>
                          <button
                            type="button"
                            className="rounded-lg border border-transparent px-2.5 py-1 text-xs font-semibold text-[#b3342a] hover:bg-[#f9e0dd] cursor-pointer"
                            onClick={() => setASupprimer(v)}
                          >
                            Supprimer
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {form && (
        <VehiculeForm
          vehicule={form.id ? form : null}
          onClose={() => setForm(null)}
          onSaved={() => {
            const wasEdit = Boolean(form.id)
            setForm(null)
            toast(wasEdit ? 'Véhicule mis à jour.' : 'Véhicule ajouté au parc.')
            charger()
          }}
        />
      )}
      {aSupprimer && (
        <SupprimerModal
          v={aSupprimer}
          busy={deleting}
          onCancel={() => setASupprimer(null)}
          onConfirm={supprimer}
        />
      )}
    </div>
  )
}
