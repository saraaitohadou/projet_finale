import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../components/AuthContext.jsx";
import { clearToken, getToken, setToken } from "../auth.js";
import { api } from "../api.js";

const PORTAIL_ADMIN_URL = "http://localhost:5170";
const ENTRETIEN_FRONT_URL = "http://localhost:5176";
const ESPACE_CHAUFFEUR_URL = "http://localhost:8002/espace-chauffeur";

const ORIGINES_AUTORISEES = new Set([
  PORTAIL_ADMIN_URL,
  "http://localhost:5174",
  ENTRETIEN_FRONT_URL,
  "http://localhost:8002",
]);

// Un ?redirect= ne doit jamais envoyer l'utilisateur vers un domaine inconnu.
function urlAutorisee(raw) {
  if (!raw || !/^https?:\/\//i.test(raw)) return null;
  try {
    const u = new URL(raw);
    if (!ORIGINES_AUTORISEES.has(u.origin)) return null;
    if (u.origin === "http://localhost:5174" && u.pathname === "/connexion") return null;
    return u.toString();
  } catch {
    return null;
  }
}

function defautPour(role) {
  if (role === "gestionnaire") return ENTRETIEN_FRONT_URL;
  if (role === "admin") return PORTAIL_ADMIN_URL;
  return ESPACE_CHAUFFEUR_URL;
}

function RoleIcon({ id }) {
  if (id === "chauffeur") {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <circle cx="9" cy="10" r="2" />
        <path d="M6 16c.6-1.5 1.7-2.2 3-2.2s2.4.7 3 2.2" />
        <path d="M15 9.5h3.5" />
        <path d="M15 13h3.5" />
      </svg>
    );
  }
  if (id === "gestionnaire") {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
      </svg>
    );
  }
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}

function EyeIcon({ open }) {
  if (open) {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

const ONGLETS = [
  { id: "chauffeur", label: "Chauffeur" },
  { id: "gestionnaire", label: "Gestionnaire" },
  { id: "admin", label: "Administrateur" },
];

export default function Login() {
  const { user, login, logout } = useAuth();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const isLogout = params.get("logout") === "1";
  const redirectParam = params.get("redirect");

  const [role, setRole] = useState("chauffeur");
  const [cin, setCin] = useState("");
  const [numeroPermis, setNumeroPermis] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showSecret, setShowSecret] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [redirecting, setRedirecting] = useState(false);

  // Si on arrive depuis une déconnexion (?logout=1), on purge immédiatement la session locale de 5174
  useEffect(() => {
    if (isLogout) {
      clearToken();
      localStorage.removeItem("chauffeur_token");
      localStorage.removeItem("chauffeur_role");
      if (user) logout();
      setSuccessMsg("Vous avez été déconnecté.");
      window.history.replaceState({}, document.title, "/connexion");
    }
  }, [isLogout, user, logout]);

  const retourDemande = urlAutorisee(redirectParam);

  useEffect(() => {
    if (user && !redirecting && !isLogout && retourDemande) {
      window.location.replace(retourDemande);
    }
  }, [user, redirecting, isLogout, retourDemande]);

  if (user && !redirecting && !isLogout && !retourDemande) {
    return <Navigate to={location.state?.from || "/chauffeurs"} replace />;
  }

  const handleRoleChange = (newRole) => {
    setRole(newRole);
    setError("");
    setSuccessMsg("");
    setShowSecret(false);
  };

  const envoyer = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (role === "chauffeur") {
      if (!cin.trim() || !numeroPermis.trim()) {
        setError("Veuillez saisir à la fois votre CIN et votre numéro de permis.");
        return;
      }

      setLoading(true);
      try {
        const data = await api.loginChauffeur(cin.trim().toUpperCase(), numeroPermis.trim());
        if (!data || !data.access_token) {
          throw new Error("Réponse d'authentification invalide.");
        }

        localStorage.setItem("chauffeur_token", data.access_token);
        localStorage.setItem("chauffeur_role", "CHAUFFEUR");
        setSuccessMsg("Connexion réussie ! Redirection vers l'Espace Chauffeur...");

        setTimeout(() => {
          window.location.href = `http://localhost:8002/espace-chauffeur#token=${encodeURIComponent(data.access_token)}`;
        }, 400);
      } catch (err) {
        if (err.status === 403) {
          setError("Accès refusé : votre compte chauffeur est inactif. Veuillez contacter l'administrateur.");
        } else if (err.status === 401) {
          setError("Identifiants invalides : CIN ou numéro de permis incorrect.");
        } else {
          setError(err.message || "Erreur réseau : impossible de joindre le service Chauffeur.");
        }
      } finally {
        setLoading(false);
      }
    } else if (role === "gestionnaire") {
      if (!username.trim() || !password) {
        setError("Veuillez saisir votre identifiant et votre mot de passe gestionnaire.");
        return;
      }

      setLoading(true);
      setRedirecting(true);
      try {
        const data = await api.loginGestionnaire(username.trim(), password);
        if (!data || !data.access_token) {
          throw new Error("Réponse d'authentification invalide.");
        }
        setToken(data.access_token);
        const cible = urlAutorisee(redirectParam) || defautPour("gestionnaire");
        const sep = cible.includes("?") ? "&" : "?";
        setSuccessMsg("Connexion gestionnaire réussie ! Redirection...");
        setTimeout(() => {
          window.location.href = `${cible}${sep}token=${encodeURIComponent(data.access_token)}`;
        }, 300);
      } catch (err) {
        setRedirecting(false);
        setError(err.message || "Identifiant ou mot de passe gestionnaire incorrect.");
        setPassword("");
      } finally {
        setLoading(false);
      }
    } else {
      if (!username.trim() || !password) {
        setError("Veuillez saisir votre nom d'utilisateur et votre mot de passe administrateur.");
        return;
      }

      setLoading(true);
      setRedirecting(true);
      try {
        await login(username.trim(), password);
        const token = getToken();
        const cible = urlAutorisee(redirectParam) || defautPour("admin");
        const sep = cible.includes("?") ? "&" : "?";
        setSuccessMsg("Connexion administrateur réussie ! Redirection...");
        setTimeout(() => {
          window.location.href = `${cible}${sep}token=${encodeURIComponent(token)}`;
        }, 300);
      } catch (err) {
        setRedirecting(false);
        if (err.status === 401) {
          setError("Identifiant ou mot de passe administrateur incorrect.");
        } else if (err.status === 403) {
          setError("Accès refusé : ce compte ne dispose pas des privilèges administrateur.");
        } else {
          setError(err.message || "Erreur réseau : impossible de joindre le service d'authentification.");
        }
        setPassword("");
      } finally {
        setLoading(false);
      }
    }
  };

  const libelleBouton = {
    chauffeur: "Se connecter en tant que Chauffeur",
    gestionnaire: "Se connecter en tant que Gestionnaire",
    admin: "Se connecter en tant qu'Administrateur",
  }[role];

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={envoyer} noValidate>
        <div className="brand brand-dark">
          <span className="brand-mark" aria-hidden="true">F</span>
          <div>
            <strong>Gestion de Flotte</strong>
            <span>Portail unique d&apos;authentification</span>
          </div>
        </div>

        <div>
          <h1>Connexion</h1>
          <p className="muted">Choisissez votre rôle pour accéder à votre espace dédié.</p>
        </div>

        <div className="role-selector role-selector-3" role="tablist" aria-label="Sélection du rôle">
          {ONGLETS.map((o) => (
            <button
              key={o.id}
              type="button"
              role="tab"
              aria-selected={role === o.id}
              className={`role-tab-btn ${role === o.id ? "active" : ""}`}
              onClick={() => handleRoleChange(o.id)}
            >
              <RoleIcon id={o.id} />
              <span>{o.label}</span>
            </button>
          ))}
        </div>

        {error && <p className="alert alert-bad" role="alert">{error}</p>}
        {successMsg && <p className="alert alert-ok" role="status">{successMsg}</p>}

        {role === "chauffeur" ? (
          <>
            <label className="field">
              <span>CIN Conducteur</span>
              <input
                value={cin}
                onChange={(e) => { setCin(e.target.value); if (error) setError(""); }}
                placeholder="Ex. J123456"
                autoComplete="username"
                style={{ textTransform: "uppercase" }}
                autoFocus
              />
              <small className="muted">1 ou 2 lettres suivies de 5 ou 6 chiffres</small>
            </label>
            <label className="field">
              <span>Numéro de permis</span>
              <div className="input-wrap">
                <input
                  type={showSecret ? "text" : "password"}
                  value={numeroPermis}
                  onChange={(e) => { setNumeroPermis(e.target.value); if (error) setError(""); }}
                  placeholder="Ex. PERM-88412"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="input-toggle"
                  onClick={() => setShowSecret((s) => !s)}
                  aria-label={showSecret ? "Masquer le numéro de permis" : "Afficher le numéro de permis"}
                >
                  <EyeIcon open={showSecret} />
                </button>
              </div>
            </label>
          </>
        ) : (
          <>
            <label className="field">
              <span>
                {role === "admin" ? "Identifiant administrateur" : "Identifiant gestionnaire"}
              </span>
              <input
                value={username}
                onChange={(e) => { setUsername(e.target.value); if (error) setError(""); }}
                placeholder={role === "admin" ? "Ex. admin" : "Ex. gest1"}
                autoComplete="username"
                autoFocus
              />
            </label>
            <label className="field">
              <span>Mot de passe</span>
              <div className="input-wrap">
                <input
                  type={showSecret ? "text" : "password"}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); if (error) setError(""); }}
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="input-toggle"
                  onClick={() => setShowSecret((s) => !s)}
                  aria-label={showSecret ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                >
                  <EyeIcon open={showSecret} />
                </button>
              </div>
            </label>
          </>
        )}

        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
          {loading ? "Connexion en cours..." : libelleBouton}
        </button>
      </form>
    </div>
  );
}
