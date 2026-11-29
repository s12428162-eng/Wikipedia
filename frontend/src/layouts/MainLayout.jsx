import { useState, useEffect, useMemo } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import useLiveEvents from "../hooks/useLiveEvents";
export default function MainLayout() {
  const [open, setOpen] = useState(false),
    [collapsed, setCollapsed] = useState(false),
    [search, setSearch] = useState(""),
    [debounced, setDebounced] = useState(""),
    [wiki, setWiki] = useState(""),
    [type, setType] = useState(""),
    [sort, setSort] = useState("desc");
  useEffect(() => {
    const t = setTimeout(() => setDebounced(search), 300);
    return () => clearTimeout(t);
  }, [search]);
  const filters = useMemo(
    () => ({
      search: debounced,
      wiki: wiki || undefined,
      bot: type ? type === "Bot" : undefined,
      sort,
    }),
    [debounced, wiki, type, sort],
  );
  const live = useLiveEvents(filters);
  const path = useLocation().pathname;
  const page = {
    "/": "Overview Dashboard",
    "/live": "Live Monitoring",
    "/articles": "Articles Analytics",
    "/evaluation": "HLL++ Evaluation",
  }[path];
  useEffect(() => {
    const handler = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
  return (
    <div
      className={
        "shell " + (collapsed ? "collapsed " : "") + (open ? "drawer-open" : "")
      }
    >
      {open && (
        <button
          className="backdrop"
          aria-label="Close sidebar"
          onClick={() => setOpen(false)}
        />
      )}
      <Sidebar close={() => setOpen(false)} {...live} />
      <div className="workspace">
        <Navbar
          page={page}
          toggle={() =>
            window.innerWidth < 1024
              ? setOpen((v) => !v)
              : setCollapsed((v) => !v)
          }
          feed={
            live.paused
              ? "Paused"
              : live.mockMode
                ? "Demo Stream"
                : live.error
                  ? "Offline"
                  : live.updated
                    ? "Live Stream"
                    : "Connecting"
          }
        />
        <main>
          <Outlet
            context={{
              live,
              search,
              setSearch,
              wiki,
              setWiki,
              type,
              setType,
              sort,
              setSort,
            }}
          />
        </main>
      </div>
    </div>
  );
}
