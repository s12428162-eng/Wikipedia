import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

export default function TopLanguagesChart({ data }) {
  const langs = data?.languages ?? [];
  const formatted = [...langs].sort((a, b) => b.edits - a.edits).map((l) => ({ name: l.name, edits: l.edits }));
  return (
    <div className="card min-w-0">
      <h2>Top Wikipedia Languages</h2>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={formatted} layout="vertical">
          <XAxis type="number" />
          <YAxis dataKey="name" type="category" width={90} />
          <Tooltip />
          <Bar dataKey="edits" fill="#4ade80" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
