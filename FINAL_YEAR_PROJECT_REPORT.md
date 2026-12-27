# Hybrid Statistical Behavioral Feature Extraction for Intrusion Detection

## Final-Year B.Tech Project Report

**Project:** HSBE / HSBFE Intrusion Detection System  
**Project type:** Labeled connection classification with an optional passive-capture prototype  
**Dataset:** Checksum-verified KDD Cup 1999 10% dataset  
**Implementation:** React dashboard, FastAPI API, scikit-learn models, SQLite persistence

> **Scope statement:** The evaluated workflow classifies labeled KDD connection
> records. The project also contains a separate optional passive Scapy capture
> path, but successful packet capture has not been verified on this host.
> Offline CSV Test Mode is not live traffic. Apache Spark/Spark MLlib is not
> implemented. Reported scores measure one deterministic KDD Cup 1999 holdout
> and are not estimates of performance on current networks.

## Abstract

This project implements an academic intrusion-detection workflow that prepares
KDD Cup 1999 connection records, selects a compact feature set, compares two
supervised classifiers, and exposes predictions and evaluation results through
a web dashboard. The input data is cleaned and mapped to five traffic
categories: Normal, Denial of Service (DoS), Probe, Remote-to-Local (R2L), and
User-to-Root (U2R). Five training-only feature-selection methods are applied:
Information Gain, Chi-Square, Mutual Information, Recursive Feature
Elimination, and Random Forest feature importance. Their normalized scores
are averaged to rank features.

Random Forest and Decision Tree models are trained with scikit-learn and
evaluated on a fixed stratified train/test split. The checksum-verified KDD
Cup 1999 10% source contains 494,021 rows. Removing 348,435 exact duplicate
rows leaves 145,586 records with 41 original traffic features. After
preprocessing, 117 encoded candidate features are available and the reported
run selects 20. Random Forest achieved 99.8846% accuracy and 90.5206% macro F1;
Decision Tree achieved 99.7939% accuracy and 91.5106% macro F1. Macro
one-vs-rest ROC-AUC was 99.2248% for Random Forest and 95.4296% for Decision
Tree. The held-out U2R support is only 13 records, and its F1 was 57.14% for
Random Forest and 64.00% for Decision Tree. These results illustrate why
class-wise measures and support counts matter alongside overall accuracy.

The React dashboard displays dataset summaries, class distribution, model
comparisons, feature rankings, a confusion matrix, a classification report,
CSV validation, predictions, SQLite-backed prediction history, and separate
live-monitoring and Offline CSV Test Mode controls. FastAPI provides the API
and Swagger UI. The capture path is host-dependent and was not verified during
this review; this prototype is for local academic demonstration, not
production security.

## 1. Introduction

Computer networks produce large numbers of connection events, making manual
review impractical. Intrusion detection attempts to identify records whose
observed characteristics correspond to normal activity or known attack
families. Supervised learning can classify labeled examples, while feature
selection can reduce the input representation and make important signals
easier to inspect.

This project uses the KDD Cup 1999 benchmark to demonstrate that workflow
end-to-end: data validation, cleaning, preprocessing, feature selection,
classifier training, held-out evaluation, API-based inference, persistence,
and visualization. Its dashboard is an analysis interface for labeled
connection records; it is not a network sensor.

## 2. Problem statement

Given a labeled KDD-format connection record, classify it as Normal, DoS,
Probe, R2L, or U2R. The system must prepare the dataset consistently, avoid
fitting preprocessing or feature selection on held-out examples, compare
multiple models with meaningful multiclass metrics, and communicate the
results through usable APIs and a dashboard.

The problem also includes handling invalid inputs clearly, retaining prediction
history for demonstration, and documenting the limitations that arise from a
historical, imbalanced benchmark.

## 3. Objectives

1. Load and validate a checksum-verified KDD Cup 1999 10% CSV.
2. Clean labels and values, map attacks to five categories, and remove exact
   duplicate labeled records.
3. Impute and encode mixed numeric/categorical fields using training-fitted
   preprocessing.
4. Score and aggregate features using five selection methods and choose a
   compact candidate set.
5. Train Random Forest and Decision Tree classifiers and report held-out
   multiclass metrics.
6. Expose dataset inspection, training, model summary, prediction, and history
   through FastAPI and Swagger.
7. Visualize API-returned statistics and measured model outputs in React.
8. Upload and validate a separate KDD-format CSV from the dashboard before
   training from it.
9. Preserve model metadata and prediction history in SQLite and serialized
   fitted model bundles locally.

## 4. Existing and proposed systems

### Existing/manual approach

- Inspecting CSV files manually is error-prone and makes preprocessing
  inconsistent.
- Single accuracy values hide rare-class performance and class imbalance.
- Reproducing model settings, feature selection, or train/test results by hand
  is difficult.
- Predictions and evaluation results are not conveniently available through
  one interface.

### Proposed system

- Validates the KDD schema and labels before analysis.
- Provides a deterministic train/test workflow with preprocessing and feature
  selection fitted on training data.
- Compares two scikit-learn classifiers on the same held-out split.
- Reports aggregate and per-category metrics, confusion matrices, and feature
  rankings.
- Offers dataset inspection and inference APIs, with Swagger UI.
- Provides a React dashboard and local SQLite prediction history.

## 5. System architecture

The full component diagram and data-flow description are in
[SYSTEM_ARCHITECTURE.md](./SYSTEM_ARCHITECTURE.md). In brief:

```mermaid
flowchart LR
    Browser[React dashboard] --> Vite[Vite dev server and API proxy]
    Swagger[Swagger UI] --> API[FastAPI]
    Vite --> API
    API --> CSV[Verified KDD CSV]
    CSV --> Clean[Validation, label mapping, duplicate removal]
    Clean --> Split[Stratified 75/25 split]
    Split --> Prep[Train-fitted imputation, scaling, one-hot encoding]
    Prep --> Select[Five feature selectors and score aggregation]
    Select --> RF[Random Forest]
    Select --> DT[Decision Tree]
    RF --> Metrics[Held-out evaluation]
    DT --> Metrics
    Metrics --> SQLite[(SQLite metadata)]
    Metrics --> Models[Joblib model bundles]
    API --> Predict[Validated saved-model prediction]
    Predict --> SQLite
    SQLite --> API
    API --> Browser
```

### Main components

| Component | Role |
|---|---|
| React 18 | Interactive dashboard and prediction form |
| Vite | Frontend development server, production bundler, local API proxy |
| Tailwind CSS | Dashboard styling and responsive layout |
| Recharts | Class distribution, traffic mix, and feature-score charts |
| FastAPI / Pydantic | API routes, request validation, generated OpenAPI/Swagger |
| pandas / NumPy | CSV parsing, cleaning, labels, and tabular features |
| scikit-learn | Splitting, preprocessing, feature selection, classifiers, metrics |
| SQLAlchemy / SQLite | Model-run and prediction-history persistence |
| Joblib | Local serialization of fitted preprocessing and classifier bundles |

### Data-flow diagram

```mermaid
flowchart TD
    CSV[Configured or uploaded labeled CSV] --> Validate[Schema and label validation]
    Validate --> Clean[Normalize labels and remove exact duplicates]
    Clean --> Split[Stratified 75/25 split when feasible]
    Split --> Fit[Fit imputation, scaling, and encoding on training rows]
    Fit --> Select[Five training-only feature-selection methods]
    Select --> Models[Random Forest and Decision Tree]
    Models --> Evaluate[Held-out metrics, ROC-AUC, reports, confusion matrices]
    Evaluate --> Persist[SQLite model metadata and Joblib bundles]
    Record[41-field prediction record] --> Infer[Saved preprocessing and classifier]
    Persist --> Infer
    Infer --> History[SQLite prediction history]
    Evaluate --> Dashboard[Dashboard visualizations]
    History --> Dashboard
```

### Use-case diagram

```mermaid
flowchart LR
    Evaluator[Student / evaluator]
    Dataset((Inspect local dataset))
    Upload((Upload and validate CSV))
    Train((Train and evaluate classifiers))
    Compare((Compare metrics and confusion matrices))
    Predict((Predict traffic category))
    History((Review prediction history))
    API((Explore endpoints in Swagger))
    Evaluator --- Dataset
    Evaluator --- Upload
    Evaluator --- Train
    Evaluator --- Compare
    Evaluator --- Predict
    Evaluator --- History
    Evaluator --- API
```

### System requirements

| Requirement | Project setting |
|---|---|
| Operating system | Windows 11 PowerShell setup is documented |
| Python | Python 3.10; dependencies pinned in `backend/requirements.txt` |
| Frontend runtime | Node.js and npm; dependencies pinned in `frontend/package.json` |
| Database | Local SQLite; no external database service |
| Browser | Modern browser with JavaScript enabled |
| Network access | Required for dataset download and package installation; runtime is local |
| Hardware | Full preprocessing and training are CPU/memory intensive; no formal minimum benchmark is claimed |

Apache Spark and Spark MLlib are not used in this implementation.

## 6. Methodology and workflow

1. **Dataset selection:** Use the configured local CSV. The application
   prefers the official KDD 10% file if present; a separate 20-row synthetic
   fixture remains for testing and is not benchmark data.
2. **Provenance:** The official dataset manifest is checked against pinned
   SHA-256 values.
3. **Validation and cleaning:** Check the 41 feature columns and label,
   normalize labels, reject unknown attacks, map attack names to five
   categories, count invalid/missing values, and remove exact duplicate
   labeled rows.
4. **Split:** Create a deterministic stratified 75/25 train/test split when
   class support permits.
5. **Preprocessing:** Fit median imputation and numeric scaling, plus
   categorical imputation and one-hot encoding, on training rows only.
6. **Feature scoring:** Calculate Information Gain, Chi-Square, Mutual
   Information, RFE (Logistic Regression estimator), and Random Forest
   importance on training data only.
7. **Aggregation:** Min-max normalize each method's feature scores and use
   their equal-weighted mean to rank candidates. The verified run selected
   the top 20 from 117 encoded candidates.
8. **Training:** Fit a 100-tree Random Forest on a class-preserving sample of
   at most 100,000 training rows and a balanced Decision Tree on all training
   rows.
9. **Evaluation:** Evaluate both models on the same untouched test partition,
   recording accuracy, weighted and macro metrics, class-wise reports,
   one-vs-rest ROC-AUC when defined, and five-class confusion matrices.
10. **Persistence and inference:** Store model metadata in SQLite, serialize
    fitted pipelines and models under `backend/models`, validate prediction
    records, and save inference inputs/results to local SQLite history.
11. **Presentation:** The frontend fetches dataset, model, and history data
    from the API; charts and result panels display API response values.

## 7. Dataset description

The project uses the **KDD Cup 1999 10%** labeled connection dataset. Each
record has 41 original connection features and a label. The three categorical
fields are `protocol_type`, `service`, and `flag`; the remaining original
features are numeric. Compatible records with a final `difficulty` value are
accepted by the cleaner and that field is excluded from model features.

### Verified dataset snapshot

| Measure | Observed value |
|---|---:|
| Raw rows | 494,021 |
| Original traffic features | 41 |
| Exact duplicate labeled rows removed | 348,435 |
| Rows after cleaning | 145,586 |
| Encoded feature candidates | 117 |
| Selected model features | 20 |
| Train / test rows | 109,189 / 36,397 |

### Class distribution after cleaning

| Category | Records | Approximate share |
|---|---:|---:|
| Normal | 87,832 | 60.33% |
| DoS | 54,572 | 37.48% |
| Probe | 2,131 | 1.46% |
| R2L | 999 | 0.69% |
| U2R | 52 | 0.04% |

The rare U2R class has only 13 examples in the held-out test split. Its metrics
are therefore highly uncertain. KDD Cup 1999 is also historical and is not a
representative sample of today's traffic, protocols, or attack behavior.

## 8. Algorithms used

### Feature selection methods

- **Information Gain:** mutual information between the label and quantile
  discretized feature values.
- **Chi-Square:** target association scores with nonnegative numeric scaling
  and one-hot encoded categories.
- **Mutual Information:** `mutual_info_classif` over the encoded training
  matrix.
- **Recursive Feature Elimination:** Logistic Regression estimator; inverse
  elimination rank is used as the feature score.
- **Random Forest importance:** impurity-based importance from a seeded,
  class-preserving training-only sample.

Each method's scores are min-max normalized; the HSBFE candidate score is the
equal-weighted mean. Feature selectors use training rows only.

### Random Forest classifier

An ensemble of 100 decision trees (`random_state=42`) with
`balanced_subsample` class weights. To bound training cost on this dataset,
the final classifier fits at most 100,000 class-preserving training examples.
Evaluation still uses the entire held-out test partition.

### Decision Tree classifier

A decision tree (`random_state=42`) with balanced class weights, fitted on the
full training partition. It uses the same selected features and held-out test
partition as Random Forest.

### Evaluation measures

- **Accuracy:** fraction of test records classified correctly.
- **Precision:** correctness among records predicted as a given class.
- **Recall:** fraction of a class's actual records found by the model.
- **F1-score:** harmonic mean of precision and recall.
- **Weighted averages:** class metrics weighted by support; dominated by
  larger classes in imbalanced data.
- **Macro F1:** unweighted mean of class F1 scores, exposing rare-class
  weaknesses.
- **ROC-AUC (one-vs-rest):** area under each class-versus-rest ROC curve.
  Class and macro values are reported when the held-out labels support the
  calculation; undefined scores are represented as unavailable.
- **Confusion matrix:** actual categories by rows and predicted categories by
  columns in fixed order Normal, DoS, Probe, R2L, U2R.

## 9. Implementation details

### Backend API

| Method and route | Purpose |
|---|---|
| `GET /api/health` | Service health JSON |
| `GET /api/datasets/local` | Dataset provenance, counts, cleaning report, preview, example |
| `POST /api/datasets/inspect` | Validate and inspect a labeled CSV upload |
| `POST /api/datasets/split-check` | Validate an upload and report split dimensions |
| `POST /api/models/train` | Train models from a labeled CSV upload |
| `POST /api/models/train-existing` | Train from configured local dataset |
| `GET /api/models` | Recent saved model runs |
| `GET /api/models/{model_id}` | Saved metrics, selected features, training metadata |
| `POST /api/models/predict` | Predict from one or more complete KDD records |
| `GET /api/models/predictions/history` | Retrieve recent persisted predictions |

Swagger UI is at `/docs`; OpenAPI JSON is at `/openapi.json`. The dashboard
uses `/api/datasets/local` for dataset statistics; there is no separate
`/api/datasets/stats` route.

Uploads require a `.csv` extension and are capped at 100 MiB. Prediction
requests accept 1–100 records. Each record must provide exactly the 41
features. Invalid, missing, duplicate-normalized, and unexpected fields are
rejected; numeric values must be finite scalar numbers or supported missing
markers. Categoricals must be strings or missing.

### Frontend

The React dashboard displays dataset size and provenance, mapped class counts,
selected features, selected model identity, model comparison, feature rankings,
confusion matrix, classification report, CSV upload and validation, a
prediction console, prediction result/confidence, and recent SQLite history.
Recharts visualizes class distribution, classifier comparison, feature
rankings, and class share. The Vite development server proxies `/api` requests
to FastAPI on localhost.

### Persistence

Model-run metadata and prediction history are stored in local SQLite. Fitted
preprocessors and classifiers are saved as Joblib artifacts under
`backend/models`. Raw CSV uploads are processed in memory; submitted prediction
records and results are intentionally retained in SQLite for history.

## 10. Results and discussion

The metrics below match the generated evaluation package for the full
36,397-record held-out test partition. That package identifies model
`1d22d657a91d49f0a34f34b10f8760ae`; the earlier test report cites
`1abc5150580147b38cbb32ee701ce297`. Both artifact files were found, but the
current SQLite run ordering could not be verified because the live API timed
out and a read-only database query was unavailable. The inconsistency is
provenance drift between two distinct saved runs, not a numerical metric
mismatch: both IDs were found as artifact files and the reported metrics
match, but identical metrics do not establish which run is latest. The IDs
therefore identify different recorded runs, not a confirmed latest run. The matching metrics do
not prove which run is latest; do not present either ID as the current latest
until `model_runs` is checked. Numeric evaluation detail is in
[metrics.json](./evaluation/metrics.json).

### Overall held-out metrics

| Model | Accuracy | Weighted precision | Weighted recall | Weighted F1 | Macro F1 | Macro ROC-AUC (OvR) |
|---|---:|---:|---:|---:|---:|---:|
| Random Forest | 99.8846% | 99.8808% | 99.8846% | 99.8811% | 90.5206% | 99.2248% |
| Decision Tree | 99.7939% | 99.7929% | 99.7939% | 99.7933% | 91.5106% | 95.4296% |

### Class-wise test metrics

| Model | Category | Precision | Recall | F1 | ROC-AUC OvR | Support |
|---|---|---:|---:|---:|---:|---:|
| Random Forest | Normal | 99.8590% | 99.9636% | 99.9112% | 100.0000% | 21,958 |
| Random Forest | DoS | 99.9780% | 99.9560% | 99.9670% | 100.0000% | 13,643 |
| Random Forest | Probe | 99.4329% | 98.6867% | 99.0584% | 100.0000% | 533 |
| Random Forest | R2L | 98.7448% | 94.4000% | 96.5235% | 99.9900% | 250 |
| Random Forest | U2R | 75.0000% | 46.1538% | 57.1429% | 96.1300% | 13 |
| Decision Tree | Normal | 99.8543% | 99.8497% | 99.8520% | 99.8100% | 21,958 |
| Decision Tree | DoS | 99.8462% | 99.9047% | 99.8754% | 99.9100% | 13,643 |
| Decision Tree | Probe | 98.6692% | 97.3734% | 98.0170% | 98.6800% | 533 |
| Decision Tree | R2L | 95.6175% | 96.0000% | 95.8084% | 97.9800% | 250 |
| Decision Tree | U2R | 66.6667% | 61.5385% | 64.0000% | 80.7600% | 13 |

The weighted accuracy and F1 are high because Normal and DoS make up nearly
98% of the cleaned set. Macro F1 is lower and reveals weakness on low-support
classes, especially U2R. Decision Tree's macro F1 is higher on this split,
while Random Forest has higher weighted accuracy/F1. Neither single split nor
these examples establish generalization to contemporary network traffic.

### Confusion matrices

Rows are actual classes; columns are predicted classes, in the order Normal,
DoS, Probe, R2L, U2R.

**Random Forest**

| Actual \ Predicted | Normal | DoS | Probe | R2L | U2R |
|---|---:|---:|---:|---:|---:|
| Normal | 21,950 | 1 | 2 | 3 | 2 |
| DoS | 5 | 13,637 | 1 | 0 | 0 |
| Probe | 6 | 1 | 526 | 0 | 0 |
| R2L | 13 | 1 | 0 | 236 | 0 |
| U2R | 7 | 0 | 0 | 0 | 6 |

**Decision Tree**

| Actual \ Predicted | Normal | DoS | Probe | R2L | U2R |
|---|---:|---:|---:|---:|---:|
| Normal | 21,925 | 13 | 5 | 11 | 4 |
| DoS | 11 | 13,630 | 2 | 0 | 0 |
| Probe | 8 | 6 | 519 | 0 | 0 |
| R2L | 8 | 2 | 0 | 240 | 0 |
| U2R | 5 | 0 | 0 | 0 | 8 |

Vector charts and rendered confusion matrices are also available:

- [Overall model metric comparison](./evaluation/model_comparison.svg)
- [Per-class F1 comparison](./evaluation/class_f1_comparison.svg)
- [Per-class ROC-AUC comparison](./evaluation/roc_auc_comparison.svg)
- [Random Forest confusion matrix](./evaluation/confusion_matrix_random_forest.svg)
- [Decision Tree confusion matrix](./evaluation/confusion_matrix_decision_tree.svg)

### Fit and data-leakage notes

The recorded train accuracy was 99.9990% for Random Forest (100,000 sampled
fit rows) and 99.9991% for Decision Tree (109,189 fit rows); corresponding
test accuracies were 99.8846% and 99.7939%. These modest train/test accuracy
gaps are only a basic diagnostic, not cross-validation. Preprocessing and
feature selection are fit using training records only. Exact duplicate
labeled rows are removed before splitting. The generated evaluation check
found zero exact feature-row overlaps across the split; this does not detect
all temporal or behavioral correlations.

## 11. Application screenshots

The dashboard screenshot was captured from the running local application on
13 November 2026 using the integrated browser. For an updated capture, start
the app with the commands below and capture the browser window at
`http://127.0.0.1:5173/`. Use the live dashboard for the application view and
the generated SVG files above for evaluation visualizations.

**Dashboard view (captured during this verification):**

![HSBFE dashboard showing real dataset summary and model state](./screenshots/dashboard.png)

**Narrow-screen dashboard layout:**

![Responsive mobile dashboard](./screenshots/dashboard_mobile.png)

**Model performance and class-wise evaluation:**

![Held-out metric comparison](./evaluation/model_comparison.svg)

![Per-class ROC-AUC comparison](./evaluation/roc_auc_comparison.svg)

**Five-class confusion matrices:**

![Random Forest confusion matrix](./evaluation/confusion_matrix_random_forest.svg)

![Decision Tree confusion matrix](./evaluation/confusion_matrix_decision_tree.svg)

The dashboard view shows a verified cleaned dataset count of 145,586, five
traffic categories, 20 selected features, and a saved model state. The browser
also verified CSV validation, classifier comparison, dashboard charts,
classification reporting, the prediction console, and history. Screenshots
are presentation aids; API and evaluation JSON remain the sources of truth for
measured values.

## 12. Limitations and future enhancements

### Advantages

- One repeatable workflow covers CSV validation, preprocessing, feature
  selection, model training, held-out evaluation, and inference.
- Preprocessing and feature selection are fitted on training rows only, and the
  saved artifacts reuse the same transformations for predictions.
- The dashboard presents class distribution, side-by-side classifier metrics,
  class-wise results, confusion matrices, and feature rankings rather than
  hiding minority-class behavior behind accuracy alone.
- CSV validation, explicit API errors, local model persistence, and
  SQLite-backed prediction history support a reproducible local demonstration.

### Current limitations

- KDD Cup 1999 is historical, imbalanced, and not representative of current
  networks.
- U2R has only 52 cleaned records and 13 test records, so its score has high
  uncertainty.
- Evaluation uses one deterministic holdout, not repeated cross-validation or
  an independent modern dataset.
- The application has a separate optional passive Scapy monitoring path, but
  live packet capture has not been verified on this host. Offline CSV Test
  Mode analyzes labeled rows and is not live monitoring.
- Apache Spark and Spark MLlib are not implemented; models use scikit-learn.
- There is no authentication or authorization. The service is intended for
  loopback-only academic demonstration.
- Prediction feature records and outputs are stored locally in SQLite.
- Model bundles and database are local files and require filesystem protection.

### Future enhancements

1. Evaluate on newer public datasets and a separate time-based test set.
2. Improve rare-class treatment with additional validated data, calibrated
   sampling, and class-specific threshold analysis.
3. Repeat stratified or grouped cross-validation and report confidence
   intervals.
4. Verify the existing passive capture subsystem with explicit authorization,
   safe capture controls, a working Npcap/libpcap provider, observed packets,
   and a separately validated feature-extraction pipeline.
5. Add Spark MLlib only if the project needs distributed processing and the
   implementation can be tested against the same validation protocol.
6. For deployment beyond localhost, add server-side authentication,
   authorization, TLS, audit controls, retention limits, and secure secret
   management.
7. Add dashboard export and accessible downloadable evaluation reports.

## 13. Conclusion

The project demonstrates the evaluated offline IDS classification pipeline on
verified KDD Cup 1999 data. It combines training-only feature selection,
Random Forest and Decision Tree classifiers, held-out multiclass evaluation,
validated FastAPI prediction endpoints, local persistence, and an interactive
React dashboard. An optional passive capture path is present, but successful
live capture was not verified during this review. The evaluation shows why
class-wise analysis is necessary: headline weighted scores obscure uncertainty
and lower performance on the rare U2R class. The result is suitable for
academic demonstration when its data, evaluation, model-ID provenance, and
capture limitations are clearly stated.

## 14. References

1. UCI KDD Archive, **KDD Cup 1999 Data**, dataset distribution and
   documentation. <http://kdd.ics.uci.edu/databases/kddcup99/kddcup99.html>
2. W. Lee and S. J. Stolfo (2000), “A Framework for Constructing Features and
   Models for Intrusion Detection Systems,” *ACM Transactions on Information
   and System Security*, 3(4), 227–261.
   <https://doi.org/10.1145/382912.382914>
3. F. Pedregosa et al. (2011), “Scikit-learn: Machine Learning in Python,”
   *Journal of Machine Learning Research*, 12, 2825–2830.
   <https://jmlr.org/papers/v12/pedregosa11a.html>
4. T. M. Mitchell (1997), *Machine Learning*, McGraw-Hill. Background for
   supervised classification and information-theoretic feature relevance.
5. FastAPI documentation, <https://fastapi.tiangolo.com/>
6. React documentation, <https://react.dev/>
7. Vite documentation, <https://vite.dev/guide/>
8. Recharts documentation, <https://recharts.org/>
9. SQLAlchemy documentation, <https://docs.sqlalchemy.org/>
10. SQLite documentation, <https://www.sqlite.org/docs.html>

Implementation-specific metrics and class supports in this report were
generated from the saved project model and local verified dataset; references
provide background and software documentation, not the source of the reported
performance numbers.
