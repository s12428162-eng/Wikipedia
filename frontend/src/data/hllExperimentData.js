/**
 * @typedef {Object} Experiment
 * @property {number} events
 * @property {number} exact
 * @property {number} approximate
 * @property {number} exactMemory
 * @property {number} hllMemory
 * @property {number} exactTime
 * @property {number} hllTime
 * @property {number} [baselineChartError]
 */

export const datasetSizes = [10000, 25000, 50000, 100000];
export const chartSizes = [10000, 25000, 40000, 60000, 80000, 100000];
export const resultsSizes = [10000, 50000, 100000];

/** @type {Experiment[]} */
export const hllExperimentData = [
  { events: 10000, exact: 2480, approximate: 2512, exactMemory: 1.84, hllMemory: 0.12, exactTime: 0.28, hllTime: 0.09, baselineChartError: 1.30 },
  { events: 25000, exact: 6200, approximate: 6330, exactMemory: 4.60, hllMemory: 0.12, exactTime: 0.70, hllTime: 0.23 },
  { events: 40000, exact: 9920, approximate: 10099, exactMemory: 7.36, hllMemory: 0.12, exactTime: 1.12, hllTime: 0.36 },
  { events: 50000, exact: 12395, approximate: 12623, exactMemory: 9.20, hllMemory: 0.12, exactTime: 1.38, hllTime: 0.44 },
  { events: 60000, exact: 14880, approximate: 15252, exactMemory: 11.04, hllMemory: 0.12, exactTime: 1.68, hllTime: 0.54 },
  { events: 80000, exact: 19840, approximate: 20217, exactMemory: 14.72, hllMemory: 0.12, exactTime: 2.24, hllTime: 0.72 },
  { events: 100000, exact: 24800, approximate: 25248, exactMemory: 18.40, hllMemory: 0.119, exactTime: 2.80, hllTime: 0.90 },
];

export const relativeError = ({ exact, approximate }) => Math.abs(approximate - exact) / exact * 100;
export const reduction = (exact, approximate) => (1 - approximate / exact) * 100;

const vary = (value) => value * (0.95 + Math.random() * 0.1);

export function simulateExperiments() {
  return hllExperimentData.map((baseline) => {
    const exact = Math.round(vary(baseline.exact));
    return {
      events: baseline.events,
      exact,
      approximate: exact + Math.round(exact * (0.01 + Math.random() * 0.015)),
      exactMemory: vary(baseline.exactMemory),
      hllMemory: vary(baseline.hllMemory),
      exactTime: vary(baseline.exactTime),
      hllTime: vary(baseline.hllTime),
    };
  });
}
