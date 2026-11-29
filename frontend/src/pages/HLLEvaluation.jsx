import { useEffect, useId, useRef, useState } from 'react';
import {
  ChartNoAxesColumnIncreasing, ChevronDown, Cpu, Database, Info, Layers,
  LoaderCircle, Play, Table2, Target, Timer, TrendingUp,
} from 'lucide-react';
import StatCard from '../components/StatCard';
import {
  chartSizes, datasetSizes, hllExperimentData, reduction, relativeError,
  resultsSizes, simulateExperiments,
} from '../data/hllExperimentData';
import './HLLEvaluation.css';

const count = new Intl.NumberFormat('en-US');
const percent = (value, digits = 2) => `${value.toFixed(digits)}%`;

function KpiCard({ icon, title, value, caption, accent }) {
  return <StatCard icon={icon} title={title} value={value} detail={caption} accent={accent} />;
}

function ComparisonBar({ icon: Icon, title, exact, approximate, unit, note }) {
  const maximum = Math.max(exact, approximate);
  return (
    <section className="hll-panel">
      <h2><Icon aria-hidden="true" />{title}</h2>
      <dl className="hll-bars">
        {[['Exact', exact], ['HLL++', approximate]].map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className="hll-track" aria-hidden="true">
              <span style={{ width: percent(value / maximum * 100) }} />
            </dd>
            <dd>{value.toFixed(2)} {unit}</dd>
          </div>
        ))}
      </dl>
      <p className="hll-note">
        <Info size={16} aria-hidden="true" />
        <span><strong>~{percent(reduction(exact, approximate), 1)}</strong> {note}</span>
      </p>
    </section>
  );
}

function AccuracyChart({ experiments, selected }) {
  const fill = useId();
  const top = 38;
  const bottom = 160;
  const points = chartSizes.map((size, index) => {
    const experiment = experiments.find(({ events }) => events === size);
    // The supplied chart rounds the 10K baseline differently from the results table.
    const error = experiment.baselineChartError ?? relativeError(experiment);
    return { size, error, x: 118 + index * 154, y: bottom - error / 3 * (bottom - top) };
  });
  const line = points.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`;
    const previous = points[index - 1];
    const control = (previous.x + point.x) / 2;
    return `${path} C ${control} ${previous.y}, ${control} ${point.y}, ${point.x} ${point.y}`;
  }, '');
  const chartDescription = points.map(({ size, error }) => `${count.format(size)} events: ${percent(error)}`).join(', ');

  return (
    <figure className="hll-panel hll-chart">
      <figcaption><TrendingUp aria-hidden="true" />Accuracy Across Dataset Sizes</figcaption>
      <div className="hll-chart-scroll" tabIndex={0} role="region" aria-label="Accuracy chart">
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
                <text x="60" y={y} textAnchor="end" dominantBaseline="middle">{percent(index / 2, 1)}</text>
              </g>
            );
          })}
          <path className="hll-axis" d={`M 69 ${top} V ${bottom} H 966`} />
          <path d={`${line} L ${points.at(-1).x} ${bottom} H ${points[0].x} Z`} fill={`url(#${fill})`} />
          <path d={line} fill="none" stroke="#a78bfa" strokeWidth="3" />
          {points.map(({ size, error, x, y }) => (
            <g key={size} className={size === selected ? 'hll-point hll-point-active' : 'hll-point'}>
              <circle cx={x} cy={y} r="4.5" />
              <rect x={x - 29} y={y - 33} width="58" height="22" rx="5" />
              <text className="hll-point-value" x={x} y={y - 18} textAnchor="middle">{percent(error)}</text>
              <text x={x} y={bottom + 19} textAnchor="middle">{size / 1000}K</text>
            </g>
          ))}
          <text x="517" y="199" textAnchor="middle">Dataset Size (Events)</text>
          <text transform="translate(18 99) rotate(-90)" textAnchor="middle">Relative Error (%)</text>
        </svg>
      </div>
    </figure>
  );
}

const columns = [
  [Database, 'Events'], [Layers, 'Exact Count'], [ChartNoAxesColumnIncreasing, 'Approx. Count'],
  [Target, 'Relative Error'], [Timer, 'Runtime (Exact)'], [Timer, 'Runtime (HLL++)'],
];

function ResultsTable({ experiments, selected }) {
  const heading = useId();
  // Include the selected size even when it is outside the default comparison rows.
  const rows = experiments.filter(({ events }) => resultsSizes.includes(events) || events === selected);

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
            {rows.map((row) => (
              <tr key={row.events} aria-current={row.events === selected ? 'true' : undefined}>
                <th scope="row">{count.format(row.events)}</th>
                <td>{count.format(row.exact)}</td>
                <td>{count.format(row.approximate)}</td>
                <td className="hll-error-value">{percent(relativeError(row))}</td>
                <td>{row.exactTime.toFixed(2)} s</td>
                <td>{row.hllTime.toFixed(2)} s</td>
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
  const [experiments, setExperiments] = useState(hllExperimentData);
  const [running, setRunning] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const experiment = experiments.find(({ events }) => events === selected);

  function runExperiment() {
    setRunning(true);
    timer.current = window.setTimeout(() => {
      setExperiments(simulateExperiments());
      setRunning(false);
    }, 500);
  }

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
          <select id="hll-dataset" value={selected} disabled={running} onChange={(event) => setSelected(Number(event.target.value))}>
            {datasetSizes.map((size) => <option key={size} value={size}>{count.format(size)} events</option>)}
          </select>
          <ChevronDown size={16} aria-hidden="true" />
        </div>
        <button className="primary hll-run" type="button" disabled={running} onClick={runExperiment}>
          {running ? <LoaderCircle className="hll-spinner" size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
          {running ? 'Simulating…' : 'Simulate Experiment'}
        </button>
        <div className="hll-rsd" aria-label="Relative standard deviation equals 0.05" role="group">
          <Info size={17} aria-hidden="true" />
          <span>RSD = 0.05</span>
        </div>
        <div className="sr-only" role="status">
          {running ? 'Simulating experiment' : experiments !== hllExperimentData ? 'Simulation results updated' : ''}
        </div>
      </div>

      <div className="hll-results" aria-busy={running}>
        <div className="hll-kpis">
          <KpiCard icon={Database} title="Exact Count" value={count.format(experiment.exact)} caption="countDistinct" accent="blue" />
          <KpiCard icon={ChartNoAxesColumnIncreasing} title="Approximate Count" value={count.format(experiment.approximate)} caption="approx_count_distinct" accent="purple" />
          <KpiCard icon={Target} title="Relative Error" value={percent(relativeError(experiment))} caption="|approx – exact| / exact" accent="green" />
          <KpiCard icon={Layers} title="Memory Reduction" value={percent(reduction(experiment.exactMemory, experiment.hllMemory), 1)} caption="vs. exact counting" accent="green" />
        </div>
        <div className="hll-comparisons">
          <ComparisonBar icon={Cpu} title="Memory Comparison" exact={experiment.exactMemory} approximate={experiment.hllMemory} unit="MB" note="less memory using HLL++" />
          <ComparisonBar icon={Timer} title="Execution Time Comparison" exact={experiment.exactTime} approximate={experiment.hllTime} unit="s" note="faster with HLL++" />
        </div>
        <AccuracyChart experiments={experiments} selected={selected} />
        <ResultsTable experiments={experiments} selected={selected} />
      </div>
    </section>
  );
}
