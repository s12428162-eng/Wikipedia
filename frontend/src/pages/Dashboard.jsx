import { useMemo } from "react";
import { Activity, Globe, Users, Zap, RefreshCw } from "lucide-react";
import StatCard from "../components/StatCard";
import useDashboard from "../hooks/useDashboard";
import EditingActivityChart from "../components/dashboard/EditingActivityChart";
import BotHumanChart from "../components/dashboard/BotHumanChart";
import TopLanguagesChart from "../components/dashboard/TopLanguagesChart";
import UniqueEditorsChart from "../components/dashboard/UniqueEditorsChart";

export default function Dashboard() {
  const { range, setRange, ranges, data, loading, error, lastUpdated, refresh } = useDashboard("Last Hour");

  const summary = data?.summary;
const num = (n) => n == null ? "N/A" : Number(n).toLocaleString("en-US");  const pct = (n, total) => (total ? Math.round((n / total) * 100) + "%" : "0%");

  const cards = useMemo(() => {
    if (!summary) return null;
    return [
      { icon: Activity, title: "Total Edits", value: num(summary.totalEdits), accent: "blue", detail: "Across all wikis" },
      { icon: Users, title: "Estimated Unique Editors (HLL++)", value: num(summary.uniqueEditors), accent: "purple", detail: "Latest finalized 5-minute window"  },
      { icon: Globe, title: "Active Languages", value: summary.activeLanguages, accent: "green", detail: "Wikis with recent edits" },
      { icon: Zap, title: "Edits Per Second", value: Number(summary.editsPerSecond).toFixed(2), accent: "pink", detail: "Average rate in selected range" },
    ];
  }, [summary]);

  const lastUpdatedText = lastUpdated ? new Date(lastUpdated).toLocaleTimeString() : "—";

  return (
    <>
      <div className="page-heading">
        <Activity size={40} />
        <div>
          <h1>Overview Dashboard</h1>
          <p>Real-time insights into Wikipedia editing activity worldwide.</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center justify-between gap-4 mb-4 min-w-0">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <span className="feed">
            <i className="dot" />
            MongoDB Data
          </span>
          <span className="text-sm text-slate-400 break-words">
            Last updated: {lastUpdatedText}
          </span>

          {summary?.rangeEnd && (
            <span className="text-sm text-slate-400">
              Data period: {new Date(summary.rangeStart).toISOString()}
              {" — "}
              {new Date(summary.rangeEnd).toISOString()}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <select
            aria-label="Time range"
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="field min-w-0 flex-1 sm:flex-none"
          >
            {ranges.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <button
            className="primary shrink-0"
            onClick={refresh}
            disabled={loading}
          >
            <RefreshCw className={loading ? "animate-spin" : ""} />
            {loading ? "Loading" : "Refresh"}
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="error">
          {error} <button onClick={refresh}>Retry</button>
        </div>
      )}

      {loading && !data && (
        <div className="stats grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="stat skeleton">
              Loading…
            </div>
          ))}
        </div>
      )}

      {!loading && !error && data && summary && (
        <>
          <div className="stats grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {cards.map((c, i) => (
              <StatCard
                key={i}
                icon={c.icon}
                title={c.title}
                value={c.value}
                accent={c.accent}
                detail={c.detail}
              />
            ))}
          </div>
          {summary.totalEdits === 0 && (
            <div className="empty">No data for this range</div>
          )}
          <div className="text-sm text-slate-400 mt-2">
            Bot {pct(summary.botEdits, summary.totalEdits)} · Human{" "}
            {pct(summary.humanEdits, summary.totalEdits)}
          </div>
        </>
      )}
      {!loading && !error && data && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 min-w-0">
          <EditingActivityChart data={data} />
          <BotHumanChart data={data} />
          <TopLanguagesChart
            data={{ languages: (data.languages ?? []).slice(0, 10) }}
          />{" "}
          <UniqueEditorsChart data={data} />
        </div>
      )}
    </>
  );
}