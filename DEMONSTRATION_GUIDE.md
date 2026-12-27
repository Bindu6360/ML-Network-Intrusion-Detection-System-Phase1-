# Final-Year Project Demonstration Guide

## 1. Prepare the local environment

From PowerShell at the project root:

```powershell
cd "D:\5th sem\Myprojects\Intrusion detection"
.\backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir .\backend --host 127.0.0.1 --port 8000
```

In a second PowerShell terminal:

```powershell
cd "D:\5th sem\Myprojects\Intrusion detection\frontend"
npm run dev -- --host 127.0.0.1
```

Keep both terminals open. The services bind to loopback only. Open
`http://127.0.0.1:5173/`; Swagger is at `http://127.0.0.1:8000/docs`.

If dependencies are not installed yet, follow the setup section in the
[project README](../README.md). If the genuine KDD dataset is absent, use the
documented downloader. Do not use the preserved synthetic fixture as benchmark
data.

## 2. Dashboard demonstration order

1. Show the dataset provenance badge and cleaned record/feature counts.
2. Explain the five-category class distribution and the large Normal/DoS vs
   minority-class imbalance.
3. Show the data-cleaning summary and the held-out split information.
4. Use **Train & evaluate** to train from the configured local dataset, or
   select a CSV below to demonstrate upload validation.
5. For upload: choose a labeled KDD CSV, click **Validate dataset**, and show
   the cleaned category counts and train/test split. A failed schema or label
   check displays the API validation detail; training remains disabled until
   validation succeeds.
6. Click **Train uploaded CSV** to train and compare classifiers using that
   uploaded file. The local-dataset overview is intentionally separate from
   uploaded-model results.
7. Compare Random Forest and Decision Tree in the model-comparison chart.
   Discuss accuracy, weighted and macro metrics, one-vs-rest ROC-AUC, support,
   and per-class U2R performance together.
8. Show the five-class confusion matrix and classification report.
9. Show the aggregated feature-score visualization and clarify that scores
   combine the five documented selectors.
10. Use the prefilled full 41-feature record in the prediction console. Switch
    the classifier and submit; point out the category, Normal/Attack result,
    and class probabilities.
11. Show the prediction-history panel and explain that submitted records and
    results are retained in the local SQLite database.
12. Open `/docs` and point to health, local dataset, upload inspect/split-check,
    training, prediction, and history routes.
13. In **Live Monitoring**, show the capture readiness message and status.
    Claim live capture only if starting the monitor succeeds and the packet
    counter increases from real traffic on an authorized interface. If Scapy,
    Npcap, permissions, or the interface prevent capture, show the error and
    use **Offline CSV Test Mode** as a separate labeled-data test.

## 3. Expected behavior and safeguards

- Offline CSV rows are labeled test data, not captured packets. The optional
  Scapy path is host-dependent and has not been verified in this workspace;
  do not describe live capture as working unless real packets are observed.
- Uploads must be `.csv`, no larger than 100 MiB, and must satisfy the
  labeled KDD schema. Upload training rejects the bundled
  `kdd_phase1_sample.csv` fixture; the dashboard disables training for that
  named synthetic fixture and displays a warning.
- An upload's scores belong to that uploaded model and its held-out split. The
  local dataset overview continues to describe the configured local CSV.
- One-vs-rest ROC-AUC is unavailable for any class lacking either positive or
  negative examples in the test partition; the UI shows `--` for that class.
- Results come from the evaluated data and saved model. Never replace them with
  hand-entered demonstration values.
- Prediction records are stored locally; avoid entering sensitive network
  information.
- Keep both servers on `127.0.0.1`; this application has no authentication and
  is intended for supervised local demonstration.

## 4. Viva and slide materials

- [30 viva questions and answers](./VIVA_QUESTIONS.md)
- [Presentation outline](./PRESENTATION_OUTLINE.md)
- [Project report and measured evaluation](./FINAL_YEAR_PROJECT_REPORT.md)
- [System, data-flow, and use-case diagrams](./SYSTEM_ARCHITECTURE.md)
