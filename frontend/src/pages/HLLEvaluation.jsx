import { useId, useState } from 'react';
import {
  ChartNoAxesColumnIncreasing, ChevronDown, Cpu, Database, Info, Layers,
  LoaderCircle, Play, Table2, Target, Timer, TrendingUp,
} from 'lucide-react';
import StatCard from '../components/StatCard';
import useHllEvaluation from '../hooks/useHllEvaluation';
import './HLLEvaluation.css';

const count = new Intl.NumberFormat('en-US');
const decimal = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const datasetSizes = [10000, 25000, 50000, 100000];
const resultsSizes = [10000, 50000, 100000];

function percent(value) {
  return `${value.toFixed(2)}%`;
}

function Skeleton() {
  return <span className="hll-skeleton" aria-hidden="true" />;
}

function KpiCard({ icon, title, value, caption, accent }) {
  return <StatCard icon={icon} title={title} value={value} detail={caption} accent={accent} />;
}

function ComparisonBar({ icon: Icon, title, exact, approximate, unit, barPercent, summary, loading }) {
  const [highlight, ...note] = (summary ?? '').split(' ');
  return (
    <section className="hll-panel">
      <h2><Icon aria-hidden="true" />{title}</h2>
      <dl className="hll-bars">
        {[['Exact', exact, barPercent?.exact], ['HLL++', approximate, barPercent?.hll]].map(([label, value, width]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className="hll-track" aria-hidden="true">
              {width != null && <span style={{ width: `${width}%` }} />}
            </dd>
            <dd>{loading ? <Skeleton /> : value == null ? '—' : `${value.toFixed(2)} ${unit}`}</dd>
          </div>
        ))}
      </dl>
      <p className="hll-note">
        <Info size={16} aria-hidden="true" />
        {loading ? <Skeleton /> : <span><strong>{highlight}</strong> {note.join(' ')}</span>}
      </p>
    </section>
  );
}

function AccuracyChart({ accuracy, loading }) {
  const fill = useId();
  const top = 38;
  const bottom = 160;
  const { data: series = [], meta } = accuracy ?? {};
  const { yAxisMax, unit } = meta ?? {};
  const points = series.map((point, index) => ({
    ...point,
    x: series.length === 1 ? 517 : 118 + index * 770 / (series.length - 1),
    y: bottom - point.relativeError / yAxisMax * (bottom - top),
  }));
  const line = points.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`;
    const previous = points[index - 1];
    const control = (previous.x + point.x) / 2;
    return `${path} C ${control} ${previous.y}, ${control} ${point.y}, ${point.x} ${point.y}`;
  }, '');
  const chartDescription = points.map(({ label, relativeError }) => `${label} events: ${relativeError.toFixed(2)}${unit}`).join(', ');

  return (
    <figure className="hll-panel hll-chart">
      <figcaption><TrendingUp aria-hidden="true" />Accuracy Across Dataset Sizes</figcaption>
      {points.length === 0 ? (
        <div className="hll-chart-placeholder">{loading ? <Skeleton /> : 'No accuracy data available.'}</div>
      ) : <div className="hll-chart-scroll" tabIndex={0} role="region" aria-label="Accuracy chart">
        <svg viewBox="0 0 1000 205" role="img" aria-label={`Relative error by dataset size. ${chartDescription}`}>
          <defs>
            <linearGradient id={fill} x2="0%" y2="100%">
              <stop offset="0%" stopColor="#8b5cf6" stopOpacity=".33" />
              <stop offset="100%" stopColor="#8b5cf6" stopOpacity=".03" />
            </linearGradient>
          </defs>
          {Array.from({ length: 7 }, (_, index) => {
            const y = bottom - index * (bottom - top) / 6;
            return (
              <g key={index}>
                <line className="hll-gridline" x1="69" x2="966" y1={y} y2={y} />
                <text x="60" y={y} textAnchor="end" dominantBaseline="middle">{(index * yAxisMax / 6).toFixed(1)}{unit}</text>
              </g>
            );
          })}
          <path className="hll-axis" d={`M 69 ${top} V ${bottom} H 966`} />
          <path d={`${line} L ${points.at(-1).x} ${bottom} H ${points[0].x} Z`} fill={`url(#${fill})`} />
          <path d={line} fill="none" stroke="#a78bfa" strokeWidth="3" />
          {points.map(({ datasetSize, label, relativeError, highlighted, x, y }) => (
            <g key={datasetSize} className={highlighted ? 'hll-point hll-point-active' : 'hll-point'}>
              <circle cx={x} cy={y} r="4.5" />
              <rect x={x - 29} y={y - 33} width="58" height="22" rx="5" />
              <text className="hll-point-value" x={x} y={y - 18} textAnchor="middle">{relativeError.toFixed(2)}{unit}</text>
              <text x={x} y={bottom + 19} textAnchor="middle">{label}</text>
            </g>
          ))}
          <text x="517" y="199" textAnchor="middle">Dataset Size (Events)</text>
          <text transform="translate(18 99) rotate(-90)" textAnchor="middle">Relative Error ({unit})</text>
        </svg>
      </div>}
    </figure>
  );
}

const columns = [
  [Database, 'Events'], [Layers, 'Exact Count'], [ChartNoAxesColumnIncreasing, 'Approx. Count'],
  [Target, 'Relative Error'], [Timer, 'Runtime (Exact)'], [Timer, 'Runtime (HLL++)'],
];

function ResultsTable({ results = [], loading }) {
  const heading = useId();
  const rows = results.filter(({ events, selected }) => resultsSizes.includes(events) || selected);

  return (
    <section className="hll-panel">
      <h2 id={heading}><Table2 aria-hidden="true" />Experiment Results</h2>
      <div className="table-scroll" tabIndex={0} role="region" aria-labelledby={heading}>
        <table aria-labelledby={heading}>
          <thead>
            <tr>{columns.map(([Icon, label]) => (
              <th key={label} scope="col"><span><Icon size={16} aria-hidden="true" />{label}</span></th>
            ))}</tr>
          </thead>
          <tbody>
            {loading && resultsSizes.map((size) => (
              <tr key={size} aria-hidden="true">
                {columns.map(([, label]) => <td key={label}><Skeleton /></td>)}
              </tr>
            ))}
            {!loading && rows.length === 0 && <tr><td colSpan={columns.length}>No experiment results available.</td></tr>}
            {rows.map((row) => (
              <tr key={row.events} aria-current={row.selected ? 'true' : undefined}>
                <th scope="row">{count.format(row.events)}</th>
                <td>{count.format(row.exactCount)}</td>
                <td>{count.format(row.approxCount)}</td>
                <td className="hll-error-value">{percent(row.relativeError)}</td>
                <td>{row.exactRuntime.toFixed(2)} s</td>
                <td>{row.hllRuntime.toFixed(2)} s</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function HLLEvaluation() {
  const [selected, setSelected] = useState(100000);
  const { data, loading, error, running, simulationError, simulationUpdated, simulate, refetch } = useHllEvaluation(selected);
  const { summary, memory, executionTime, accuracy, results } = data ?? {};
  const { kpis, rsd, result } = summary ?? {};
  const initialLoading = loading && !data;
  const unavailable = initialLoading ? <Skeleton /> : '—';
  const previousSize = result && result.datasetSize !== selected ? count.format(result.datasetSize) : null;

  return (
    <section className="hll-evaluation" aria-labelledby="hll-page-title">
      <header className="page-heading">
        <ChartNoAxesColumnIncreasing size={34} aria-hidden="true" />
        <div>
          <h1 id="hll-page-title">HyperLogLog++ Evaluation</h1>
          <p>Compare approximate and exact distinct-editor counting using HyperLogLog++ (HLL++).</p>
        </div>
      </header>

      <div className="hll-controls">
        <label htmlFor="hll-dataset">Dataset Size:</label>
        <div className="hll-select">
          <Database size={17} aria-hidden="true" />
          <select id="hll-dataset" value={selected} onChange={(event) => setSelected(Number(event.target.value))}>
            {datasetSizes.map((size) => <option key={size} value={size}>{count.format(size)} events</option>)}
          </select>
          <ChevronDown size={16} aria-hidden="true" />
        </div>
        <button className="primary hll-run" type="button" disabled={running} onClick={simulate}>
          {running ? <LoaderCircle className="hll-spinner" size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
          {running ? 'Simulating…' : 'Simulate Experiment'}
        </button>
        <div className="hll-rsd" aria-label="Relative standard deviation" role="group">
          <Info size={17} aria-hidden="true" />
          <span>RSD = {rsd ?? unavailable}</span>
        </div>
        <div className="sr-only" role="status">
          {running ? 'Simulating experiment' : simulationUpdated ? 'Simulation results updated' : ''}
        </div>
        {simulationError && <p className="hll-alert" role="alert">{simulationError.message}</p>}
      </div>

      <div className="hll-load-state">
        {loading && <span role="status" className={data ? undefined : 'sr-only'}>
          {data ? 'Refreshing evaluation…' : 'Loading evaluation…'}
        </span>}
        {error && <div className="hll-alert">
          <span role="alert">{error.message}</span>
          <button className="primary" type="button" onClick={refetch}>Retry</button>
        </div>}
        {previousSize && <span>Showing results for {previousSize} events.</span>}
      </div>
      <div className="hll-results" aria-busy={loading || running}>
        <div className="hll-kpis">
          <KpiCard icon={Database} title="Exact Count" value={kpis ? count.format(kpis.exactCount) : unavailable} caption="countDistinct" accent="blue" />
          <KpiCard icon={ChartNoAxesColumnIncreasing} title="Approximate Count" value={kpis ? count.format(kpis.approxCount) : unavailable} caption="approx_count_distinct" accent="purple" />
          <KpiCard icon={Target} title="Relative Error" value={kpis ? percent(kpis.relativeError) : unavailable} caption="|approx – exact| / exact" accent="green" />
          <KpiCard icon={Layers} title="Memory Reduction" value={kpis ? `${decimal.format(kpis.memoryReduction)}%` : unavailable} caption="vs. exact counting" accent="green" />
        </div>
        <div className="hll-comparisons">
          <ComparisonBar icon={Cpu} title="Memory Comparison" exact={memory?.exactMB} approximate={memory?.hllMB} unit="MB" barPercent={memory?.barPercent} summary={memory?.summary} loading={initialLoading} />
          <ComparisonBar icon={Timer} title="Execution Time Comparison" exact={executionTime?.exactSeconds} approximate={executionTime?.hllSeconds} unit="s" barPercent={executionTime?.barPercent} summary={executionTime?.summary} loading={initialLoading} />
        </div>
        <AccuracyChart accuracy={accuracy} loading={initialLoading} />
        <ResultsTable results={results} loading={initialLoading} />
      </div>
    </section>
  );
}
