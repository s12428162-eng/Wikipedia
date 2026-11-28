import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Activity,
  Layers,
  ChartNoAxesColumn,
  X,
} from "lucide-react";
const links = [
  ["/", "Overview Dashboard", LayoutDashboard],
  ["/live", "Live Monitoring", Activity],
  ["/articles", "Articles Analytics", Layers],
  ["/evaluation", "HLL++ Evaluation", ChartNoAxesColumn],
];
export default function Sidebar({ close, mockMode, pipeline }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="logo">W</span>
        <strong>
          Wiki<span>Pulse</span>
        </strong>
        <button
          className="drawer-close"
          onClick={close}
          aria-label="Close navigation"
        >
          <X />
        </button>
      </div>
      <div className="tagline">REAL-TIME WIKIPEDIA ANALYTICS</div>
      <nav>
        {links.map(([to, label, Icon]) => (
          <NavLink key={to} end={to === "/"} to={to} onClick={close}>
            <Icon size={23} />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="pipeline">
        <h3>DATA PIPELINE</h3>
        {[
          ["Kafka", "kafka"],
          ["Spark Streaming", "spark"],
          ["MongoDB", "mongodb"],
        ].map(([label, key]) => {
          const status = mockMode
            ? "Demo"
            : ["Online", "Offline", "Connecting"].includes(pipeline[key])
              ? pipeline[key]
              : "Unknown";
          return (
            <div className="service" key={key}>
              <span className={"dot " + status.toLowerCase()} />
              <span>{label}</span>
              <small className={"status " + status.toLowerCase()}>
                {status}
              </small>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
