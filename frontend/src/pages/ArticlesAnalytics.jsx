import { useEffect, useState } from 'react';
import {
  ArrowDown, ArrowDownUp, ArrowUp, CalendarDays, ChevronDown, Clock3, Files,
  FileText, Filter, Globe, Info, Pencil, Search, Trophy,
} from 'lucide-react';
import { getArticleTrends, getTopArticles, searchArticles } from '../services/articlesService';

const initialFilters = { search: '', wiki: '', window: '' };
const languageNames = new Intl.DisplayNames(['en'], { type: 'language' });
const windowDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });
const windowTime = new Intl.DateTimeFormat('en-GB', { timeStyle: 'short', timeZone: 'UTC' });
const number = new Intl.NumberFormat('en-US');
const percent = new Intl.NumberFormat('en-US', {
  style: 'percent',
  signDisplay: 'exceptZero',
  maximumFractionDigits: 1,
});

function articleKey({ title, wiki }) {
  return `${wiki}:${title}`;
}

function ArticleFilters({ filters, windows, wikis, onChange, onApply }) {
  return (
    <form className="aa-filters" aria-label="Article filters" onSubmit={onApply}>
      <label className="aa-field">
        <Search size={20} aria-hidden="true" />
        <input type="search" name="search" aria-label="Search articles" placeholder="Search articles..."
          value={filters.search} onChange={onChange} />
      </label>
      <label className="aa-field">
        <Globe size={19} aria-hidden="true" />
        <select name="wiki" aria-label="Wikipedia language" value={filters.wiki} onChange={onChange}>
          <option value="">All Languages</option>
          {wikis.map((wiki) => (
            <option key={wiki} value={wiki}>
              {/^[a-z]{2,3}wiki$/.test(wiki) ? languageNames.of(wiki.slice(0, -4)) : wiki}
            </option>
          ))}
        </select>
        <ChevronDown className="aa-chevron" size={16} aria-hidden="true" />
      </label>
      <label className="aa-field">
        <CalendarDays size={19} aria-hidden="true" />
        <select name="window" aria-label="Time window" value={filters.window} onChange={onChange}>
          <option value="">Latest available</option>
          {windows.map(({ start, end }) => (
            <option key={start} value={start}>
              {windowDate.format(new Date(start))}, {windowTime.format(new Date(start))}–{windowTime.format(new Date(end))} UTC
            </option>
          ))}
        </select>
        <ChevronDown className="aa-chevron" size={16} aria-hidden="true" />
      </label>
      <button type="submit" className="aa-apply"><Filter size={19} aria-hidden="true" /> Apply Filters</button>
    </form>
  );
}

function Metric({ icon: Icon, accent = 'blue', label, value, detail, direction, hint }) {
  const DetailIcon = direction > 0 ? ArrowUp : direction < 0 ? ArrowDown : Info;
  const detailStyle = direction > 0 ? ' aa-up' : direction < 0 ? ' aa-down' : '';

  return (
    <div className="aa-panel aa-metric" title={hint}>
      <span className={`aa-metric-icon aa-${accent}`}><Icon size={25} aria-hidden="true" /></span>
      <div>
        <h2>{label}</h2>
        <strong>{value}</strong>
        <p className={`aa-metric-detail${detailStyle}`}><DetailIcon size={15} aria-hidden="true" /> {detail}</p>
      </div>
    </div>
  );
}

function TopArticles({ rows, selected, onSelect }) {
  const step = Math.max(1, Math.ceil((rows[0]?.total ?? 0) / 5));
  const max = step * 5;

  return (
    <section className="aa-panel aa-chart" aria-labelledby="aa-top-title">
      <h2 id="aa-top-title">Top Edited Articles</h2>
      {rows.length ? (
        <div className="aa-bars">
          <div className="aa-bar-grid">
            {rows.map((row) => (
              <button type="button" className="aa-bar-row" key={articleKey(row)}
                title={`${row.title} · ${number.format(row.total)} edits`}
                aria-label={`${row.title}, ${number.format(row.total)} edits`}
                aria-pressed={selected === articleKey(row)} onClick={() => onSelect(articleKey(row))}>
                <span className="aa-bar-label">{row.chartTitle}</span>
                <span className="aa-bar-track">
                  <span className="aa-bar-fill" style={{ width: `${row.total / max * 100}%` }} />
                  <span>{number.format(row.total)}</span>
                </span>
              </button>
            ))}
          </div>
          <div className="aa-bar-axis" aria-hidden="true">
            <div>
              {Array.from({ length: 6 }, (_, index) => <span key={index}>{index * step}</span>)}
            </div>
            Number of Edits
          </div>
        </div>
      ) : <p className="aa-empty">No articles match these filters.</p>}
    </section>
  );
}

function ActivityTrend({ title, wiki }) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!title) return;

    const controller = new AbortController();
    const { signal } = controller;
    getArticleTrends({ title, wiki }, signal)
      .then((data) => {
        if (!signal.aborted) setResult({ data });
      })
      .catch(() => {
        if (!signal.aborted) setResult({ error: true });
      });

    return () => controller.abort();
  }, [title, wiki, attempt]);

  function retry() {
    setResult(null);
    setAttempt((current) => current + 1);
  }

  return (
    <section className="aa-panel aa-chart" aria-labelledby="aa-trend-title">
      <h2 id="aa-trend-title">Article Activity Trend</h2>
      {!title && <p className="aa-empty">Activity will appear when a filter matches an article.</p>}
      {title && !result && <p className="aa-empty" role="status">Loading article activity…</p>}
      {result?.error && (
        <div className="error" role="alert">
          Could not load article activity. <button type="button" onClick={retry}>Retry</button>
        </div>
      )}
      {result?.data && <TrendChart article={result.data} />}
    </section>
  );
}

function TrendChart({ article }) {
  const left = 68;
  const right = 580;
  const top = 14;
  const bottom = 178;
  const maxEdits = Math.max(0, ...article.points.map(({ edits }) => edits));
  const step = Math.max(1, Math.ceil(maxEdits / 5));
  const yAt = (value) => bottom - value / (step * 5) * (bottom - top);
  const points = article.points.map(({ end, edits }, index) => ({
    x: left + index * (right - left) / Math.max(1, article.points.length - 1),
    y: yAt(edits),
    time: end,
    label: windowTime.format(new Date(end)),
    edits,
  }));
  const line = points.map(({ x, y }) => `${x},${y}`).join(' ');

  return (
    <figure className="aa-trend">
      <svg viewBox="0 0 600 211" role="img" aria-labelledby="aa-trend-description">
        <title id="aa-trend-description">
          {article.title}. {points.map(({ time, edits }) => `${time}: ${edits} edits`).join(', ')}.
        </title>
        <defs>
          <linearGradient id="aa-trend-area" x2="0" y2="1">
            <stop stopColor="#a76af0" stopOpacity=".52" />
            <stop offset="1" stopColor="#8553d4" stopOpacity=".08" />
          </linearGradient>
        </defs>
        {Array.from({ length: 6 }, (_, index) => {
          const value = step * index;
          const y = yAt(value);
          return (
            <g key={value}>
              <line className="aa-grid-line" x1={left} x2="598" y1={y} y2={y} />
              <text x="56" y={y} textAnchor="end" dominantBaseline="central">{value}</text>
            </g>
          );
        })}
        {points.filter((_, index) => index % Math.ceil(points.length / 5) === 0).map(({ time, label, x }) => (
          <g key={time}>
            <line className="aa-grid-line" x1={x} x2={x} y1={top} y2={bottom} />
            <text x={x} y="200" textAnchor="middle">{label}</text>
          </g>
        ))}
        <path className="aa-axis-line" d={`M${left} ${top}V${bottom}H598`} />
        <text transform="translate(15 96) rotate(-90)" textAnchor="middle">Edits</text>
        {points.length > 1 && (
          <polygon points={`${left},${bottom} ${line} ${right},${bottom}`} fill="url(#aa-trend-area)" />
        )}
        <polyline className="aa-trend-line" points={line} />
        {points.map(({ time, x, y, edits }) => (
          <circle className="aa-trend-point" key={time} cx={x} cy={y} r="3.6">
            <title>{time} · {number.format(edits)} edits</title>
          </circle>
        ))}
      </svg>
      <figcaption><span className="aa-legend" aria-hidden="true" /> Edits for “{article.title}”</figcaption>
    </figure>
  );
}

function Rankings({ rows, selected, onSelect, sort, onSort }) {
  function sortHeading(column) {
    const active = sort.column === column;
    const Direction = active ? sort.ascending ? ArrowUp : ArrowDown : ArrowDownUp;
    return (
      <th scope="col" aria-sort={active ? sort.ascending ? 'ascending' : 'descending' : undefined}>
        <button type="button" onClick={() => onSort(column)}>
          {column === 'rank' ? 'Rank' : 'Edits'} <Direction size={13} aria-hidden="true" />
        </button>
      </th>
    );
  }

  return (
    <section className="aa-panel aa-rankings" aria-labelledby="aa-rankings-title">
      <h2 id="aa-rankings-title"><Trophy size={23} aria-hidden="true" /> Article Rankings</h2>
      <div className="aa-table-scroll" tabIndex={0} role="region" aria-label="Scrollable article rankings">
        <table>
          <thead>
            <tr>
              {sortHeading('rank')}
              <th scope="col">Article</th>
              <th scope="col">Wiki</th>
              {sortHeading('total')}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={articleKey(row)}>
                <td><span className={`aa-rank aa-rank-${row.rank}`}>{row.rank}</span></td>
                <td>
                  <button type="button" className="aa-article-title" aria-pressed={selected === articleKey(row)}
                    onClick={() => onSelect(articleKey(row))}>{row.title}</button>
                </td>
                <td><span className="aa-wiki"><Globe size={17} aria-hidden="true" /> {row.wiki}</span></td>
                <td><strong>{number.format(row.total)}</strong></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={4} className="aa-empty-cell">No articles match these filters.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function ArticlesAnalytics() {
  const [metadata, setMetadata] = useState({ windows: [], wikis: [] });
  const [draft, setDraft] = useState(initialFilters);
  const [filters, setFilters] = useState(initialFilters);
  const [result, setResult] = useState(null);
  const [selected, setSelected] = useState(null);
  const [sort, setSort] = useState({ column: 'total', ascending: false });
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const { search, wiki, window } = filters;
    const request = search
      ? searchArticles({ search, wiki, window }, signal)
      : getTopArticles({ wiki, window }, signal);

    request
      .then((data) => {
        if (!signal.aborted) {
          setMetadata({ windows: data.windows, wikis: data.wikis });
          setResult({ filters, data });
        }
      })
      .catch(() => {
        if (!signal.aborted) setResult({ filters, error: true });
      });

    return () => controller.abort();
  }, [filters]);

  const currentResult = result?.filters === filters ? result : null;
  const data = currentResult?.data;
  const rows = data?.articles ?? [];
  const trend = rows.find((row) => articleKey(row) === selected) ?? rows[0];
  const trendKey = trend ? articleKey(trend) : null;
  const rankedRows = [...rows].sort((a, b) => (
    (a[sort.column] - b[sort.column]) * (sort.ascending ? 1 : -1) || a.rank - b.rank
  ));
  const hasArticleFilters = Boolean(filters.search || filters.wiki);
  const previous = data?.previousTotalEdits;
  const change = previous ? (data.totalEdits - previous) / previous : undefined;

  function updateDraft(event) {
    const { name, value } = event.target;
    setDraft((current) => ({ ...current, [name]: value }));
  }

  function applyFilters(event) {
    event.preventDefault();
    setFilters({ ...draft, search: draft.search.trim() });
  }

  function sortBy(column) {
    setSort((current) => ({
      column,
      ascending: current.column === column ? !current.ascending : column === 'rank',
    }));
  }

  return (
    <section className="articles-analytics" aria-labelledby="articles-analytics-title">
      <header className="aa-heading">
        <Files size={39} aria-hidden="true" />
        <div>
          <h1 id="articles-analytics-title">Articles Analytics</h1>
          <p>Discover the most edited articles in finalized time windows.</p>
        </div>
      </header>
      <ArticleFilters filters={draft} windows={metadata.windows} wikis={metadata.wikis}
        onChange={updateDraft} onApply={applyFilters} />
      {!currentResult && <p className="aa-panel aa-empty" role="status">Loading articles…</p>}
      {currentResult?.error && (
        <div className="error" role="alert">
          Could not load articles. <button type="button" onClick={() => setFilters({ ...filters })}>Retry</button>
        </div>
      )}
      {data && !data.window && <p className="aa-panel aa-empty">No article windows are available yet.</p>}
      {data?.window && (
        <>
          <div className="aa-metrics" aria-live="polite">
            <Metric icon={FileText} label="Articles in Results" value={number.format(data.total)}
              detail="Matching filters" direction={data.total} />
            <Metric icon={Pencil} accent="purple" label="Total Edits" value={number.format(data.totalEdits)}
              detail={change === undefined ? 'Selected window' : `${percent.format(change)} vs previous window`}
              direction={change} hint={hasArticleFilters ? 'Edits to matching articles' : 'All edits in the selected window'} />
            <Metric icon={Clock3} label="Window Size" value="5 min" detail="Event time" />
          </div>
          <div className="aa-charts">
            <TopArticles rows={rows} selected={trendKey} onSelect={setSelected} />
            <ActivityTrend key={trendKey} title={trend?.title} wiki={trend?.wiki} />
          </div>
          <Rankings rows={rankedRows} selected={trendKey} onSelect={setSelected} sort={sort} onSort={sortBy} />
        </>
      )}
    </section>
  );
}
