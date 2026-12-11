import { useId, useState } from "react";

import {
    ChartNoAxesColumnIncreasing,
    ChevronDown,
    Cpu,
    Database,
    Info,
    Layers,
    LoaderCircle,
    RefreshCw,
    Table2,
    Target,
    Timer,
    TrendingUp
} from "lucide-react";

import StatCard from "../components/StatCard";
import useHllEvaluation from "../hooks/useHllEvaluation";
import "./HLLEvaluation.css";

const count = new Intl.NumberFormat("en-US");

// ==============================
// Formatting Helpers
// ==============================

function percent(value) {
    return value == null || !Number.isFinite(value)
        ? "—"
        : `${value.toFixed(2)}%`;
}

function formatCount(value) {
    return value == null || !Number.isFinite(value)
        ? "—"
        : count.format(value);
}

function formatValue(value, digits, unit) {
    if (value == null || !Number.isFinite(value)) {
        return "—";
    }

    const formatted = digits === 0
        ? count.format(value)
        : value.toFixed(digits);

    return `${formatted} ${unit}`;
}

// ==============================
// Loading Skeleton
// ==============================

function Skeleton() {
    return (
        <span
            className="hll-skeleton"
            aria-hidden="true"
        />
    );
}

// ==============================
// KPI Card
// ==============================

function KpiCard({
    icon,
    title,
    value,
    caption,
    accent
}) {
    return (
        <StatCard
            icon={icon}
            title={title}
            value={value}
            detail={caption}
            accent={accent}
        />
    );
}

// ==============================
// Comparison Bars
// ==============================

function ComparisonBar({
    icon: Icon,
    title,
    exact,
    approximate,
    unit,
    barPercent,
    summary,
    note,
    loading,
    digits = 4
}) {
    return (
        <section className="hll-panel">

            <h2>
                <Icon aria-hidden="true" />
                {title}
            </h2>

            <dl className="hll-bars">

                {[
                    ["Exact", exact, barPercent?.exact],
                    ["HLL++", approximate, barPercent?.hll]
                ].map(([label, value, width]) => (

                    <div key={label}>

                        <dt>{label}</dt>

                        <dd
                            className="hll-track"
                            aria-hidden="true"
                        >
                            {!loading &&
                                Number.isFinite(width) && (

                                <span
                                    style={{
                                        width: `${Math.min(
                                            100,
                                            Math.max(0, width)
                                        )}%`
                                    }}
                                />

                            )}
                        </dd>

                        <dd style={{ whiteSpace: "nowrap" }}>

                            {loading
                                ? <Skeleton />
                                : formatValue(
                                    value,
                                    digits,
                                    unit
                                )}

                        </dd>

                    </div>

                ))}

            </dl>

            <p className="hll-note">

                <Info
                    size={16}
                    aria-hidden="true"
                />

                {loading
                    ? <Skeleton />
                    : <span>
                        {summary || "No experiment available."}
                    </span>}

            </p>

            {!loading && note && (

                <p
                    className="hll-note"
                    style={{
                        fontSize: "12px",
                        lineHeight: 1.6
                    }}
                >
                    {note}
                </p>

            )}

        </section>
    );
}

// ==============================
// Accuracy Chart
// ==============================

function AccuracyChart({ accuracy, loading }) {

    const fill = useId();

    const top = 38;
    const bottom = 160;

    const series = loading
        ? []
        : (accuracy?.data ?? []).filter(
            (point) => Number.isFinite(point.relativeError)
        );

    const yAxisMax = Math.max(
        1,
        accuracy?.meta?.yAxisMax ?? 5
    );

    const unit = accuracy?.meta?.unit ?? "%";

    const points = series.map((point, index) => ({

        ...point,

        x: series.length === 1
            ? 517
            : 118 + index * 770 / (series.length - 1),

        y: bottom -
            point.relativeError /
            yAxisMax *
            (bottom - top)
    }));

    const line = points.reduce((path, point, index) => {

        if (index === 0) {
            return `M ${point.x} ${point.y}`;
        }

        const previous = points[index - 1];

        const control = (previous.x + point.x) / 2;

        return `${path} C ${control} ${previous.y},
            ${control} ${point.y},
            ${point.x} ${point.y}`;

    }, "");

    return (

        <figure className="hll-panel hll-chart">

            <figcaption>
                <TrendingUp aria-hidden="true" />
                Accuracy Across Dataset Sizes
            </figcaption>

            {points.length === 0 ? (

                <div className="hll-chart-placeholder">

                    {loading
                        ? <Skeleton />
                        : "No accuracy data available."}

                </div>

            ) : (

                <div
                    className="hll-chart-scroll"
                    tabIndex={0}
                    role="region"
                    aria-label="Accuracy chart"
                >

                    <svg
                        viewBox="0 0 1000 205"
                        role="img"
                        aria-label="Relative error by dataset size"
                    >

                        <defs>

                            <linearGradient
                                id={fill}
                                x2="0%"
                                y2="100%"
                            >

                                <stop
                                    offset="0%"
                                    stopColor="#8b5cf6"
                                    stopOpacity=".33"
                                />

                                <stop
                                    offset="100%"
                                    stopColor="#8b5cf6"
                                    stopOpacity=".03"
                                />

                            </linearGradient>

                        </defs>

                        {Array.from(
                            { length: 6 },
                            (_, index) => {

                                const y = bottom -
                                    index * (bottom - top) / 5;

                                return (

                                    <g key={index}>

                                        <line
                                            className="hll-gridline"
                                            x1="69"
                                            x2="966"
                                            y1={y}
                                            y2={y}
                                        />

                                        <text
                                            x="60"
                                            y={y}
                                            textAnchor="end"
                                            dominantBaseline="middle"
                                        >
                                            {(index * yAxisMax / 5).toFixed(1)}
                                            {unit}
                                        </text>

                                    </g>
                                );
                            }
                        )}

                        <path
                            className="hll-axis"
                            d={`M 69 ${top} V ${bottom} H 966`}
                        />

                        {points.length > 1 && (

                            <>

                                <path
                                    d={`${line}
                                        L ${points.at(-1).x} ${bottom}
                                        H ${points[0].x} Z`}
                                    fill={`url(#${fill})`}
                                />

                                <path
                                    d={line}
                                    fill="none"
                                    stroke="#a78bfa"
                                    strokeWidth="3"
                                />

                            </>

                        )}

                        {points.map((point) => (

                            <g
                                key={point.datasetSize}
                                className={
                                    point.highlighted
                                        ? "hll-point hll-point-active"
                                        : "hll-point"
                                }
                            >

                                <circle
                                    cx={point.x}
                                    cy={point.y}
                                    r="4.5"
                                />

                                <rect
                                    x={point.x - 29}
                                    y={point.y - 33}
                                    width="58"
                                    height="22"
                                    rx="5"
                                />

                                <text
                                    className="hll-point-value"
                                    x={point.x}
                                    y={point.y - 18}
                                    textAnchor="middle"
                                >
                                    {percent(point.relativeError)}
                                </text>

                                <text
                                    x={point.x}
                                    y={bottom + 19}
                                    textAnchor="middle"
                                >
                                    {point.label}
                                </text>

                            </g>

                        ))}

                        <text
                            x="517"
                            y="199"
                            textAnchor="middle"
                        >
                            Dataset Size (Events)
                        </text>

                        <text
                            transform="translate(18 99) rotate(-90)"
                            textAnchor="middle"
                        >
                            Relative Error (%)
                        </text>

                    </svg>

                </div>

            )}

        </figure>
    );
}

// ==============================
// State Payload Chart
// ==============================

function StatePayloadChart({ results = [], loading }) {

    const rows = loading
        ? []
        : results.filter(
            (row) =>
                Number.isFinite(row.exactStateBytes) &&
                Number.isFinite(row.hllStateBytes)
        );

    const maximum = Math.max(
        1,
        ...rows.flatMap((row) => [
            row.exactStateBytes,
            row.hllStateBytes
        ])
    );

    return (

        <section className="hll-panel">

            <h2>
                <Layers aria-hidden="true" />
                State Payload Across Dataset Sizes
            </h2>

            {loading ? (

                <Skeleton />

            ) : rows.length === 0 ? (

                <p className="hll-note">
                    No state payload data available.
                </p>

            ) : (

                <>

                    {rows.map((row) => (

                        <div
                            key={row.events}
                            style={{
                                marginTop: "18px",
                                marginBottom: "18px"
                            }}
                        >

                            <h3
                                style={{
                                    fontSize: "14px",
                                    marginBottom: "10px"
                                }}
                            >
                                {formatCount(row.events)} Events
                            </h3>

                            <dl className="hll-bars">

                                {[
                                    ["Exact", row.exactStateBytes],
                                    ["HLL++", row.hllStateBytes]
                                ].map(([label, value]) => (

                                    <div key={label}>

                                        <dt>{label}</dt>

                                        <dd
                                            className="hll-track"
                                            aria-hidden="true"
                                        >

                                            <span
                                                style={{
                                                    width: `${value / maximum * 100}%`
                                                }}
                                            />

                                        </dd>

                                        <dd
                                            style={{
                                                whiteSpace: "nowrap"
                                            }}
                                        >
                                            {formatValue(value, 0, "B")}
                                        </dd>

                                    </div>

                                ))}

                            </dl>

                        </div>

                    ))}

                    <p className="hll-note">

                        <Info
                            size={16}
                            aria-hidden="true"
                        />

                        <span>
                            All bars use the same scale.
                            At a fixed RSD, the HLL++ sketch
                            payload remains constant while
                            the exact distinct-editor payload
                            can grow.
                        </span>

                    </p>

                </>

            )}

        </section>

    );
}

// ==============================
// Results Table
// ==============================

const columns = [
    [Database, "Events"],
    [Layers, "Exact Count"],
    [ChartNoAxesColumnIncreasing, "Approx. Count"],
    [Target, "Relative Error"],
    [Timer, "Runtime (Exact)"],
    [Timer, "Runtime (HLL++)"],
    [Layers, "Exact Payload"],
    [Layers, "HLL++ Payload"]
];

function ResultsTable({ results = [], loading }) {

    const heading = useId();

    return (

        <section className="hll-panel">

            <h2 id={heading}>
                <Table2 aria-hidden="true" />
                Experiment Results
            </h2>

            <div
                className="table-scroll"
                tabIndex={0}
                role="region"
                aria-labelledby={heading}
            >

                <table aria-labelledby={heading}>

                    <thead>

                        <tr>

                            {columns.map(([Icon, label]) => (

                                <th key={label} scope="col">

                                    <span>
                                        <Icon size={16} />
                                        {label}
                                    </span>

                                </th>

                            ))}

                        </tr>

                    </thead>

                    <tbody>

                        {loading && [1, 2, 3].map((row) => (

                            <tr key={row} aria-hidden="true">

                                {columns.map(([, label]) => (

                                    <td key={label}>
                                        <Skeleton />
                                    </td>

                                ))}

                            </tr>

                        ))}

                        {!loading && results.length === 0 && (

                            <tr>

                                <td colSpan={columns.length}>
                                    No experiment results available.
                                </td>

                            </tr>

                        )}

                        {!loading && results.map((row) => (

                            <tr
                                key={row.events}
                                aria-current={
                                    row.selected
                                        ? "true"
                                        : undefined
                                }
                            >

                                <th scope="row">
                                    {formatCount(row.events)}
                                </th>

                                <td>
                                    {formatCount(row.exactCount)}
                                </td>

                                <td>
                                    {formatCount(row.approxCount)}
                                </td>

                                <td className="hll-error-value">
                                    {percent(row.relativeError)}
                                </td>

                                <td>
                                    {formatValue(
                                        row.exactRuntime,
                                        4,
                                        "s"
                                    )}
                                </td>

                                <td>
                                    {formatValue(
                                        row.hllRuntime,
                                        4,
                                        "s"
                                    )}
                                </td>

                                <td>
                                    {formatValue(
                                        row.exactStateBytes,
                                        0,
                                        "B"
                                    )}
                                </td>

                                <td>
                                    {formatValue(
                                        row.hllStateBytes,
                                        0,
                                        "B"
                                    )}
                                </td>

                            </tr>

                        ))}

                    </tbody>

                </table>

            </div>

        </section>
    );
}

// ==============================
// Benchmark Methodology
// ==============================

function BenchmarkMethodology({ summary, loading }) {

    const result = loading
        ? null
        : summary?.result;

    return (

        <section className="hll-panel">

            <h2>
                <Info aria-hidden="true" />
                Benchmark Methodology
            </h2>

            <div
                style={{
                    fontSize: "13px",
                    lineHeight: 1.8
                }}
            >

                <p>
                    <strong>Data Source:</strong>{" "}
                    Real Wikipedia edit events.
                </p>

                <p>
                    <strong>Exact Algorithm:</strong>{" "}
                    Apache Spark countDistinct.
                </p>

                <p>
                    <strong>Approximate Algorithm:</strong>{" "}
                    Apache Spark approx_count_distinct
                    (HyperLogLog++).
                </p>

                <p>
                    <strong>Relative Error:</strong>{" "}
                    Absolute difference between approximate
                    and exact counts, divided by the exact
                    count and multiplied by 100.
                </p>

                <p>
                    <strong>Runtime:</strong>{" "}
                    Median execution time across{" "}
                    {result?.repetitions ?? "—"} repetitions.
                </p>

                <p>
                    <strong>RSD:</strong>{" "}
                    {result?.rsd != null
                        ? percent(result.rsd * 100)
                        : "—"}.
                    Relative standard deviation is not a
                    guaranteed maximum error.
                </p>

                <p>
                    <strong>Execution Memory:</strong>{" "}
                    Maximum Spark task peak execution memory
                    observed during each algorithm benchmark.
                    This is not total JVM memory.
                </p>

                <p>
                    <strong>Exact State Payload:</strong>{" "}
                    Estimated UTF-8 byte size of distinct
                    editor names.
                </p>

                <p>
                    <strong>HLL++ State Payload:</strong>{" "}
                    Raw byte size of one Spark HLL++ sketch
                    buffer at the configured RSD.
                </p>

                <p>
                    <strong>Important:</strong>{" "}
                    State payload estimates exclude runtime,
                    object, and data structure overhead.
                    Smaller payload does not necessarily
                    imply lower measured execution memory
                    or faster execution.
                </p>

            </div>

        </section>

    );
}

// ==============================
// Main Evaluation Page
// ==============================

export default function HLLEvaluation() {

    const [selected, setSelected] = useState(1000);

    const {
        data,
        loading,
        error,
        availableSizes,
        allowedSizes,
        isDatasetAvailable,
        refetch
    } = useHllEvaluation(selected);

    const {
        summary,
        memory,
        executionTime,
        accuracy,
        results
    } = data ?? {};

    const kpis = loading
        ? null
        : summary?.kpis;

    const rsd = summary?.rsd
        ?? accuracy?.meta?.rsd;

    const unavailable = loading
        ? <Skeleton />
        : "—";

    // State payload reduction, not execution memory

    const stateReduction = loading
        ? null
        : kpis?.stateReduction
            ?? memory?.stateReductionPercent;

    const stateTitle =
        stateReduction < 0
            ? "State Payload Increase"
            : "State Payload Reduction";

    const stateValue =
        stateReduction == null
            ? unavailable
            : percent(Math.abs(stateReduction));

    return (

        <section
            className="hll-evaluation"
            aria-labelledby="hll-page-title"
        >

            <header className="page-heading">

                <ChartNoAxesColumnIncreasing
                    size={34}
                    aria-hidden="true"
                />

                <div>

                    <h1 id="hll-page-title">
                        HyperLogLog++ Evaluation
                    </h1>

                    <p>
                        Compare approximate and exact distinct-editor
                        counting using real Wikipedia edit events.
                    </p>

                </div>

            </header>

            {/* Controls */}

            <div className="hll-controls">

                <label htmlFor="hll-dataset">
                    Dataset Size:
                </label>

                <div className="hll-select">

                    <Database size={17} />

                    <select
                        id="hll-dataset"
                        value={selected}
                        disabled={loading}
                        onChange={(event) =>
                            setSelected(Number(event.target.value))
                        }
                    >

                        {allowedSizes.map((size) => (

                            <option
                                key={size}
                                value={size}
                                disabled={
                                    !availableSizes.includes(size)
                                }
                            >

                                {count.format(size)} events

                                {!availableSizes.includes(size)
                                    ? " (Pending)"
                                    : ""}

                            </option>

                        ))}

                    </select>

                    <ChevronDown size={16} />

                </div>

                <button
                    className="primary hll-run"
                    type="button"
                    disabled={loading}
                    onClick={refetch}
                >

                    {loading ? (

                        <LoaderCircle
                            className="hll-spinner"
                            size={17}
                        />

                    ) : (

                        <RefreshCw size={17} />

                    )}

                    {loading
                        ? "Loading..."
                        : "Refresh Results"}

                </button>

                <div className="hll-rsd">

                    <Info size={17} />

                    <span>
                        RSD = {rsd ?? unavailable}
                    </span>

                </div>

            </div>

            {/* Loading and Error States */}

            <div className="hll-load-state">

                {loading && (

                    <span role="status">
                        Loading real evaluation results...
                    </span>

                )}

                {error && (

                    <div className="hll-alert">

                        <span role="alert">
                            {error.message}
                        </span>

                        <button
                            className="primary"
                            type="button"
                            onClick={refetch}
                        >
                            Retry
                        </button>

                    </div>

                )}

                {!loading &&
                    !error &&
                    !isDatasetAvailable && (

                        <span>
                            No completed experiment for this dataset size.
                        </span>

                    )}

                {!loading && !error && (

                    <span>
                        Completed experiments: {availableSizes.length}
                        {" / "}
                        {allowedSizes.length}
                    </span>

                )}

            </div>

            {/* Evaluation Results */}

            <div
                className="hll-results"
                aria-busy={loading}
            >

                {/* KPI Cards */}

                <div className="hll-kpis">

                    <KpiCard
                        icon={Database}
                        title="Exact Count"
                        value={
                            kpis
                                ? formatCount(kpis.exactCount)
                                : unavailable
                        }
                        caption="countDistinct"
                        accent="blue"
                    />

                    <KpiCard
                        icon={ChartNoAxesColumnIncreasing}
                        title="Approximate Count"
                        value={
                            kpis
                                ? formatCount(kpis.approxCount)
                                : unavailable
                        }
                        caption="approx_count_distinct"
                        accent="purple"
                    />

                    <KpiCard
                        icon={Target}
                        title="Relative Error"
                        value={
                            kpis
                                ? percent(kpis.relativeError)
                                : unavailable
                        }
                        caption="Absolute relative error"
                        accent="green"
                    />

                    <KpiCard
                        icon={Layers}
                        title={stateTitle}
                        value={stateValue}
                        caption="Estimated state payload only"
                        accent={
                            stateReduction < 0
                                ? "purple"
                                : "green"
                        }
                    />

                </div>

                {/* Algorithm State Payload */}

                <ComparisonBar
                    icon={Layers}
                    title="Algorithm State Payload Comparison"
                    exact={memory?.exactStateBytes}
                    approximate={memory?.hllStateBytes}
                    unit={memory?.stateMemoryUnit ?? "Bytes"}
                    barPercent={memory?.stateBarPercent}
                    summary={memory?.stateSummary}
                    note={memory?.stateNote}
                    loading={loading}
                    digits={0}
                />

                {/* Execution Memory and Runtime */}

                <div className="hll-comparisons">

                    <ComparisonBar
                        icon={Cpu}
                        title="Spark Execution Memory"
                        exact={memory?.exactMB}
                        approximate={memory?.hllMB}
                        unit={memory?.memoryUnit ?? "MiB"}
                        barPercent={memory?.barPercent}
                        summary={memory?.summary}
                        note="Measured peak task execution memory, not total application memory."
                        loading={loading}
                        digits={4}
                    />

                    <ComparisonBar
                        icon={Timer}
                        title="Execution Time Comparison"
                        exact={executionTime?.exactSeconds}
                        approximate={executionTime?.hllSeconds}
                        unit="s"
                        barPercent={executionTime?.barPercent}
                        summary={executionTime?.summary}
                        note="Median runtime across repeated experiments."
                        loading={loading}
                        digits={4}
                    />

                </div>

                {/* Accuracy Chart */}

                <AccuracyChart
                    accuracy={accuracy}
                    loading={loading}
                />

                {/* State Payload Growth */}

                <StatePayloadChart
                    results={results}
                    loading={loading}
                />

                {/* Experiment Results Table */}

                <ResultsTable
                    results={results}
                    loading={loading}
                />

                {/* Benchmark Documentation */}

                <BenchmarkMethodology
                    summary={summary}
                    loading={loading}
                />

            </div>

        </section>
    );
}