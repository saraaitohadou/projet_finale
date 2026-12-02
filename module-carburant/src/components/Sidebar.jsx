import { useEffect, useState } from "react";
import { Fuel, LayoutDashboard, List, TriangleAlert, BarChart3, X, LogOut } from "lucide-react";
import { NavLink } from "react-router-dom";
import { getAlerts } from "../services/api";
import { useAuth } from "./AuthContext";
import { getToken } from "../auth";

const host = typeof window !== "undefined" ? window.location.hostname : "localhost";
const PORTAIL_URL = import.meta.env.VITE_PORTAIL_URL || `http://${host}:5170`;
const VEHICULES_URL = import.meta.env.VITE_URL_VEHICULES || `http://${host}:5173/vehicules`;
const CHAUFFEURS_URL = import.meta.env.VITE_URL_CHAUFFEURS || `http://${host}:5174/chauffeurs`;
const ENTRETIEN_URL = import.meta.env.VITE_URL_ENTRETIEN || `http://${host}:5176/entretien`;

function withToken(url) {
  const token = getToken();
  if (!token) return url;
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}token=${encodeURIComponent(token)}`;
}

function openModule(event, url) {
  event.preventDefault();
  window.location.href = withToken(url);
}

const links = [
  { to: "/", label: "Tableau de bord", icon: LayoutDashboard },
  { to: "/pleins", label: "Pleins", icon: List },
  { to: "/alertes", label: "Alertes", icon: TriangleAlert },
  { to: "/stats", label: "Statistiques", icon: BarChart3 },
];

export default function Sidebar({ open, onClose }) {
  const [alertCount, setAlertCount] = useState(0);
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    onClose();
    const baseAuth = import.meta.env.VITE_AUTH_URL || "http://localhost:5174/connexion";
    const sep = baseAuth.includes("?") ? "&" : "?";
    window.location.replace(`${baseAuth}${sep}logout=1`);
  };

  useEffect(() => {
    getAlerts().then((alerts) => setAlertCount(alerts.length)).catch(() => setAlertCount(0));
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const visibleLinks = user?.role === "CHAUFFEUR"
    ? links.filter((link) => link.to !== "/nouveau")
    : links;

  return (
    <>
      {open && <button className="sidebar-backdrop" type="button" aria-label="Fermer le menu" onClick={onClose} />}
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <div className="brand-row">
          <div className="brand">
            <span className="brand-icon" aria-hidden="true"><Fuel size={20} /></span>
            <span>Flotte · Carburant</span>
          </div>
          <button className="sidebar-close" type="button" onClick={onClose} aria-label="Fermer le menu"><X size={20} /></button>
        </div>
        <nav className="nav-list" aria-label="Navigation principale">
          {visibleLinks.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === "/"} onClick={onClose} className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>
              <Icon size={18} />
              <span>{label}</span>
              {to === "/alertes" && alertCount > 0 && <span className="nav-badge" aria-label={`${alertCount} alertes`}>{alertCount}</span>}
            </NavLink>
          ))}
        </nav>

        {user?.role !== "CHAUFFEUR" && (
          <div className="sidebar-modules">
            <span className="sidebar-section-label">Autres modules</span>
            <a href={PORTAIL_URL} onClick={(e) => openModule(e, PORTAIL_URL)}>← Portail Flotte</a>
            <a href={VEHICULES_URL} onClick={(e) => openModule(e, VEHICULES_URL)}>Véhicules</a>
            <a href={CHAUFFEURS_URL} onClick={(e) => openModule(e, CHAUFFEURS_URL)}>Chauffeurs</a>
            <a href={ENTRETIEN_URL} onClick={(e) => openModule(e, ENTRETIEN_URL)}>Entretien</a>
          </div>
        )}

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <span className="sidebar-user-avatar">{(user?.username || "U").charAt(0).toUpperCase()}</span>
            <div>
              <strong>{user?.username || "Utilisateur"}</strong>
              <span>{user?.role === "CHAUFFEUR" ? "Chauffeur" : "Administrateur"}</span>
            </div>
          </div>
          <button className="logout-button" type="button" onClick={handleLogout}>
            <LogOut size={18} />
            <span>Se déconnecter</span>
          </button>
        </div>
      </aside>
    </>
  );
}
