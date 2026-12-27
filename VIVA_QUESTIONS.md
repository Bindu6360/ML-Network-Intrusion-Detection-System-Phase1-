# HSBFE Intrusion Detection System — Viva Questions and Answers

These answers describe the implementation in this workspace. They do not
claim verified live packet capture, Spark MLlib, or performance beyond the
measured KDD Cup 1999 holdout.

1. **What problem does the project address?**  
   It classifies labeled KDD-style network connection records as Normal, DoS,
   Probe, R2L, or U2R and exposes the workflow through a dashboard and API.

2. **What does HSBFE mean in this project?**  
   Hybrid Statistical Behavioral Feature Extraction. Here, it describes a
   training-only aggregate of five feature-scoring methods over the standard
   KDD connection features and their encoded forms; it is not a separate
   packet-capture engine.

3. **Which dataset is used?**  
   The checksum-verified KDD Cup 1999 10% dataset. The workspace also preserves
   a separate 20-row synthetic fixture for preprocessing tests.

4. **How many rows and features were used in the reported run?**  
   The source has 494,021 raw records and 41 input features. Removing
   348,435 exact duplicate labeled records leaves 145,586 records.

5. **What are the five output categories?**  
   Normal, Denial of Service (DoS), Probe, Remote-to-Local (R2L), and
   User-to-Root (U2R).

6. **Why map individual attack names into groups?**  
   The KDD label column contains many attack names. The project groups known
   labels into the five requested categories so multiclass evaluation has a
   consistent, understandable target.

7. **How are duplicate rows handled?**  
   Exact duplicate labeled records are removed and counted before splitting.
   The evaluation also checks exact feature-row overlap across train and test.

8. **How are missing numeric values handled?**  
   Invalid or missing numeric values are counted during cleaning, then median
   imputation is fitted on training data and reused for test and prediction
   records.

9. **How are categorical features handled?**  
   Missing categorical values are normalized to an unknown category and
   categorical fields are one-hot encoded by the training-fitted preprocessor.

10. **Why split data into training and testing partitions?**  
    The model learns from the training partition; the untouched test partition
    provides a held-out estimate of performance for that deterministic split.

11. **How is the split made?**  
    A deterministic 75/25 split with random seed 42. Stratification is used
    when class counts and partition sizes allow it.

12. **How is data leakage avoided?**  
    Imputation, scaling, one-hot encoding, and all feature selection are fitted
    or scored using training rows only. Test rows are reserved for evaluation.

13. **Which feature-selection methods are implemented?**  
    Information Gain, Chi-Square, Mutual Information, Recursive Feature
    Elimination (RFE), and Random Forest feature importance.

14. **What is Information Gain here?**  
    It is implemented as mutual information between the label and
    quantile-discretized feature values, calculated using training data.

15. **Why does Chi-Square use a separate numeric transform?**  
    Chi-Square feature scoring expects nonnegative inputs. Its separate
    training-fitted transform min-max scales numeric columns and one-hot
    encodes categorical columns.

16. **How is RFE implemented?**  
    Recursive Feature Elimination uses Logistic Regression as its estimator;
    inverse elimination rank contributes to the aggregated feature score.

17. **How are selector scores combined?**  
    Each method's scores are min-max normalized and combined as an equal-weight
    mean. The current verified run selects 20 from 117 encoded candidates.

18. **Which classifiers are compared?**  
    A 100-tree Random Forest and a Decision Tree, both from scikit-learn and
    both using the same selected features and held-out test partition.

19. **How is class imbalance addressed?**  
    Class weights are enabled for both models, Random Forest and selector
    samples preserve rare classes when feasible, and macro/per-class metrics
    are reported alongside weighted metrics. These measures do not create more
    rare-class evidence.

20. **Why is accuracy insufficient?**  
    Accuracy can be dominated by frequent Normal and DoS records. Macro F1,
    per-class precision/recall/F1, support counts, and the confusion matrix
    reveal performance on the less frequent classes.

21. **What is ROC-AUC in the dashboard?**  
    The evaluation reports one-vs-rest ROC-AUC for each class when the test
    split has both positive and negative examples, and macro-averages the
    available class scores. Undefined class scores are shown as unavailable.

22. **What were the actual overall results?**  
    On the recorded holdout, Random Forest accuracy was 0.998846 and macro F1
    was 0.905206; Decision Tree accuracy was 0.997939 and macro F1 was
    0.915106. See `docs/evaluation/metrics.json` for the generated ROC-AUC and
    complete class-level results.

23. **Which category is least certain?**  
    U2R has only 52 cleaned records and 13 test examples. Its measured F1 is
    0.5714 for Random Forest and 0.6400 for Decision Tree, so those estimates
    are highly uncertain.

24. **What is the backend architecture?**  
    FastAPI exposes dataset, training, model, prediction, history, and health
    routes, with Swagger UI and OpenAPI documentation.

25. **What is the frontend architecture?**  
    React with Vite and Tailwind CSS renders API-backed dataset, performance,
    feature-score, confusion-matrix, upload, prediction, and history views.
    Recharts displays the charts.

26. **What is stored in SQLite and what is stored in Joblib?**  
    SQLite stores model-run metadata, metrics, and prediction history. Joblib
    stores fitted preprocessors and classifiers for reuse during prediction.

27. **How can a CSV be checked before training?**  
    Select a labeled CSV in the dashboard and use **Validate dataset**. It calls
    the dataset inspect and split-check API routes and displays cleaned counts,
    categories, and split feasibility before enabling upload training.

28. **Does this project capture live network traffic?**  
    The code includes an optional passive Scapy monitoring path, but packet
    capture was not verified on this host. I only claim live capture when an
    authorized session successfully observes packets. **Offline CSV Test
    Mode** scores labeled rows and is not live monitoring.

29. **Does the project implement Apache Spark or Spark MLlib?**  
    No. Model fitting and evaluation use scikit-learn. Spark was not added or
    claimed as implemented.

30. **What are the main limitations and next steps?**  
    KDD Cup 1999 is historical and imbalanced, U2R has very low support, and
    evaluation uses one deterministic holdout rather than repeated
    cross-validation or a modern independent dataset. The packet-capture path
    also needs host-specific validation. Next steps include external
    validation, more minority-class data, and verified capture with improved
    flow-feature fidelity.
