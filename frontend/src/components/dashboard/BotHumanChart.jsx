import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";

const COLORS = ["#2188ff", "#a855f7"];

export default function BotHumanChart({ data }) {
  const bh = data?.botHuman;
  const chartData = bh
    ? [
        { name: "Human", value: bh.human },
        { name: "Bot", value: bh.bot },
      ]
    : [];
  return (
    <div className="card min-w-0">
      <h2>Bot vs Human</h2>
      <ResponsiveContainer width="100%" height={260}>
        <PieChart>
          <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={60} outerRadius={90} label>
            {chartData.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
