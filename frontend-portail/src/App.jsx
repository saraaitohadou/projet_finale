import { useEffect, useState } from 'react'
import { MODULES } from './config/modules'

const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost'
const LOGIN_URL = import.meta.env.VITE_UNIFIED_LOGIN_URL || `http://${host}:5174/connexion`

const ROLE_LABELS = {
  ADMINISTRATEUR: 'Administrateur',
  GESTIONNAIRE: 'Gestionnaire',
  CHAUFFEUR: 'Chauffeur',
}

function parseUserFromToken(token) {
  if (!token) return null
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    if (payload.exp && payload.exp * 1000 <= Date.now()) return null
    return {
      username: payload.name ?? payload.sub ?? 'admin',
      role: payload.role ?? 'ADMINISTRATEUR',
    }
  } catch {
    return null
  }
}

function ModuleIcon({ id }) {
  switch (id) {
    case 'vehicules':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 17h14v-5l-2-5H7l-2 5v5z" />
          <circle cx="7.5" cy="17.5" r="1.5" />
          <circle cx="16.5" cy="17.5" r="1.5" />
          <path d="M5 12h14" />
        </svg>
      )
    case 'chauffeurs':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="9" cy="10" r="2.2" />
          <path d="M6 16c.6-1.7 1.8-2.5 3-2.5s2.4.8 3 2.5" />
          <path d="M14.5 9.5h4" />
          <path d="M14.5 13h4" />
        </svg>
      )
    case 'carburant':
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 20V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v15" />
          <path d="M2 20h15" />
          <path d="M7 7h5v4H7z" />
          <path d="M15 8h2a2 2 0 0 1 2 2v6a1.5 1.5 0 0 0 3 0v-5l-2-2" />
        </svg>
      )
    case 'entretien':
    default:
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
        </svg>
      )
  }
}

const MODULE_STYLES = {
  vehicules: {
    label: 'Parc Automobile',
    highlights: 'Immatriculations, kilométrage & disponibilité',
    bgIcon: 'bg-sky-50 text-primary',
    borderHover: 'hover:border-primary/60',
    badge: 'bg-sky-50 text-primary border border-sky-200/70',
    accentBar: 'bg-primary',
  },
  chauffeurs: {
    label: 'Conducteurs',
    highlights: 'Permis, éligibilité & suivi des missions',
    bgIcon: 'bg-emerald-50 text-emerald-700',
    borderHover: 'hover:border-emerald-500/60',
    badge: 'bg-emerald-50 text-emerald-700 border border-emerald-200/70',
    accentBar: 'bg-emerald-600',
  },
  carburant: {
    label: 'Consommation',
    highlights: 'Pleins, alertes surconsommation & coûts',
    bgIcon: 'bg-amber-50 text-amber-700',
    borderHover: 'hover:border-amber-500/60',
    badge: 'bg-amber-50 text-amber-800 border border-amber-200/70',
    accentBar: 'bg-amber-500',
  },
  entretien: {
    label: 'Maintenance',
    highlights: 'Révisions préventives, pannes & historique',
    bgIcon: 'bg-indigo-50 text-indigo-700',
    borderHover: 'hover:border-indigo-500/60',
    badge: 'bg-indigo-50 text-indigo-700 border border-indigo-200/70',
    accentBar: 'bg-indigo-600',
  },
}

const QUICK_ACTIONS = [
  {
    id: 'vehicules',
    label: 'Gérer les véhicules',
    target: (mod) => mod.urlFrontend,
  },
  {
    id: 'chauffeurs',
    label: 'Ajouter un chauffeur',
    target: (mod) => mod.urlFrontend.replace(/\/chauffeurs\/?$/, '/chauffeurs/nouveau'),
  },
  {
    id: 'carburant',
    label: 'Saisir un plein',
    target: (mod) => `${mod.urlFrontend.replace(/\/$/, '')}/nouveau`,
  },
  {
    id: 'entretien',
    label: 'Planifier un entretien',
    target: (mod) => mod.urlFrontend.replace(/\/entretien\/?$/, '/entretien/nouveau'),
  },
]

export default function App() {
  const [token] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    const urlToken = params.get('token')
    if (urlToken) {
      localStorage.setItem('flotte.token', urlToken)
      window.history.replaceState({}, document.title, window.location.pathname)
      return urlToken
    }
    return localStorage.getItem('flotte.token')
  })

  const user = parseUserFromToken(token)

  useEffect(() => {
    if (!token) {
      window.location.replace(LOGIN_URL)
    }
  }, [token])

  const handleLogout = () => {
    localStorage.removeItem('flotte.token')
    const sep = LOGIN_URL.includes('?') ? '&' : '?'
    window.location.replace(`${LOGIN_URL}${sep}logout=1`)
  }

  const ouvrirModule = (urlFrontend) => {
    const separator = urlFrontend.includes('?') ? '&' : '?'
    window.location.href = `${urlFrontend}${separator}token=${encodeURIComponent(token)}`
  }

  if (!token) {
    return null
  }

  const initials = (user?.username || 'AD').slice(0, 2).toUpperCase()
  const roleLabel = ROLE_LABELS[user?.role] ?? 'Administrateur'

  return (
    <div className="min-h-screen bg-app flex flex-col">
      <header className="bg-ink text-white border-b border-slate-800/90 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap justify-between items-center gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[10px] bg-brand-mark text-ink font-extrabold text-xl flex items-center justify-center shadow-sm shrink-0" aria-hidden="true">
              F
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-bold tracking-tight leading-none">Flotte Manager</span>
                <span className="text-[11px] bg-slate-800/90 text-slate-200 border border-slate-700 px-2.5 py-0.5 rounded-full font-semibold">
                  Portail central
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5 hidden sm:block">
                Pilotage unifié du parc automobile
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5 bg-slate-800/75 pl-2 pr-3 py-1.5 rounded-full border border-slate-700/80">
              <span className="w-7 h-7 rounded-full bg-brand-mark text-ink text-xs font-extrabold flex items-center justify-center">
                {initials}
              </span>
              <span className="text-xs text-slate-300 leading-tight">
                <strong className="text-white block font-semibold">{user?.username || 'admin'}</strong>
                <span className="text-[11px] text-slate-400">{roleLabel}</span>
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 text-sm font-semibold bg-slate-800 hover:bg-red-600 text-slate-100 hover:text-white px-3.5 py-2 rounded-lg border border-slate-700 hover:border-red-600 transition cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              <span className="hidden sm:inline">Déconnexion</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto py-8 sm:py-12 px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold text-primary uppercase tracking-widest mb-1.5">
              Vue d&apos;ensemble
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
              Gestion de votre flotte
            </h1>
            <p className="text-muted mt-1.5 max-w-2xl text-sm sm:text-base">
              Sélectionnez un espace métier ci-dessous pour piloter vos véhicules, conducteurs, pleins de carburant et opérations de maintenance.
            </p>
          </div>
        </div>

        {/* Raccourcis métier rapides */}
        <section aria-label="Accès rapides" className="mb-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-muted mr-1">
              Accès rapides :
            </span>
            {QUICK_ACTIONS.map((action) => {
              const mod = MODULES.find((m) => m.id === action.id)
              if (!mod) return null
              return (
                <button
                  key={action.label}
                  type="button"
                  onClick={() => ouvrirModule(action.target(mod))}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-line text-xs sm:text-sm font-semibold text-ink hover:border-primary hover:text-primary hover:bg-sky-50/50 transition cursor-pointer shadow-2xs"
                >
                  <span aria-hidden="true" className="text-primary font-bold">+</span>
                  {action.label}
                </button>
              )
            })}
          </div>
        </section>

        {/* Grille des 4 modules */}
        <section aria-label="Modules de gestion">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
            {MODULES.map((mod, index) => {
              const fallbackKeys = ['vehicules', 'chauffeurs', 'carburant', 'entretien']
              const style =
                MODULE_STYLES[mod.id] ||
                MODULE_STYLES[fallbackKeys[index % fallbackKeys.length]]

              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => ouvrirModule(mod.urlFrontend)}
                  className={`text-left bg-white rounded-2xl p-6 sm:p-7 shadow-sm hover:shadow-lg border border-line ${style.borderHover} cursor-pointer transition-all duration-200 hover:-translate-y-0.5 group flex flex-col justify-between relative overflow-hidden`}
                >
                  <span className={`absolute top-0 left-0 right-0 h-1 ${style.accentBar} opacity-80 group-hover:opacity-100 transition-opacity`} aria-hidden="true" />
                  <div>
                    <div className="flex items-start justify-between mb-5">
                      <div
                        className={`w-12 h-12 rounded-xl ${style.bgIcon} flex items-center justify-center shadow-2xs`}
                      >
                        <ModuleIcon id={mod.id} />
                      </div>
                      <span
                        className={`text-xs font-semibold px-3 py-1 rounded-full ${style.badge}`}
                      >
                        {style.label}
                      </span>
                    </div>

                    <h2 className="text-xl font-bold text-ink group-hover:text-primary transition-colors">
                      {mod.titre}
                    </h2>
                    <p className="text-sm text-muted mt-2 leading-relaxed">
                      {mod.description}
                    </p>
                    <p className="text-xs font-medium text-slate-400 mt-3">
                      {style.highlights}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-sm font-semibold text-ink group-hover:text-primary transition-colors">
                    <span>Ouvrir le module</span>
                    <svg
                      viewBox="0 0 24 24"
                      className="w-4 h-4 transform group-hover:translate-x-1 transition-transform"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </svg>
                  </div>
                </button>
              )
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-line/70 bg-white/60 py-4 px-4 sm:px-6 text-center text-xs text-muted">
        Flotte Manager · Plateforme intégrée de gestion de flotte automobile
      </footer>
    </div>
  )
}
