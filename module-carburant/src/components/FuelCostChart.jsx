import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function FuelCostChart({ data }) {
  return (
    <section className="card chart-card" aria-labelledby="chart-title">
      <div className="card-heading"><h2 id="chart-title">Coût mensuel du carburant (MAD)</h2></div>
      <div className="chart-wrap">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 24, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "var(--text-secondary)", fontSize: 12 }} />
            <YAxis axisLine={false} tickLine={false} tick={{ fill: "var(--text-secondary)", fontSize: 11 }} />
            <Tooltip cursor={{ fill: "var(--blue-50)" }} formatter={(value) => `${new Intl.NumberFormat("fr-MA").format(value)} MAD`} />
            <Bar dataKey="total" fill="var(--blue-500)" radius={[7, 7, 0, 0]} label={{ position: "top", fill: "var(--text-secondary)", fontSize: 11, formatter: (v) => new Intl.NumberFormat("fr-MA").format(v) }} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
