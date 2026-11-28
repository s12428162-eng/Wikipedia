import {
  TableProperties,
  ExternalLink,
  User,
  Bot,
  ArrowDownUp,
} from "lucide-react";
import { formatTime, articleUrl } from "../utils/formatTime";
export default function EditEventsTable({ events, feed, sort, setSort, now }) {
  return (
    <section className="events-card">
      <div className="table-title">
        <TableProperties />
        <h2>Recent Edit Events</h2>
        <span className="count">{events.length}</span>
        <span className="feed">
          <i className={"dot " + (feed === "Live Feed" ? "online" : "demo")} />
          {feed}
        </span>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>ARTICLE</th>
              <th>EDITOR</th>
              <th>WIKI</th>
              <th>TYPE</th>
              <th aria-sort={sort === "desc" ? "descending" : "ascending"}>
                <button
                  onClick={() => setSort(sort === "desc" ? "asc" : "desc")}
                >
                  TIME <ArrowDownUp size={14} />
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id}>
                <td>
                  {articleUrl(e) ? (
                    <a
                      href={articleUrl(e)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {e.title}
                      <ExternalLink size={14} />
                    </a>
                  ) : (
                    e.title
                  )}
                </td>
                <td>
                  <span className="editor">
                    <User size={17} />
                    {e.user || "Unknown editor"}
                  </span>
                </td>
                <td>{e.wiki}</td>
                <td>
                  <span className={"type " + (e.bot ? "bot" : "human")}>
                    {e.bot ? <Bot size={16} /> : <User size={16} />}{" "}
                    {e.bot ? "Bot" : "Human"}
                  </span>
                </td>
                <td>{formatTime(e.timestamp, now)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!events.length && <div className="empty">No matching events</div>}
      </div>
    </section>
  );
}
