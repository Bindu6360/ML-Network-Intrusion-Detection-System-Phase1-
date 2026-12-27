# Final-Year Project Test and Evaluation Report

**Project:** HSBFE Intrusion Detection System  
**Historical verification date:** 13 November 2026  
**Historical result:** Offline KDD training, prediction, dashboard, CSV
validation, ROC-AUC reporting, and input-validation checks passed.

**Current review (12 December 2026):** `GET /api/health` timed out; the
frontend reported network errors. Live packet capture and Npcap service/
permission status were not verified. The model-ID ordering also remains
unresolved. The historical results below are not evidence that either server
is currently running. In this review, the backend suite passed 35 tests with
one Starlette/AnyIO deprecation warning, Python compilation passed, and the
frontend production build passed with a Node deprecation warning.
The direct port-check command did not execute because this tool environment
could not locate `pwsh.exe` or `powershell.exe`; this is an environment/tool
failure, not a project command result. The repository's API verifier was
rerun and failed with `TimeoutError` while waiting 15 seconds for
`GET /api/health`.

Older backend logs also show `GET /api/datasets/local` returning HTTP 422;
the response detail was not captured, so its cause is unknown and was not
retested while health was timing out. An older Vite log showed a proxy refusal
to port 8001, but the current `frontend/vite.config.js` targets port 8000,
matching the configured Uvicorn task. Do not change the proxy port based on
that stale log.

## 1. Dataset provenance and preprocessing

The active backend used `backend/sample_data/kddcup.data_10_percent.csv`,
identified by the manifest as `official_kddcup99_10_percent`. The official
dataset checksum was verified by the application. The original 20-record
fixture, `backend/sample_data/kdd_phase1_sample.csv`, remains separate and
unchanged; it is labeled synthetic and is rejected by the live upload-training
route when uploaded under its fixture filename.

| Check | Result |
|---|---:|
| Official raw records | 494,021 |
| Input traffic features | 41 |
| Label field | 1 (42 CSV fields total) |
| Clean records used | 145,586 |
| Exact duplicate records removed | 348,435 |
| Invalid/missing numeric entries | 0 |
| Missing categorical entries | 0 |
| Encoded feature candidates after preprocessing | 117 |
| Selected model features | 20 |

The post-cleaning class distribution was:

| Category | Clean records | Held-out test support |
|---|---:|---:|
| Normal | 87,832 | 21,958 |
| DoS | 54,572 | 13,643 |
| Probe | 2,131 | 533 |
| R2L | 999 | 250 |
| U2R | 52 | 13 |

The prepared data has 0 exact feature-row overlaps across the recorded train
and test partitions. Median imputation, scaling, one-hot encoding, and the
five feature-selection procedures are fitted using training rows only. Exact
duplicate records are removed before the deterministic stratified split.

## 2. Model training and measured evaluation

The earlier verification record cites run
`1abc5150580147b38cbb32ee701ce297`. The evaluation package instead identifies
`1d22d657a91d49f0a34f34b10f8760ae`. Both artifact files were found; the
reported metrics agree, but the current database ordering could not be checked
while the API timed out. Treat these IDs as separate recorded runs and do not
call either one the latest until `model_runs` is queried read-only. The data
was split into 109,189 training records and 36,397 test records. Random Forest fit its class-preserving
100,000-row sample; Decision Tree fit all 109,189 training rows.

| Model | Train accuracy | Test accuracy | Weighted precision | Weighted recall | Weighted F1 | Macro F1 | Macro ROC-AUC (OvR) |
|---|---:|---:|---:|---:|---:|---:|---:|
| Random Forest | 0.999990 | 0.998846 | 0.998808 | 0.998846 | 0.998811 | 0.905206 | 0.992248 |
| Decision Tree | 0.999991 | 0.997939 | 0.997929 | 0.997939 | 0.997933 | 0.915106 | 0.954296 |

Per-class test F1 and confusion matrices:

| Model | Normal | DoS | Probe | R2L | U2R |
|---|---:|---:|---:|---:|---:|
| Random Forest F1 | 0.9991 | 0.9997 | 0.9906 | 0.9652 | 0.5714 |
| Decision Tree F1 | 0.9985 | 0.9988 | 0.9802 | 0.9581 | 0.6400 |

The accuracy gaps between fitted training rows and held-out test rows were
0.001144 for Random Forest and 0.002051 for Decision Tree. This single-split
check does not show a large accuracy gap or obvious underfitting, but it is not
cross-validation. The 13-record U2R test support is too small for a stable
estimate; Random Forest U2R recall was 0.4615. Macro F1 is reported alongside
weighted scores because the class distribution is imbalanced.

Full precision/recall/F1 and one-vs-rest ROC-AUC classification reports, exact
confusion matrices, and graphics are generated in
[the evaluation package](./evaluation/README.md).
The JSON source is [metrics.json](./evaluation/metrics.json); it is regenerated
from the latest saved, verified model and checks its held-out metrics against
the persisted evaluation.

## 3. API and integration checks

The live FastAPI service was exercised through the running frontend and its
HTTP API:

| Route / function | Observed result |
|---|---|
| `GET /api/health` | HTTP 200; expected JSON health payload |
| `GET /docs`, `GET /openapi.json` | HTTP 200; Swagger/OpenAPI loaded |
| `GET /api/datasets/local` | HTTP 200; official provenance and cleaned counts |
| `POST /api/datasets/inspect` | HTTP 200 for genuine KDD upload; 145,586 cleaned records |
| `POST /api/datasets/split-check` | HTTP 200 for genuine KDD upload; 109,189/36,397 split |
| `POST /api/models/train` with bundled synthetic fixture | HTTP 422 as designed; synthetic fixture not accepted as benchmark data |
| `POST /api/models/train-existing` from dashboard | HTTP 200; trained both algorithms on verified KDD data |
| `GET /api/models` and `GET /api/models/{model_id}` | HTTP 200; runs and saved metrics retrieved |
| `POST /api/models/predict` | HTTP 200 for both classifiers and selected examples from all five classes |
| `GET /api/models/predictions/history` | HTTP 200; predictions remained visible after dashboard reload |

There is no `/api/datasets/stats` endpoint and no dashboard call to that path.
`GET /api/datasets/local` is the supported dataset-summary endpoint and returns
the class counts, cleaning report, preview, and example record needed by the UI.
This avoids adding a duplicate endpoint that would reload and clean the same
large CSV a second time.

The valid uploaded-file training endpoint is covered by backend tests using
test-only records; those metrics are not used as KDD performance claims. The
dashboard upload controls were also browser-tested using the genuine KDD file
for inspection and split validation. The preserved synthetic fixture was
validated for its five class labels but remains rejected for benchmark
training.

## 4. Prediction and database checks

For the prediction API round-trip smoke check, one correctly classified row
from the held-out partition was selected for each category and classifier, then
submitted through the prediction endpoint. Both models returned the expected
category for those selected records:

| Actual class | Random Forest | Decision Tree |
|---|---|---|
| Normal | Normal | Normal |
| DoS | DoS | DoS |
| Probe | Probe | Probe |
| R2L | R2L | R2L |
| U2R | U2R | U2R |

This is a selected-example endpoint smoke test, not a claim about random
per-class accuracy; the reported evaluation metrics use the full held-out
partition. Training persisted model metadata and Joblib artifacts; inference
persisted submitted records/results in SQLite. The history endpoint returned
these records and the dashboard rendered them after a reload.

## 5. Dashboard and browser checks

Verified dashboard sections: dataset summary and provenance badge; class
distribution; selected-model performance; side-by-side classifier comparison;
high-score feature selection; confusion matrix; per-class report with
ROC-AUC; CSV upload/validation and split results; prediction console and
result; prediction history; dataset preparation summary; and traffic mix
chart. The page rendered four charts. Switching the classifier updated its
displayed metrics and confusion matrix. Prediction was triggered through the
UI; both models were also exercised across all five classes by the actual-data
pipeline verifier.

The browser console had **0 errors** during the final reload. Responsive page
width checks initially found horizontal overflow on small screens. The grid
columns and traffic-mix layout were adjusted without changing the existing
visual theme. The final document-width check showed no horizontal overflow at
320, 360, 390, 640, 768, and 1280 CSS pixels.
The refreshed page displayed four Recharts charts, the latest saved model,
the five-category report, and prediction history. Classifier switching changed
the performance and confusion-matrix view. The UI also displayed friendly
validation for an out-of-range feature count and malformed prediction JSON.

## 6. Automated verification

- Backend: `.\backend\.venv\Scripts\python.exe -m pytest backend/tests -q` —
  **35 passed**, one Starlette/AnyIO deprecation warning. The monitoring
  integration test uses a temporary synthetic model and removes its generated
  artifact and test rows in a `finally` block; no existing KDD artifact or
  dataset was regenerated.
- Prediction input validation: missing, extra, duplicate-after-normalization,
  malformed numeric, and non-string categorical fields returned HTTP 422.
- Python syntax: `py -3.10 -m compileall -q backend/app backend/scripts backend/tests`
  — passed.
- Frontend production build: `npm run build` — passed; Node reported that
  `module.register()` is deprecated.
- Upload limits: CSV extension and configured size-limit validation are
  covered by tests. Prediction batches are capped at 100 records; saved model
  artifacts are confined to the model directory. CPU-heavy CSV processing and
  uploaded training are dispatched to the Starlette worker thread pool.
- Dependency audit: `npm audit` — **0 known vulnerabilities** after updating
  Axios and Vite.
- Frontend bundle chunks: application 89.19 kB, React vendor 143.06 kB, charts
  422.74 kB, and icons 7.03 kB minified. The previous >500 kB chunk warning is
  resolved. Node still reports a `module.register()` deprecation warning.
- The current API health request timed out, despite a historical successful
  health response. The two VS Code run tasks are still listed, but that does
  not establish that either service responds. Do not restart them blindly;
  inspect their terminal output and verify the ports before deciding whether
  to restart.
- After the API responds, recheck `GET /api/datasets/local` and capture its
  JSON `detail` if it still returns 422. Verify the dataset file and manifest
  read-only before making any data changes; the earlier pandas mixed-type
  warning alone does not explain that validation response.
- Evaluation artifact generation previously passed for run
  `1abc5150580147b38cbb32ee701ce297`; the checked-in evaluation JSON names
  `1d22d657a91d49f0a34f34b10f8760ae`. The numerical held-out metrics agree,
  but run-ID provenance was not resolved in the current review.

## 7. Limitations and readiness

- This implementation uses scikit-learn; Spark MLlib is not implemented.
- An optional Scapy passive-monitoring path exists, but actual packet capture
  was not verified on this host. The UI labels CSV scoring **Offline CSV Test
  Mode**; it is not live monitoring.
- KDD Cup 1999 is historical and imbalanced; U2R is particularly weakly
  represented in the holdout. The headline weighted scores should not be
  presented without macro/per-class results and support counts.
- Validation uses one deterministic holdout, not repeated cross-validation or
  an independent modern dataset.
- Prediction records are stored in local SQLite. The app is suitable for a
  supervised academic demonstration, not production deployment without
  security, privacy, and operational hardening.
- The API has no authentication and is configured for loopback-only academic
  use. Do not expose it to untrusted networks or place sensitive traffic records
  in prediction history.
- Authentication was not added: this is a single-user local application
  without an identity/account model. An embedded frontend token would not
  protect a public API; production use needs a proper server-side identity and
  authorization design.

**Assessment:** the offline KDD evaluation, prediction, and history workflow
was historically demonstrated, but current service availability is unverified.
Before submission, verify the backend and frontend, resolve the saved model ID
from SQLite/API evidence, and keep live capture explicitly unverified until
real packets are observed. Disclose the benchmark limitations and the absence
of Spark MLlib.
