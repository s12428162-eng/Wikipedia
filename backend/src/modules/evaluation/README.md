# HyperLogLog++ Evaluation API

The evaluation router serves seed results and generates simulated exact and HLL++ counts, memory usage and runtimes. Each router instance owns its in-memory results. A successful simulation replaces the result for the requested size. A seed reproduces the numeric outputs for a given size. Every run gets a fresh ID and timestamp.

## Mounting

In `backend/src/app.js`, import the router and mount it after `express.json()` and before the host's fallback handlers.

```js
import evaluationRoutes from "./modules/evaluation/evaluation.routes.js";
app.use("/api/v1/hll", evaluationRoutes);
```

The router forwards unexpected errors to the host. Known evaluation errors return the module error envelope with HTTP 400, 404 or 429. Successful requests return `{ success: true, data, meta? }`, and evaluation errors return `{ success: false, error: { code, message, details? } }`.

## Configuration

| Variable | Default | Behavior |
| --- | --- | --- |
| `EVAL_RSD` | `0.05` | Relative standard deviation reported in results and chart metadata. Allowed values are greater than zero and at most one. |
| `EVAL_ALLOWED_SIZES` | `10000,25000,40000,50000,60000,80000,100000` | Comma-separated subset of the listed sizes. The largest enabled size is the default when a size is omitted. |
| `EVAL_SIMULATE_RATE_LIMIT` | `10` | Positive integer. Limits total simulation requests per router in each 60-second window. HTTP 429 includes a `Retry-After` header. |

Invalid configuration values fall back to the listed defaults. All enabled sizes appear in the results table. The accuracy chart uses its six configured points among the enabled sizes. For example, `50000` is a valid results size and returns 404 from the accuracy point endpoint.

## Examples

```sh
curl 'http://localhost:5000/api/v1/hll/evaluation?datasetSize=100000'
curl 'http://localhost:5000/api/v1/hll/evaluation/results?datasetSize=50000'
curl -X POST 'http://localhost:5000/api/v1/hll/evaluation/simulate' \
  -H 'Content-Type: application/json' \
  -d '{"datasetSize":100000,"seed":42}'
curl 'http://localhost:5000/api/v1/hll/accuracy'
curl 'http://localhost:5000/api/v1/hll/accuracy/100000'
curl 'http://localhost:5000/api/v1/hll/memory?datasetSize=100000'
curl 'http://localhost:5000/api/v1/hll/execution-time?datasetSize=100000'
```

Use the backend's port if it differs from 5000. Query and path sizes are decimal integers. The simulation body uses a numeric dataset size and an optional finite numeric seed. The table's selection marker is optional.
