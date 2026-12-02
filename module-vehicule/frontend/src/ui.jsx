import { useEffect, useId } from 'react'

export const STATUTS = {
  DISPONIBLE: 'bg-[#e2f2e8] text-[#2f7d4f]',
  EN_MISSION: 'bg-[#dcedf3] text-[#0b6e8a]',
  EN_MAINTENANCE: 'bg-[#fbeccc] text-[#9a6200]',
  HORS_SERVICE: 'bg-[#f9e0dd] text-[#b3342a]',
}

export const STATUT_LABELS = {
  DISPONIBLE: 'Disponible',
  EN_MISSION: 'En mission',
  EN_MAINTENANCE: 'En maintenance',
  HORS_SERVICE: 'Hors service',
}

export const CARBURANTS = ['Diesel', 'Essence', 'Hybride', 'Électrique']

export const km = (n) => `${Number(n || 0).toLocaleString('fr-FR')} km`

export const BTN = {
  primary: 'inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors',
  ghost: 'inline-flex items-center justify-center gap-2 rounded-lg border border-[#d9dfe7] bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-[#f3f6f9] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors',
  danger: 'inline-flex items-center justify-center gap-2 rounded-lg bg-[#b3342a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#962a21] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors',
}

export const inp = (erreur) =>
  `mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm font-normal text-ink outline-none transition-colors ${
    erreur
      ? 'border-[#b3342a] bg-[#fff8f7]'
      : 'border-[#b9c3d0] hover:border-[#8898ad] focus:border-brand'
  }`

export function Badge({ statut }) {
  const label = STATUT_LABELS[statut] ?? statut
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${STATUTS[statut] ?? 'bg-[#e6e9ee] text-[#5d6b7e]'}`}>
      {label}
    </span>
  )
}

export function Alerte({ ok, children }) {
  return (
    <div
      role={ok ? 'status' : 'alert'}
      className={`mb-4 rounded-lg border px-4 py-3 text-sm font-medium ${
        ok
          ? 'border-[#b9dfc7] bg-[#e2f2e8] text-[#225c39]'
          : 'border-[#efb7b1] bg-[#f9e0dd] text-[#7d241d]'
      }`}
    >
      {children}
    </div>
  )
}

export function Modal({ children, onClose, title }) {
  const titleId = useId()

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#15233a]/55 p-4 backdrop-blur-[2px]"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        className="w-full max-w-lg rounded-2xl border border-[#d9dfe7] bg-white p-6 sm:p-7 shadow-2xl relative"
      >
        {title && (
          <div className="mb-4 flex items-start justify-between gap-4">
            <h2 id={titleId} className="text-xl font-bold text-ink">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer la fenêtre"
              className="rounded-lg p-1.5 text-[#5d6b7e] hover:bg-[#f3f6f9] hover:text-ink cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        )}
        {children}
      </section>
    </div>
  )
}

export function Field({ label, required, hint, error, children }) {
  return (
    <label className="block text-sm font-semibold text-ink">
      <span>
        {label}
        {required && <span className="text-[#b3342a]" aria-hidden="true"> *</span>}
      </span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs font-normal text-[#b3342a]">{error}</span>
      ) : (
        hint && <span className="mt-1 block text-xs font-normal text-[#5d6b7e]">{hint}</span>
      )}
    </label>
  )
}

export function SupprimerModal({ v, busy, onCancel, onConfirm }) {
  return (
    <Modal onClose={onCancel} title="Supprimer ce véhicule ?">
      <div className="flex flex-col items-center text-center pt-1">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#f9e0dd] text-[#b3342a]">
          <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
            <path d="M10 11v6" />
            <path d="M14 11v6" />
            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
          </svg>
        </div>
        <p className="text-sm text-[#5d6b7e] leading-relaxed">
          Le véhicule <strong className="text-ink">{v.immatriculation}</strong> ({v.marque} {v.modele}) sera définitivement supprimé.
        </p>
        <div className="mt-6 flex w-full justify-end gap-3">
          <button type="button" className={BTN.ghost} onClick={onCancel} disabled={busy}>Annuler</button>
          <button type="button" className={BTN.danger} onClick={onConfirm} disabled={busy}>
            {busy ? 'Suppression…' : 'Supprimer'}
          </button>
        </div>
      </div>
    </Modal>
  )
}

export function SkeletonRows({ rows = 5 }) {
  return (
    <div className="space-y-2.5 py-2" aria-busy="true" aria-label="Chargement en cours">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-12 rounded-lg bg-slate-100 animate-pulse" />
      ))}
    </div>
  )
}
