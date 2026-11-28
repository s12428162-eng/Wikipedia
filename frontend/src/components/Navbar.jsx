import { useState } from "react";
import { Menu, Info, Bell, Users, ChevronDown } from "lucide-react";
export default function Navbar({ toggle, page, feed }) {
  const [open, setOpen] = useState("");
  const panels = {
    info: "WikiPulse monitors Wikipedia edits through Kafka, Spark and MongoDB.",
    notifications: "No new notifications.",
    team: "WikiPulse university project team.",
  };
  return (
    <header className="navbar">
      <button onClick={toggle} aria-label="Toggle sidebar">
        <Menu />
      </button>
      <div className="breadcrumb">
        Workspace <span>/</span> <b>{page}</b>
      </div>
      <div className="navright">
        <span className="stream">
          <i
            className={"dot " + (feed === "Live Stream" ? "online" : "demo")}
          />
          {feed}
        </span>
        {[
          [Info, "info"],
          [Bell, "notifications"],
          [Users, "team"],
        ].map(([Icon, key]) => (
          <div className="navcontrol" key={key}>
            <button
              aria-label={key}
              aria-expanded={open === key}
              onClick={() => setOpen(open === key ? "" : key)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setOpen("");
              }}
            >
              <Icon size={22} />
              {key === "team" && (
                <>
                  <span>WikiPulse Team</span>
                  <ChevronDown size={16} />
                </>
              )}
            </button>
            {open === key && <div className="popover">{panels[key]}</div>}
          </div>
        ))}
      </div>
    </header>
  );
}
