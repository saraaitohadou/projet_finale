import { useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes } from 'react-router-dom'
import { vehicules as api } from './api'
import { Alerte, BTN, Badge, STATUTS, SkeletonRows, km } from './ui'
import { ToastProvider } from './Toast'
import Vehicules from './pages/Vehicules'
import VehiculeDetail from './pages/VehiculeDetail'

const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost'
const UNIFIED_LOGIN_URL = import.meta.env.VITE_UNIFIED_LOGIN_URL || `http://${host}:5174/connexion`
const PORTAIL_URL = import.meta.env.VITE_PORTAIL_URL || `http://${host}:5170`
const CHAUFFEURS_URL = import.meta.env.VITE_URL_CHAUFFEURS || `http://${host}:5174/chauffeurs`
const CARBURANT_URL = import.meta.env.VITE_URL_CARBURANT || `http://${host}:5175`
const ENTRETIEN_URL = import.meta.env.VITE_URL_ENTRETIEN || `http://${host}:5176/entretien`

const ROLE_LABELS = {
  ADMINISTRATEUR: 'Administrateur',
  GESTIONNAIRE: 'Gestionnaire',
  CHAUFFEUR: 'Chauffeur',
}

function getUserFromToken() {
  const token = localStorage.getItem('flotte.token')
  if (!token) return { username: 'Administrateur', role: 'ADMINISTRATEUR' }
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return {
      username: payload.name ?? payload.sub ?? 'Administrateur',
      role: payload.role ?? 'ADMINISTRATEUR',
    }
  } catch {
    return { username: 'Administrateur', role: 'ADMINISTRATEUR' }
  }
}

function withToken(url) {
  const token = localStorage.getItem('flotte.token')
  if (!token) return url
  const sep = url.includes('?') ? '&' : '?'
  return `${url}${sep}token=${encodeURIComponent(token)}`
}

function openModule(e, url) {
  e.preventDefault()
  window.location.href = withToken(url)
}

const MENU = [
  ['Tableau de bord', '/'],
  ['Liste des véhicules', '/vehicules'],
]

const LIBELLES = {
  DISPONIBLE: 'Disponible',
  EN_MISSION: 'En mission',
  EN_MAINTENANCE: 'En maintenance',
  HORS_SERVICE: 'Hors service',
}
const BARRES = {
  DISPONIBLE: 'bg-[#2f7d4f]',
  EN_MISSION: 'bg-[#0b6e8a]',
  EN_MAINTENANCE: 'bg-[#d99a1f]',
  HORS_SERVICE: 'bg-[#b3342a]',
}
const BORDURES = {
  DISPONIBLE: 'border-l-[#2f7d4f]',
  EN_MISSION: 'border-l-[#0b6e8a]',
  EN_MAINTENANCE: 'border-l-[#f2b33d]',
  HORS_SERVICE: 'border-l-[#b3342a]',
}

const carte = 'rounded-xl border border-[#d9dfe7] bg-white p-5 shadow-2xs'

function Barre({ libelle, valeur, total, couleur }) {
  const pct = total ? Math.round((valeur / total) * 100) : 0
  return (
    <div className="mb-3 last:mb-0">
      <div className="mb-1 flex justify-between text-sm">
        <span className="font-medium text-ink">{libelle}</span>
        <span className="text-[#5d6b7e] tabular-nums"><b className="text-ink">{valeur}</b> ({pct} %)</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-[#e6e9ee]">
        <div className={`h-full rounded-full transition-all ${couleur}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function Dashboard() {
  const [liste, setListe] = useState(null)
  const [erreur, setErreur] = useState('')

  useEffect(() => {
    api.lister()
      .then((res) => setListe(Array.isArray(res) ? res : (res?.data ?? res?.vehicules ?? [])))
      .catch((e) => setErreur(e.message))
  }, [])

  if (erreur) return <Alerte>{erreur}</Alerte>
  if (!liste) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-64 rounded-lg bg-slate-200/70 animate-pulse" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="h-24 rounded-xl bg-white border border-[#d9dfe7] animate-pulse" />
          ))}
        </div>
        <div className="rounded-xl border border-[#d9dfe7] bg-white p-6">
          <SkeletonRows rows={4} />
        </div>
      </div>
    )
  }

  const total = liste.length
  const compte = (s) => liste.filter((v) => v.statut === s).length
  const kmTotal = liste.reduce((somme, v) => somme + Number(v.kilometrage), 0)
  const kmMoyen = total ? Math.round(kmTotal / total) : 0
  const tauxDispo = total ? Math.round((compte('DISPONIBLE') / total) * 100) : 0

  const parCarburant = liste.reduce((acc, v) => {
    acc[v.typeCarburant] = (acc[v.typeCarburant] ?? 0) + 1
    return acc
  }, {})

  const aSurveiller = liste.filter((v) => v.statut === 'EN_MAINTENANCE' || v.statut === 'HORS_SERVICE')
  const recents = [...liste].sort((a, b) => b.id - a.id).slice(0, 5)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink">Tableau de bord</h1>
          <p className="text-sm text-[#5d6b7e] mt-1">Vue d&apos;ensemble du parc automobile</p>
        </div>
        <Link to="/vehicules" className={BTN.primary}>
          Gérer les véhicules
        </Link>
      </div>

      {/* Cartes de synthèse cliquables */}
      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-5">
        <Link to="/vehicules" className={`${carte} border-l-4 border-l-ink hover:border-brand transition-colors block`}>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5d6b7e]">Total véhicules</p>
          <p className="mt-1.5 text-3xl font-extrabold text-ink tabular-nums">{total}</p>
        </Link>
        {Object.keys(STATUTS).map((s) => (
          <Link
            key={s}
            to={`/vehicules?statut=${s}`}
            className={`${carte} border-l-4 ${BORDURES[s]} hover:border-brand transition-colors block`}
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-[#5d6b7e]">{LIBELLES[s]}</p>
            <p className="mt-1.5 text-3xl font-extrabold text-ink tabular-nums">{compte(s)}</p>
          </Link>
        ))}
      </div>

      {/* Répartition et indicateurs */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className={`${carte} lg:col-span-2`}>
          <h2 className="mb-4 text-base font-bold text-ink">Répartition par statut</h2>
          {Object.keys(STATUTS).map((s) => (
            <Barre key={s} libelle={LIBELLES[s]} valeur={compte(s)} total={total} couleur={BARRES[s]} />
          ))}
        </section>

        <section className={carte}>
          <h2 className="mb-4 text-base font-bold text-ink">Indicateurs</h2>
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-[#5d6b7e]">Taux de disponibilité</dt>
              <dd className="font-bold text-ink tabular-nums">{tauxDispo} %</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#5d6b7e]">Kilométrage total</dt>
              <dd className="font-bold text-ink tabular-nums">{km(kmTotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#5d6b7e]">Kilométrage moyen</dt>
              <dd className="font-bold text-ink tabular-nums">{km(kmMoyen)}</dd>
            </div>
          </dl>
          <h3 className="mb-3 mt-5 text-sm font-bold text-ink">Par type de carburant</h3>
          {Object.entries(parCarburant).map(([c, n]) => (
            <Barre key={c} libelle={c} valeur={n} total={total} couleur="bg-brand" />
          ))}
          {total === 0 && <p className="text-sm text-[#5d6b7e]">Aucune donnée</p>}
        </section>
      </div>

      {/* Listes */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className={carte}>
          <h2 className="mb-3 text-base font-bold text-ink">Véhicules à surveiller</h2>
          {aSurveiller.length === 0 ? (
            <p className="text-sm text-[#5d6b7e]">Aucun véhicule en maintenance ou hors service.</p>
          ) : (
            <ul className="divide-y divide-[#d9dfe7]">
              {aSurveiller.map((v) => (
                <li key={v.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <Link to={`/vehicules/${v.id}`} className="hover:text-brand hover:underline truncate">
                    <b className="text-ink">{v.immatriculation}</b>
                    <span className="ml-2 text-[#5d6b7e]">{v.marque} {v.modele}</span>
                  </Link>
                  <Badge statut={v.statut} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={carte}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-ink">Derniers véhicules ajoutés</h2>
            <Link to="/vehicules" className="text-sm font-semibold text-brand hover:underline">Voir la liste</Link>
          </div>
          {recents.length === 0 ? (
            <p className="text-sm text-[#5d6b7e]">Aucun véhicule enregistré.</p>
          ) : (
            <ul className="divide-y divide-[#d9dfe7]">
              {recents.map((v) => (
                <li key={v.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                  <Link to={`/vehicules/${v.id}`} className="hover:text-brand hover:underline truncate">
                    <b className="text-ink">{v.immatriculation}</b>
                    <span className="ml-2 text-[#5d6b7e]">{v.marque} {v.modele}</span>
                  </Link>
                  <span className="ml-auto mr-2 text-xs text-[#5d6b7e] tabular-nums whitespace-nowrap">{km(v.kilometrage)}</span>
                  <Badge statut={v.statut} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const user = getUserFromToken()
  const initials = (user.username || 'AD').slice(0, 2).toUpperCase()
  const roleLabel = ROLE_LABELS[user.role] ?? user.role

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  const handleLogout = () => {
    localStorage.removeItem('flotte.token')
    const sep = UNIFIED_LOGIN_URL.includes('?') ? '&' : '?'
    window.location.replace(`${UNIFIED_LOGIN_URL}${sep}logout=1`)
  }

  return (
    <ToastProvider>
      <div className="flex min-h-screen bg-app">
        {menuOpen && (
          <button
            type="button"
            aria-label="Fermer le menu"
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 z-30 bg-[#15233a]/45 backdrop-blur-[1px] lg:hidden"
          />
        )}

        <aside
          className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[#15233a] px-4 py-6 text-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
            menuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
          }`}
        >
          <div className="mb-7 flex items-center justify-between px-2">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-[10px] bg-[#f2b33d] text-xl font-extrabold text-[#15233a]" aria-hidden="true">F</span>
              <div>
                <strong className="block text-lg leading-tight">Flotte</strong>
                <span className="text-xs text-[#a9b6c9]">Module véhicules</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Fermer le menu"
              className="rounded-lg p-1.5 text-[#a9b6c9] hover:bg-white/10 hover:text-white lg:hidden"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          <nav className="flex flex-col gap-1" aria-label="Navigation principale">
            {MENU.map(([nom, to]) => (
              <NavLink
                key={nom}
                to={to}
                end={to === '/'}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2.5 text-sm transition-colors ${
                    isActive
                      ? 'bg-white font-bold text-[#15233a]'
                      : 'font-medium text-[#d3dcea] hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                {nom}
              </NavLink>
            ))}
          </nav>

          <div className="mt-6 border-t border-white/12 pt-4">
            <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-[#a9b6c9]">
              Autres modules
            </p>
            <div className="flex flex-col gap-1">
              <a href={PORTAIL_URL} onClick={(e) => openModule(e, PORTAIL_URL)} className="rounded-lg px-3 py-2 text-xs font-medium text-[#d3dcea] hover:bg-white/10 hover:text-white">
                ← Portail Flotte
              </a>
              <a href={CHAUFFEURS_URL} onClick={(e) => openModule(e, CHAUFFEURS_URL)} className="rounded-lg px-3 py-2 text-xs font-medium text-[#d3dcea] hover:bg-white/10 hover:text-white">
                Chauffeurs
              </a>
              <a href={CARBURANT_URL} onClick={(e) => openModule(e, CARBURANT_URL)} className="rounded-lg px-3 py-2 text-xs font-medium text-[#d3dcea] hover:bg-white/10 hover:text-white">
                Carburant
              </a>
              <a href={ENTRETIEN_URL} onClick={(e) => openModule(e, ENTRETIEN_URL)} className="rounded-lg px-3 py-2 text-xs font-medium text-[#d3dcea] hover:bg-white/10 hover:text-white">
                Entretien
              </a>
            </div>
          </div>

          <div className="mt-auto border-t border-white/12 pt-4 flex flex-col gap-3">
            <div className="flex items-center gap-2.5 px-1">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#dcedf3] text-xs font-extrabold text-[#095a72]">
                {initials}
              </span>
              <div className="min-w-0">
                <strong className="block truncate text-sm text-white">{user.username}</strong>
                <span className="block text-xs text-[#a9b6c9]">{roleLabel}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full rounded-lg border border-white/30 px-3 py-2 text-sm font-semibold text-white hover:bg-white/12 transition-colors cursor-pointer"
            >
              Se déconnecter
            </button>
          </div>
        </aside>

        <div className="min-w-0 flex-1 flex flex-col">
          <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#d9dfe7] bg-white/95 backdrop-blur-xs px-4 sm:px-6 lg:hidden">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label="Ouvrir le menu"
                className="rounded-lg border border-[#d9dfe7] bg-white p-2 text-ink hover:bg-[#f3f6f9]"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </svg>
              </button>
              <span className="font-bold text-ink">Flotte · Véhicules</span>
            </div>
            <span className="rounded-full bg-[#dcedf3] px-2.5 py-0.5 text-xs font-semibold text-[#095a72]">
              {user.username}
            </span>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 sm:py-8">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/vehicules" element={<Vehicules />} />
              <Route path="/vehicules/:id" element={<VehiculeDetail />} />
            </Routes>
          </main>
        </div>
      </div>
    </ToastProvider>
  )
}
