# HSBFE Intrusion Detection System Architecture

## Scope

The application supports two distinct analysis paths: offline, labeled KDD
connection records and an optional passive Scapy packet-capture prototype that
aggregates packet metadata into approximate connection features. The capture
path requires a working libpcap/Npcap provider, suitable interface permissions,
and observed packets before it can be described as a successful live
demonstration. Capture on the current host has not been verified. Offline CSV
scoring is a separate, clearly labeled test mode; it is not simulated live
traffic. Apache Spark and Spark MLlib are not implemented.

## Component view

```mermaid
flowchart LR
    U[Project evaluator] --> UI[React dashboard]
    UI --> CH[Recharts visualizations]
    UI --> V[Vite development server]
    V -->|/api proxy| API[FastAPI]
    SW[Swagger UI] --> API
    API --> CFG[Dataset configuration]
    CFG --> RAW[Verified KDD CSV]
    API --> CLEAN[Validation and KDD cleaning]
    RAW --> CLEAN
    CLEAN --> SPLIT[Stratified train/test split]
    SPLIT --> PRE[Train-fitted imputation, scaling, one-hot encoding]
    PRE --> FS[Five-method feature scoring and aggregation]
    FS --> RF[Random Forest]
    FS --> DT[Decision Tree]
    RF --> EVAL[Held-out evaluation]
    DT --> EVAL
    EVAL --> ART[Joblib model artifacts]
    EVAL --> DB[(SQLite model runs and metrics)]
    UI -->|features + model ID| API
    API --> LOAD[Load saved preprocessing/model bundle]
    LOAD --> PRED[Multiclass prediction]
    PRED --> DBH[(SQLite prediction history)]
    UI -->|start/stop| MON[FastAPI passive-monitoring API]
    MON --> CAP[Scapy capture and flow aggregation]
    CAP -->|metadata only| PRED
    MON --> ALERT[SQLite traffic and alert history]
    UI -->|labeled CSV test| CSVTEST[Offline CSV Test Mode]
    CSVTEST --> PRED
    DB --> API
    DBH --> API
    API --> UI
```

## Data flow diagrams

### Context diagram (Level 0)

```mermaid
flowchart LR
    Evaluator[Student / evaluator]
    Csv[(Labeled KDD CSV)]
    Dashboard[HSBFE IDS application]
    Storage[(Local SQLite and Joblib files)]
    Evaluator -->|Upload, train, predict, inspect| Dashboard
    Csv -->|KDD records| Dashboard
    Dashboard -->|Metrics, validation, prediction, history| Evaluator
    Dashboard <-->|Model metadata and prediction history| Storage
```

### Processing diagram (Level 1)

```mermaid
flowchart TD
    Upload[Local CSV or uploaded CSV] --> Validate[Validate schema, labels, size]
    Validate --> Clean[Normalize labels, remove duplicates, report missing values]
    Clean --> Split[Deterministic train/test split]
    Split --> FitPre[Fit imputation, scaling, encoding on train partition]
    FitPre --> Select[Score and aggregate five feature selectors on training data]
    Select --> TrainRF[Fit Random Forest]
    Select --> TrainDT[Fit Decision Tree]
    TrainRF --> Evaluate[Held-out metrics, report, confusion matrix, ROC-AUC]
    TrainDT --> Evaluate
    Evaluate --> Persist[Persist model summary in SQLite and estimators in Joblib]
    Record[One or more 41-feature records] --> Predict[Validate and transform with saved preprocessor]
    Persist --> Predict
    Predict --> History[Save prediction and record to SQLite history]
    Evaluate --> Dashboard[React charts and evaluation panels]
    History --> Dashboard
    Clean --> Dashboard
```

## Use-case diagram

```mermaid
flowchart LR
    User[Student / evaluator]
    Health((Check service health))
    Inspect((Inspect local dataset))
    Upload((Upload and validate CSV))
    TrainLocal((Train local dataset))
    TrainUpload((Train uploaded dataset))
    Compare((Compare classifiers and metrics))
    Predict((Classify connection record))
    History((Review prediction history))
    Swagger((Explore API with Swagger))
    User --- Health
    User --- Inspect
    User --- Upload
    User --- TrainLocal
    User --- TrainUpload
    User --- Compare
    User --- Predict
    User --- History
    User --- Swagger
```

## System requirements

| Requirement | Project setting |
|---|---|
| Operating system | Windows 11 PowerShell setup is documented and tested |
| Python | Python 3.10; dependencies pinned in `backend/requirements.txt` |
| JavaScript runtime | Node.js and npm; dependencies pinned in `frontend/package.json` |
| Database | SQLite file stored locally under `backend/data/` |
| Browser | Modern browser with JavaScript enabled |
| Network access | Not needed for runtime after dependency and dataset setup; dataset downloader requires internet access |
| Resources | Full KDD preprocessing and model fitting are CPU/memory intensive; no formal minimum hardware benchmark has been established |

## Runtime components

| Component | Responsibility |
|---|---|
| React + Tailwind CSS | Dashboard, model selection, local/uploaded-dataset training, CSV validation, prediction form, optional live-monitor controls, separate Offline CSV Test Mode, and responsive layout |
| Recharts | Class distribution, traffic mix, and feature-score visualizations |
| Vite | Frontend development/build tool and local `/api` proxy to FastAPI |
| FastAPI | Dataset inspection/validation, training, model summary, prediction/history, passive monitoring, alerts, exports, and health endpoints; Swagger UI |
| Scapy | Optional passive packet metadata capture and flow aggregation; requires an active pcap provider and OS/interface permissions |
| pandas / NumPy | CSV loading, cleaning, label mapping, and feature-table operations |
| scikit-learn | Train/test split, preprocessing, feature selection, training, prediction, and evaluation |
| SQLAlchemy + SQLite | Persistent model-run metadata and prediction inputs/results |
| Joblib | Local serialization of fitted preprocessing and classifier bundles |

## Data flow

1. Configuration selects `HSBFE_LOCAL_DATASET_PATH` when set; otherwise it
   prefers the bundled checksum-verified KDD Cup 1999 10% CSV and only falls
   back to the separate synthetic fixture when the genuine file is absent.
2. The provenance module verifies the official CSV against the pinned
   SHA-256 manifest. The cleaner validates the 41 connection features and
   label, normalizes labels, maps attack names into Normal, DoS, Probe, R2L,
   and U2R, counts invalid/missing values, and removes exact duplicate rows.
3. A deterministic 75/25 stratified split is made when class counts allow it.
   The cleaned KDD file used in the recorded evaluation has 145,586 rows after
   duplicate removal.
4. Median imputation, numeric scaling, and categorical imputation/one-hot
   encoding are fitted on training rows only. The test rows use the fitted
   transform and are held out until evaluation.
5. Five feature-selection scores are normalized and averaged with equal
   weights. The configured top 20 candidate features are used to fit both
   classifiers.
6. Evaluation metrics and feature-selection summaries are stored in SQLite.
   Fitted estimators and their preprocessing objects are stored as Joblib
   artifacts. Prediction records and outputs are saved to SQLite history.
7. The dashboard reads those API responses; it does not fabricate metrics or
   predictions.
8. The live-monitoring API is separate from Offline CSV Test Mode. CSV rows are
   never presented as captured packets; a live session is only demonstrated
   after capture succeeds and its packet counter increases.

## Implemented feature-selection methods

- **Information Gain:** mutual information between the target and
  quantile-discretized feature values.
- **Chi-Square:** target association using nonnegative numeric scaling and
  one-hot categorical features.
- **Mutual Information:** `mutual_info_classif` using the encoded training
  matrix and categorical feature mask.
- **Recursive Feature Elimination:** Logistic Regression estimator with
  recursive removal; inverse rank is the score.
- **Random Forest importance:** impurity-based importance from a seeded,
  class-preserving Random Forest sample.

Each method's scores are min-max normalized; the HSBFE aggregate is the
equal-weighted mean. Feature selection uses training data only. This
implementation selects from the standard KDD flow/host features and their
encoded forms; it does not claim an independent packet-capture or temporal
feature-extraction engine.

## Classifiers and evaluation

- **Random Forest:** 100 trees, fixed random seed 42, `balanced_subsample`
  class weights, and up to 100,000 class-preserving training rows to bound
  runtime.
- **Decision Tree:** fixed random seed 42, balanced class weights, and the
  full training partition.
- Both estimators use the same selected columns and held-out test partition.
- Reports include accuracy, weighted precision/recall/F1, macro and per-class
  measures, one-vs-rest macro and per-class ROC-AUC where defined, a fixed-order
  five-class confusion matrix, and the full classification report.

Detailed measured values and generated graphics are in
[the evaluation package](./evaluation/README.md).

## API surface

| Method and route | Purpose |
|---|---|
| `GET /api/health` | JSON service health |
| `GET /api/datasets/local` | Inspect configured local CSV and its provenance |
| `POST /api/datasets/inspect` | Validate and summarize a labeled CSV upload |
| `POST /api/datasets/split-check` | Validate a CSV and report split dimensions |
| `POST /api/models/train` | Train from a valid labeled CSV upload |
| `POST /api/models/train-existing` | Train from the configured local CSV |
| `GET /api/models` | List recent saved runs |
| `GET /api/models/{model_id}` | Retrieve a saved model's metrics and features |
| `POST /api/models/predict` | Predict one or more complete 41-feature records |
| `GET /api/models/predictions/history` | Retrieve recent locally stored predictions |
| `GET /api/monitoring/status` and `/api/monitoring/interfaces` | Monitoring state and capture prerequisites |
| `POST /api/monitoring/start` and `/api/monitoring/stop` | Start or stop passive capture |
| `POST /api/monitoring/csv-test` | Score labeled rows in Offline CSV Test Mode |
| `GET /api/monitoring/records` and `/api/monitoring/alerts` | Query persisted monitoring records and alerts |

Swagger UI is at `/docs`; the generated OpenAPI document is at `/openapi.json`.

## Evaluation boundaries

KDD Cup 1999 is a dated benchmark with substantial class imbalance. Weighted
scores emphasize Normal and DoS; the test set used for the current report
contains only 13 U2R examples. Results do not establish effectiveness on modern
network traffic. Prediction input records are retained in local SQLite; do not
submit sensitive records. The system is a project/demo implementation, not a
hardened production IDS.
