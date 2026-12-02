import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";
import { useToast } from "./Toast.jsx";
import { LIBELLES, ROLES, STAFF } from "../roles.js";
import { getToken } from "../auth.js";

const host = typeof window !== "undefined" ? window.location.hostname : "localhost";
const PORTAIL_URL = import.meta.env.VITE_PORTAIL_URL || `http://${host}:5170`;
const VEHICULES_URL = import.meta.env.VITE_URL_VEHICULES || `http://${host}:5173/vehicules`;
const CHAUFFEURS_URL = import.meta.env.VITE_URL_CHAUFFEURS || `http://${host}:5174/chauffeurs`;
const CARBURANT_URL = import.meta.env.VITE_URL_CARBURANT || `http://${host}:5175`;

function withToken(url) {
  const token = getToken();
  if (!token) return url;
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}token=${encodeURIComponent(token)}`;
}

function openModule(e, url) {
  e.preventDefault();
  window.location.href = withToken(url);
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const role = user?.role;
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const deconnecter = () => {
    logout();
    toast("Vous êtes déconnecté.");
    navigate("/connexion", { replace: true });
  };

  return (
    <div className="shell">
      {menuOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Fermer le menu"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand-row">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">F</span>
            <div>
              <strong>Flotte</strong>
              <span>Module entretien</span>
            </div>
          </div>
          <button
            type="button"
            className="sidebar-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Fermer le menu"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <nav aria-label="Navigation principale">
          {STAFF.includes(role) && (
            <>
              <NavLink to="/entretien" end onClick={() => setMenuOpen(false)}>Tableau de bord</NavLink>
              <NavLink to="/entretien/vehicules" onClick={() => setMenuOpen(false)}>Véhicules</NavLink>
              <NavLink to="/entretien/liste" onClick={() => setMenuOpen(false)}>Entretiens</NavLink>
              <NavLink to="/entretien/liste?archives=seulement" onClick={() => setMenuOpen(false)}>Archives</NavLink>
            </>
          )}
          {role === ROLES.ADMIN && (
            <>
              <NavLink to="/entretien/nouveau" onClick={() => setMenuOpen(false)}>Nouvel entretien</NavLink>
              <NavLink to="/entretien/declarations" onClick={() => setMenuOpen(false)}>Déclarations de panne</NavLink>
              <NavLink to="/entretien/gestionnaires" onClick={() => setMenuOpen(false)}>Gestionnaires</NavLink>
              <NavLink to="/pannes/nouvelle" onClick={() => setMenuOpen(false)}>Déclarer une panne</NavLink>
            </>
          )}
          {role === ROLES.CHAUF && (
            <>
              <NavLink to="/pannes/nouvelle" onClick={() => setMenuOpen(false)}>Déclarer une panne</NavLink>
              <NavLink to="/pannes/mes-declarations" onClick={() => setMenuOpen(false)}>Mes déclarations</NavLink>
            </>
          )}
        </nav>

        {role === ROLES.ADMIN && (
          <div className="sidebar-modules">
            <span className="sidebar-section-label">Autres modules</span>
            <a href={PORTAIL_URL} onClick={(e) => openModule(e, PORTAIL_URL)}>← Portail Flotte</a>
            <a href={VEHICULES_URL} onClick={(e) => openModule(e, VEHICULES_URL)}>Véhicules</a>
            <a href={CHAUFFEURS_URL} onClick={(e) => openModule(e, CHAUFFEURS_URL)}>Chauffeurs</a>
            <a href={CARBURANT_URL} onClick={(e) => openModule(e, CARBURANT_URL)}>Carburant</a>
          </div>
        )}

        <div className="sidebar-foot">
          <div className="sidebar-user">
            <span className="avatar">{String(user?.username ?? "?").slice(0, 2).toUpperCase()}</span>
            <div>
              <strong>{user?.username}</strong>
              <span>{LIBELLES[role] ?? "Rôle inconnu"}</span>
            </div>
          </div>
          <button type="button" className="btn btn-logout" onClick={deconnecter}>Se déconnecter</button>
        </div>
      </aside>

      <div className="main-col">
        <header className="mobile-topbar">
          <div className="mobile-topbar-left">
            <button
              type="button"
              className="menu-btn"
              onClick={() => setMenuOpen(true)}
              aria-label="Ouvrir le menu"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <strong>Flotte · Entretien</strong>
          </div>
          <span className="badge badge-info">{user?.username}</span>
        </header>

        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
