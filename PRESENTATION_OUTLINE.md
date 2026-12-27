# B.Tech Project Presentation Outline

**Project:** Hybrid Statistical Behavioral Feature Extraction for Intrusion Detection  
**Suggested duration:** 12–15 minutes, plus questions  
**Project scope:** KDD Cup 1999 classification with a separate optional passive-capture prototype; live capture is host-dependent and not verified here

## Slide 1 — Title

- HSBE / HSBFE Intrusion Detection System
- Student name, roll number, department, institution, guide, academic year
- Technology summary: React, FastAPI, scikit-learn, SQLite

## Slide 2 — Problem introduction

- Networks generate connection records at a scale that is difficult to inspect
  manually.
- Explain the goal: classify a labeled connection record into Normal, DoS,
  Probe, R2L, or U2R.
- Explicitly distinguish offline record classification from live network
  monitoring.
- Keep **Offline CSV Test Mode** separate from packet capture; do not count
  labeled CSV rows as observed network traffic.

## Slide 3 — Motivation

- Provide repeatable preprocessing and evaluation instead of manual analysis.
- Compare models using more than accuracy.
- Make dataset composition, rare classes, and model behavior visible to an
  evaluator.

## Slide 4 — Problem statement and objectives

- Validate KDD-format labeled records.
- Prepare mixed numeric and categorical features.
- Apply five training-only feature-selection methods.
- Train and compare Random Forest and Decision Tree.
- Expose measured results and prediction history in a dashboard.

## Slide 5 — Existing system vs proposed system

| Manual/basic approach | Proposed project |
|---|---|
| Manual CSV inspection | Schema validation and cleaning report |
| Single score | Weighted and macro metrics plus class-wise report |
| No unified interface | FastAPI endpoints and React dashboard |
| No stored inference trail | Local SQLite prediction history |

## Slide 6 — Architecture

- Show [system architecture](./SYSTEM_ARCHITECTURE.md).
- Point out the data-flow and use-case diagrams.
- Frontend calls FastAPI through Vite's `/api` proxy.
- FastAPI reads the configured KDD CSV, trains and evaluates models.
- SQLite stores metadata/history; Joblib stores fitted model bundles.
- Swagger UI exposes and documents the API.

## Slide 7 — Dataset

- KDD Cup 1999 10% archive; checksum verified.
- 494,021 raw rows, 41 input features, one label.
- 348,435 exact duplicate labeled records removed; 145,586 remain.
- Cleaned category counts:
  - Normal: 87,832
  - DoS: 54,572
  - Probe: 2,131
  - R2L: 999
  - U2R: 52
- Stress that the dataset is old and class distribution is highly imbalanced.

## Slide 8 — Methodology and workflow

1. Validate columns and labels.
2. Normalize labels, map attack families, count invalid/missing values, remove
   exact duplicate labeled rows.
3. Split 75/25 using stratification when feasible.
4. Fit imputation, scaling, and one-hot encoding on training data.
5. Score features with five selectors and aggregate normalized scores.
6. Train classifiers, evaluate on held-out records, save metadata/artifacts.
7. Predict through API and store results in SQLite.

## Slide 9 — Feature-selection algorithms

- Information Gain (mutual information over discretized inputs)
- Chi-Square
- Mutual Information
- Recursive Feature Elimination with Logistic Regression
- Random Forest importance
- Scores are min-max normalized and equally weighted; top 20 of 117 encoded
  candidates in the verified run.
- Clarify selectors use training data only.

## Slide 10 — Classification algorithms

- Random Forest: 100 trees, balanced subsample weights, up to 100,000
  class-preserving training examples.
- Decision Tree: balanced class weights, full training split.
- Both use the same selected columns and held-out partition.

## Slide 11 — Evaluation design

- Accuracy, weighted precision, recall and F1.
- Macro F1 and per-class precision/recall/F1.
- Confusion matrix uses rows=actual and columns=predicted.
- Report one-vs-rest macro and per-class ROC-AUC only where the test support
  makes it defined.
- One deterministic stratified 75/25 split; not cross-validation.
- Mention support counts and class imbalance before presenting headline scores.

## Slide 12 — Actual results

Use the numeric table and figures from
[the generated evaluation package](./evaluation/README.md):

| Model | Accuracy | Weighted F1 | Macro F1 | Macro ROC-AUC (OvR) |
|---|---:|---:|---:|---:|
| Random Forest | 99.8846% | 99.8811% | 90.5206% | 99.2248% |
| Decision Tree | 99.7939% | 99.7933% | 91.5106% | 95.4296% |

- Random Forest U2R F1: 57.14% (13 test records).
- Decision Tree U2R F1: 64.00% (13 test records).
- Explain why high weighted metrics do not imply equally strong U2R detection.

## Slide 13 — Dashboard and API

- Show dataset/provenance cards and class-distribution chart.
- Show CSV upload validation and the resulting cleaned class counts/split.
- Show classifier comparison, held-out metrics, feature rankings, confusion
  matrix, and per-class precision/recall/F1/ROC-AUC report.
- Show the JSON prediction form/result and saved history.
- Swagger at `http://127.0.0.1:8000/docs`; dashboard at
  `http://127.0.0.1:5173/`.

## Slide 14 — Live demonstration steps

1. Start backend and frontend using the commands in the README or VS Code
   tasks.
2. Open dashboard and show the verified KDD provenance and 145,586 cleaned
   rows.
3. Show the five category distribution and existing saved model.
4. Choose a labeled CSV, validate its schema and split, then train it if time
   permits; explain that the local dataset overview stays tied to the local CSV.
5. Compare Random Forest and Decision Tree metrics, ROC-AUC, per-class results,
   and confusion matrices.
6. Submit the prefilled full KDD connection record.
7. Show the returned class, Normal/Attack result, and probabilities.
8. Show that the prediction is saved in history.
9. Open `/docs` and point to health, dataset inspect/split-check, training, prediction, and
   history endpoints.
10. If asked, explain that the bundled 20-row fixture is synthetic and is not
   used to report benchmark performance.
11. Show Live Monitoring as successful only if a real authorized capture
   session starts and the packet counter increases. Otherwise present the
   error and demonstrate **Offline CSV Test Mode** without claiming live
   monitoring.

## Slide 15 — Limitations and future scope

- KDD Cup 1999 is historical and imbalanced.
- U2R has only 13 held-out examples.
- One deterministic holdout; no independent contemporary dataset or repeated
  cross-validation.
- Live capture is implemented as an optional Scapy path but has not been
  verified on this host; Offline CSV Test Mode is separate and is not live
  monitoring.
- No Spark MLlib implementation.
- No authentication; localhost-only academic use.
- Future: newer datasets, broader validation, rare-class study, and separately
  scoped secure streaming pipeline.

## Slide 16 — Conclusion and questions

- Summarize the evaluated offline KDD workflow and measured result; disclose
  that real packet capture was not verified on this host.
- Emphasize class-wise limitations and transparent reporting.
- Invite questions.

## Presenter checklist

- Verify both servers start and keep their terminals open.
- Confirm the genuine dataset manifest is present and the dashboard identifies
  the official file.
- Avoid claiming performance on modern traffic, real-time capture, or Spark.
- Use the class-wise table and support counts when discussing performance.
- Do not use the synthetic fixture for benchmark scores.
- Keep Swagger and dashboard tabs open before the presentation.

## Setup commands (Windows PowerShell)

Backend, from the project root:

```powershell
.\backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir .\backend --host 127.0.0.1 --port 8000
```

Frontend, in a second terminal:

```powershell
cd .\frontend
npm run dev -- --host 127.0.0.1
```
