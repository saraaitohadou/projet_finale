import { useCallback, useEffect, useMemo, useState } from "react";
import { CircleDollarSign, Droplets, Gauge } from "lucide-react";
import KpiCard from "../components/KpiCard";
import FuelCostChart from "../components/FuelCostChart";
import AlertsPanel from "../components/AlertsPanel";
import FillUpsTable from "../components/FillUpsTable";
import { getDashboardData } from "../services/api";
import { formatMontant, formatNombre } from "../utils/formatters";

export default function Dashboard() {
  const [fills, setFills] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(() => {
    setLoading(true);
    setError("");
    getDashboardData()
      .then((data) => {
        setFills(data.pleins ?? []);
        setAlerts(data.alertes ?? []);
      })
      .catch((err) => {
        setError(err.message || "Impossible de charger les données du tableau de bord.");
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const now = new Date();
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const monthFills = fills.filter((fill) => fill.date_plein?.startsWith(monthKey));
  const monthlyCost = monthFills.reduce((sum, fill) => sum + (fill.montant_total || 0), 0);
  const monthlyLitres = monthFills.reduce((sum, fill) => sum + (fill.quantite_litres || 0), 0);
  const consumptions = monthFills.map((fill) => fill.consommation_l_100km).filter((value) => value != null);
  const averageConsumption = consumptions.length ? consumptions.reduce((sum, value) => sum + value, 0) / consumptions.length : null;
  const chartData = useMemo(() => {
    const monthNames = ["Janv.","Févr.","Mars","Avr.","Mai","Juin","Juil.","Août","Sept.","Oct.","Nov.","Déc."];
    return Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      return {
        key,
        label: monthNames[date.getMonth()],
        total: fills.filter((fill) => fill.date_plein?.startsWith(key)).reduce((sum, fill) => sum + (fill.montant_total || 0), 0),
      };
    });
  }, [fills]);

  return (
    <main className="page-content" aria-busy={loading}>
      {error && (
        <div className="error-banner" role="alert" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
          <span>{error}</span>
          <button type="button" className="secondary-button" onClick={loadDashboard}>Réessayer</button>
        </div>
      )}

      {loading ? (
        <section className="kpi-grid" aria-label="Chargement des indicateurs">
          <div className="kpi-skeleton" />
          <div className="kpi-skeleton" />
          <div className="kpi-skeleton" />
        </section>
      ) : (
        <section className="kpi-grid" aria-label="Indicateurs du mois">
          <KpiCard label="Coût du mois" value={formatMontant(monthlyCost)} icon={CircleDollarSign} />
          <KpiCard label="Litres du mois" value={formatNombre(monthlyLitres, 1)} unit="L" icon={Droplets} />
          <KpiCard label="Consommation moyenne" value={averageConsumption == null ? "—" : `${formatNombre(averageConsumption, 1)} L/100 km`} icon={Gauge} />
        </section>
      )}

      <section className="dashboard-grid">
        <FuelCostChart data={chartData} />
        <AlertsPanel alerts={alerts} />
      </section>
      <FillUpsTable fills={fills} />
    </main>
  );
}
