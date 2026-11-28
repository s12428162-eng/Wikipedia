import { Search, Globe, Users, Pause, Play, RefreshCw, X } from "lucide-react";
export default function FilterBar({
  search,
  setSearch,
  wiki,
  setWiki,
  type,
  setType,
  paused,
  setPaused,
  refresh,
  loading,
}) {
  return (
    <div className="toolbar">
      <div className="field search">
        <Search size={22} />
        <input
          aria-label="Search article or editor"
          placeholder="Search article or editor..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <button aria-label="Clear search" onClick={() => setSearch("")}>
            <X size={18} />
          </button>
        )}
      </div>
      <div className="field">
        <Globe size={22} />
        <select
          aria-label="Language"
          value={wiki}
          onChange={(e) => setWiki(e.target.value)}
        >
          {[
            ["", "All Languages"],
            ["enwiki", "English"],
            ["arwiki", "Arabic"],
            ["dewiki", "German"],
            ["frwiki", "French"],
            ["eswiki", "Spanish"],
            ["jawiki", "Japanese"],
          ].map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <Users size={22} />
        <select
          aria-label="Editor type"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          <option value="">All Editors</option>
          <option>Human</option>
          <option>Bot</option>
        </select>
      </div>
      <div className="actions">
        <button className="outline" onClick={() => setPaused(!paused)}>
          {paused ? <Play /> : <Pause />}
          {paused ? "Resume" : "Pause"}
        </button>
        <button className="primary" onClick={refresh} disabled={loading}>
          <RefreshCw className={loading ? "animate-spin" : ""} />
          {loading ? "Loading" : "Refresh"}
        </button>
      </div>
    </div>
  );
}
