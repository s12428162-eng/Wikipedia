import { useState, useEffect, useMemo } from "react";
import { Activity, Layers, Gauge, Users, Bot } from "lucide-react";
import { useOutletContext } from "react-router-dom";
import StatCard from "../components/StatCard";
import FilterBar from "../components/FilterBar";
import EditEventsTable from "../components/EditEventsTable";
export default function LiveMonitoring() {
  const {
    live,
    search,
    setSearch,
    wiki,
    setWiki,
    type,
    setType,
    sort,
    setSort,
  } = useOutletContext();
const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const events = useMemo(
    () =>
      live.events
        .filter(
          (e) =>
            (!wiki || e.wiki === wiki) &&
            (!type || e.bot === (type === "Bot")) &&
            `${e.title} ${e.user ?? ""}`
              .toLowerCase()
              .includes(search.toLowerCase()),
        )
        .sort((a, b) =>
          sort === "desc"
            ? b.timestamp - a.timestamp
            : a.timestamp - b.timestamp,
        )
        .slice(0, 15),
    [live.events, wiki, type, search, sort],
  );
  const s = live.stats;
  const num = (n) => Number(n).toLocaleString("en-US");
  const pct = (n) =>
    s?.totalEvents ? Math.round((n / s.totalEvents) * 100) + "%" : "0%";
  return (
    <>
      <div className="page-heading">
        <Activity size={40} />
        <div>
          <h1>Live Monitoring</h1>
          <p>Explore incoming Wikipedia edit events in real time.</p>
        </div>
      </div>
      <div className="stats grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {s ? (
          <>
            <StatCard
              icon={Layers}
              title="Events Received"
              value={num(s.totalEvents)}
              accent="blue"
              detail={
                live.mockMode ? (
                  <>
                    <em>↑ +12.4%</em> demo baseline
                  </>
                ) : (
                  "Total received"
                )
              }
            />
            <StatCard
              icon={Gauge}
              title="Events / Second"
              value={Number(s.eventsPerSecond).toFixed(1)}
              accent="green"
              detail={
                live.mockMode
                  ? "Simulated ingestion rate"
                  : "Live ingestion rate"
              }
            />
            <StatCard
              icon={Users}
              title="Human Edits"
              value={pct(s.humanEvents)}
              accent="purple"
              detail={`≈ ${num(s.humanEvents)} events`}
            />
            <StatCard
              icon={Bot}
              title="Bot Edits"
              value={pct(s.botEvents)}
              accent="pink"
              detail={`≈ ${num(s.botEvents)} events`}
            />
          </>
        ) : (
          Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="stat skeleton">
              {live.error ? "Unavailable" : "Loading…"}
            </div>
          ))
        )}
      </div>
      <FilterBar
        {...{ search, setSearch, wiki, setWiki, type, setType }}
        {...live}
      />
      {live.error && (
        <div role="alert" className="error">
          Connection error: {live.error}{" "}
          <button onClick={live.refresh}>Retry</button>
        </div>
      )}
      <EditEventsTable
        events={events}
        feed={
          live.paused
            ? "Paused"
            : live.mockMode
              ? "Demo Feed"
              : live.error
                ? "Disconnected"
                : live.updated
                  ? "Live Feed"
                  : "Connecting"
        }
        {...{ sort, setSort, now }}
      />
      <footer>
        {live.mockMode ? "Simulated data • " : ""}
        {live.updated
          ? "Last updated: " + new Date(live.updated).toLocaleTimeString()
          : "Waiting for data"}
      </footer>
    </>
  );
}
