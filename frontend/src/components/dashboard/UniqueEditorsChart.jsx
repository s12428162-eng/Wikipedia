import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export default function UniqueEditorsChart({ data }) {
  const windows = data?.activity?.windows ?? [];
  if (!windows.some((w) => w.editors != null)) {
  return (
    <div className="card min-w-0">
      <h2>Estimated Unique Editors Over Time</h2>
      <p className="text-sm text-slate-400 mt-4">
        HLL++ results are not available yet.
      </p>
    </div>
  );
}
  const formatted = windows.map((w) => ({
    time: new Date(w.timestamp * 1000).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    editors: w.editors,
  }));
  return (
    <div className="card min-w-0">
      <h2>Estimated Unique Editors Over Time</h2>
      <p className="text-sm text-slate-400 mb-2">
        Estimated distinct editors per 5-minute window using HyperLogLog++ (RSD = 5%).
      </p>
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={formatted}>
          <CartesianGrid strokeDasharray="3 3" stroke="#223349" />
          <XAxis dataKey="time" stroke="#a8b8ce" />
          <YAxis stroke="#a8b8ce" />
          <Tooltip />
          <Line
  type="monotone"
  dataKey="editors"
  stroke="#facc15"
  strokeWidth={2}
  dot={{ r: 3 }}
  connectNulls={false}
/>
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
