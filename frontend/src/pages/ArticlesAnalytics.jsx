import { useState } from 'react';
import {
  ArrowDown, ArrowDownUp, ArrowUp, CalendarDays, ChevronDown, Clock3, Files,
  FileText, Filter, Globe, Info, Layers, Pencil, Search, Trophy,
} from 'lucide-react';
import { articles, defaultWindow, languages, windows } from '../data/mockArticleAnalytics';
import './ArticlesAnalytics.css';

const initialFilters = { search: '', wiki: '', window: defaultWindow };
const number = new Intl.NumberFormat('en-US');
const percent = new Intl.NumberFormat('en-US', {
  style: 'percent',
  signDisplay: 'exceptZero',
  maximumFractionDigits: 1,
});

function ArticleFilters({ filters, onChange, onApply }) {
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
          {Object.entries(languages).map(([wiki, label]) => <option key={wiki} value={wiki}>{label}</option>)}
        </select>
        <ChevronDown className="aa-chevron" size={16} aria-hidden="true" />
      </label>
      <label className="aa-field">
        <CalendarDays size={19} aria-hidden="true" />
        <select name="window" aria-label="Time window" value={filters.window} onChange={onChange}>
          {windows.map(({ start, end }, index) => (
            <option key={end} value={index}>Window {start} – {end} (5 min)</option>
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
  const step = Math.max(50, Math.ceil((rows[0]?.total ?? 0) / 250) * 50);
  const max = step * 5;

  return (
    <section className="aa-panel aa-chart" aria-labelledby="aa-top-title">
      <h2 id="aa-top-title">Top Edited Articles</h2>
      {rows.length ? (
        <div className="aa-bars">
          <div className="aa-bar-grid">
            {rows.map((row) => (
              <button type="button" className="aa-bar-row" key={row.title}
                title={`${row.title} · ${number.format(row.total)} edits`}
                aria-label={`${row.title}, ${number.format(row.total)} edits`}
                aria-pressed={selected?.title === row.title} onClick={() => onSelect(row.title)}>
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

function ActivityTrend({ article }) {
  const left = 68;
  const right = 580;
  const top = 14;
  const bottom = 178;
  const step = Math.max(20, Math.ceil(Math.max(0, ...(article?.edits ?? [])) * 1.1 / 100) * 20);
  const yAt = (value) => bottom - value / (step * 5) * (bottom - top);
  const points = article?.edits.map((edits, index) => ({
    x: left + index * (right - left) / (windows.length - 1),
    y: yAt(edits),
    time: windows[index].end,
    edits,
  })) ?? [];
  const line = points.map(({ x, y }) => `${x},${y}`).join(' ');

  return (
    <section className="aa-panel aa-chart" aria-labelledby="aa-trend-title">
      <h2 id="aa-trend-title">Article Activity Trend</h2>
      {article ? (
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
            {points.map(({ time, x }) => (
              <g key={time}>
                <line className="aa-grid-line" x1={x} x2={x} y1={top} y2={bottom} />
                <text x={x} y="200" textAnchor="middle">{time}</text>
              </g>
            ))}
            <path className="aa-axis-line" d={`M${left} ${top}V${bottom}H598`} />
            <text transform="translate(15 96) rotate(-90)" textAnchor="middle">Edits</text>
            <polygon points={`${left},${bottom} ${line} ${right},${bottom}`} fill="url(#aa-trend-area)" />
            <polyline className="aa-trend-line" points={line} />
            {points.map(({ time, x, y, edits }) => (
              <circle className="aa-trend-point" key={time} cx={x} cy={y} r="3.6">
                <title>{time} · {number.format(edits)} edits</title>
              </circle>
            ))}
          </svg>
          <figcaption><span className="aa-legend" aria-hidden="true" /> Edits for “{article.title}”</figcaption>
        </figure>
      ) : <p className="aa-empty">Activity will appear when a filter matches an article.</p>}
    </section>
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
              <tr key={row.title}>
                <td><span className={`aa-rank aa-rank-${row.rank}`}>{row.rank}</span></td>
                <td>
                  <button type="button" className="aa-article-title" aria-pressed={selected?.title === row.title}
                    onClick={() => onSelect(row.title)}>{row.title}</button>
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
  const [draft, setDraft] = useState(initialFilters);
  const [filters, setFilters] = useState(initialFilters);
  const [selected, setSelected] = useState(null);
  const [sort, setSort] = useState({ column: 'total', ascending: false });
  const query = filters.search.trim().toLowerCase();
  const rows = articles
    .filter(({ title, wiki }) => (!filters.wiki || filters.wiki === wiki) && title.toLowerCase().includes(query))
    .map((article) => ({ ...article, total: article.edits[filters.window] }))
    .sort((a, b) => b.total - a.total || a.title.localeCompare(b.title))
    .map((article, index) => ({ ...article, rank: index + 1 }));

  const trend = rows.find(({ title }) => title === selected) ?? rows[0];
  const rankedRows = [...rows].sort((a, b) => (
    (a[sort.column] - b[sort.column]) * (sort.ascending ? 1 : -1) || a.rank - b.rank
  ));
  const hasArticleFilters = Boolean(query || filters.wiki);
  const totalFor = (index) => hasArticleFilters
    ? rows.reduce((total, row) => total + row.edits[index], 0)
    : windows[index].total;
  const total = totalFor(filters.window);
  const previous = filters.window > 0 ? totalFor(filters.window - 1) : 0;
  const change = previous ? (total - previous) / previous : undefined;

  function updateDraft(event) {
    const { name, value } = event.target;
    setDraft((current) => ({ ...current, [name]: name === 'window' ? Number(value) : value }));
  }

  function applyFilters(event) {
    event.preventDefault();
    setFilters(draft);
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
      <ArticleFilters filters={draft} onChange={updateDraft} onApply={applyFilters} />
      <div className="aa-metrics" aria-live="polite">
        <Metric icon={FileText} label="Articles in Results" value={number.format(rows.length)}
          detail="Matching filters" direction={rows.length} />
        <Metric icon={Pencil} accent="purple" label="Total Edits" value={number.format(total)}
          detail={change === undefined ? 'Selected window' : `${percent.format(change)} vs previous window`}
          direction={change} hint={hasArticleFilters ? 'Edits to matching articles' : 'All edits in the selected window'} />
        <Metric icon={Clock3} label="Window Size" value="5 min" detail="Event time" />
        <Metric icon={Layers} accent="green" label="Watermark" value="2 min" detail="Late-data tolerance" />
      </div>
      <div className="aa-charts">
        <TopArticles rows={rows} selected={trend} onSelect={setSelected} />
        <ActivityTrend article={trend} />
      </div>
      <Rankings rows={rankedRows} selected={trend} onSelect={setSelected} sort={sort} onSort={sortBy} />
    </section>
  );
}
