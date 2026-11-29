import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export default function EditingActivityChart({ data }) {
  const windows = data?.activity?.windows ?? [];
  const formatted = windows.map((w) => ({
    time: new Date(w.timestamp * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    edits: w.edits,
  }));
  return (
    <div className="card min-w-0">
      <h2>Editing Activity Over Time</h2>
      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={formatted}>
          <CartesianGrid strokeDasharray="3 3" stroke="#223349" />
          <XAxis dataKey="time" stroke="#a8b8ce" />
          <YAxis stroke="#a8b8ce" />
          <Tooltip />
          <Area type="monotone" dataKey="edits" stroke="#2188ff" fill="#2188ff" fillOpacity={0.3} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
