import { Navigate } from "react-router-dom";
import { useAuth } from "../components/AuthContext.jsx";
import { homeFor } from "../roles.js";

// "/" : envoie chaque rôle vers sa page d'accueil
export default function Home() {
  const { user, logout } = useAuth();
  const dest = homeFor(user?.role);
  if (dest) return <Navigate to={dest} replace />;
  return (
    <div className="panel">
      <h2>Accès refusé</h2>
      <p>Votre rôle ({user?.role ?? "inconnu"}) n&apos;a pas accès au module Entretien.</p>
      <button type="button" className="btn" onClick={logout}>Se déconnecter</button>
    </div>
  );
}
