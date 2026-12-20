# RoleSync Existing ML Model — Technical Audit

## Scope and evidence

This is a repository-only, inspection-based audit of the model currently wired into RoleSync. No model was trained, no predictions were generated, and no application source was changed for this report. The only new file is this report.

The code and artifacts establish the inference path and architecture. The training notebook also contains saved execution output with reported evaluation results. Those notebook metrics are recorded evidence, not a fresh evaluation performed for this audit. The original RJDB-Training archive is not present in the repository, so the data and reported metrics cannot be independently reproduced from this checkout.

## 1. Executive summary

RoleSync has a real, locally executed neural text-pair classifier: a **Siamese BiLSTM** with a shared embedding/BiLSTM encoder and a dense classification head. Its inputs are the full résumé text and job-description text, normalized and converted to vocabulary IDs. Its output is a binary **Weak/Strong** label plus a top-class confidence value. It does not emit a direct compatibility percentage or employment-success probability.

The model is executed in a browser Web Worker using hand-written JavaScript inference. It downloads static model weights and a vocabulary from the app origin on first use; the backend does not run inference. The current analyzer separately calculates a deterministic weighted compatibility score and displays that score alongside the neural network’s class signal and confidence.

The notebook’s embedded output reports **86.05% accuracy on 2,000 official test pairs** for a newly trained checkpoint, with balanced Weak/Strong test classes. This is useful evidence that the classifier learned the archive’s labels, but not evidence of calibrated probabilities or real-world hiring suitability. The underlying data archive, test predictions, and metric JSON are not in this repository.

## 2. Exact model identification

| Item | Finding |
|---|---|
| Model | Siamese BiLSTM binary text-pair classifier |
| Class order | `Weak` = 0, `Strong` = 1 |
| Training labels | The notebook creates a positive pair from `Resume-matched` and a negative pair from `Resume-unmatched` for each job description. |
| Runtime inputs | Raw résumé and job-description strings, each tokenized to at most 220 IDs |
| Runtime output | `{ strong: boolean, confidence: number, truncated: boolean }` |
| Runtime percentage | Confidence is the highest two-class softmax probability expressed as a percentage; it is **not** a compatibility percentage. |
| Runtime location | Browser Web Worker, pure JavaScript; no PyTorch/TensorFlow/ONNX inference runtime |
| Weights | Tracked `best.pt` training checkpoint and browser assets `public/encoder.bin` / `public/vocab.json` |

The model implementation is [model.js](./model.js#L2). The Worker that loads and calls it is [worker.js](./worker.js#L1). The training and evaluation notebook is [ml/JobMatcher-PyTorch (1).ipynb](<./ml/JobMatcher-PyTorch (1).ipynb>).

## 3. Model lifecycle and repository files

| File/artifact | Responsibility | Role in lifecycle |
|---|---|---|
| [ml/JobMatcher-PyTorch (1).ipynb](<./ml/JobMatcher-PyTorch (1).ipynb>) | Dataset checks, tokenization, PyTorch model definition, training, evaluation, and example prediction | Training/evaluation record; contains serialized outputs |
| [best.pt](./best.pt) | PyTorch state-dict checkpoint | Training artifact expected by the exporter |
| [vocabulary.json](./vocabulary.json) | Vocabulary plus tokenizer metadata, labels, and maximum sequence length | Training/export metadata |
| [export_model.py](./export_model.py#L1) | Loads checkpoint and metadata, checks dimensions/finite values, writes browser assets | Conversion from PyTorch weights to browser representation |
| [public/encoder.bin](./public/encoder.bin) | Flat float32 weights | Model parameters loaded at runtime |
| [public/vocab.json](./public/vocab.json) | Runtime token-to-ID map and filter string | Token lookup for runtime inference |
| [model.js](./model.js#L2) | Embedding lookup, BiLSTM recurrence, pooling, dense head, class/confidence calculation | Actual browser inference implementation |
| [worker.js](./worker.js#L1) | Fetches runtime assets and invokes the predictor | Off-main-thread inference |
| [main.jsx](./main.jsx#L310) | Validates analyzer inputs, posts them to the Worker, calculates the deterministic score, displays/saves results | Product integration |
| [analysis-score.js](./analysis-score.js#L4) and [ranking.js](./ranking.js#L3) | Compute the separate weighted score | Deterministic compatibility path, not neural inference |
| [backend/routers/career.py](./backend/routers/career.py#L250) | Stores and returns analysis records | Persistence only; no model inference |
| [career.js](./career.js#L1) and [resume.js](./resume.js#L1) | Fixed-list skill/profile extraction and PDF/TXT text extraction | Input preparation and explanations; not the neural model |

The browser artifacts are static files under `public/`, so Vite serves them as same-origin assets. The front-end dependency manifest contains React, Vite, PDF.js and UI dependencies but no ML runtime. The backend requirements likewise contain no PyTorch, TensorFlow, ONNX, or transformer runtime.

## 4. Complete architecture

The model shape is defined in notebook cell 9 and mirrored in the JavaScript implementation and exporter.

| Stage | Dimensions / operation | Notes |
|---|---|---|
| Token embedding | 30,000 × 128 | Index 0 is padding; `<OOV>` is index 1. Embeddings for the newly trained model are randomly initialized and trainable. |
| Shared BiLSTM | Input 128; hidden size 64 per direction; output 128 per token | One recurrent layer in each direction; both texts share the same encoder weights. |
| Temporal pooling | Max over time in each direction | Produces a 128-dimensional representation per text. |
| Pair representation | `[u, v, abs(u-v), u*v]` → 512 | Concatenation of each text vector, absolute difference, and elementwise product. |
| Dense 1 | 512 → 128, ReLU, dropout 0.3 during training | Dropout is not applied in the JavaScript inference implementation. |
| Dense 2 | 128 → 64, ReLU, dropout 0.3 during training | Same. |
| Output | 64 → 2 logits | Logit 0 is Weak; logit 1 is Strong. |

The notebook reports 4,013,378 fresh parameters. The shape calculation is consistent with the embedding, two-direction LSTM (including PyTorch’s two bias vectors per direction), and three dense layers. `export_model.py` validates the exported tensor shapes before writing the browser file.

### Layer details

- **Shared encoder:** the training implementation concatenates the CV and job batches and passes them through the same embedding and BiLSTM. The two texts therefore use identical learned parameters.
- **Recurrent activations:** the LSTM uses its standard input, forget, cell, and output gates, with sigmoid gates and `tanh` cell/output updates. The JavaScript gate order is explicitly `i, f, g, o` in [model.js](./model.js#L1).
- **Pair interaction:** absolute difference captures per-dimension distance; elementwise multiplication captures per-dimension agreement. There is no cosine-similarity layer.
- **Loss/optimizer:** training uses two-class cross-entropy and Adam at learning rate 0.001. The final output layer returns logits; training evaluation applies softmax.

## 5. Input preprocessing pipeline

### Résumé extraction and handoff

The analyzer accepts pasted text or a `.txt`/`.pdf` file. [resume.js](./resume.js#L1) reads TXT directly and extracts text from PDF pages with PDF.js. It does not perform OCR; image-only/scanned PDFs may yield no usable text. Files over 5 MB and unsupported file types are rejected.

`main.jsx` checks that both text inputs are non-empty, then sends the raw résumé and job-description strings to the Worker as `[cv, jd]` ([main.jsx](./main.jsx#L310), [main.jsx](./main.jsx#L381)). The neural model does not receive separate skills, work-history, education, or project fields.

### Tokenization and normalization

The training notebook’s `clean_text` lowercases text, replaces Markdown punctuation/noise, preserves selected technical punctuation before applying the archive’s tokenizer filters, collapses whitespace, splits into tokens, converts each token using the training vocabulary, truncates to 220, and pads with ID 0. Unknown tokens use `<OOV>` (ID 1). The training tokenization code is in notebook cell 7.

At inference, [model.js](./model.js#L22):

1. Lowercases the string.
2. Replaces `#` and characters outside its allowed character set with spaces.
3. Splits on whitespace and the selected punctuation delimiters.
4. Keeps only the first 220 tokens.
5. Maps unknown words to ID 1.
6. Throws an input error if tokenization produces no tokens.

The browser vocabulary’s filter string is now consumed by the JavaScript tokenizer after the same cleanup steps as the notebook. Regression tests confirm the committed vocabulary matches the training vocabulary and that representative punctuation-heavy technical terms tokenize as expected. This verifies the current metadata and examples, but does not replace a full Python/PyTorch parity run.

Training pads sequences to length 220 and uses `pack_padded_sequence` to ignore padding in the LSTM. Runtime processes only actual tokens rather than adding padding, which avoids running recurrent steps on padded positions. The output’s `truncated` flag is true if either original token sequence exceeds 220. The analyzer rejects a wholly missing input before inference; the model itself rejects an empty token sequence.

### Important input limitations

- Only the first 220 tokens of each text are used. Long job descriptions and résumés can lose later requirements or experience.
- It is whole-text input, not structured extraction. The model has no explicit field for years, degree, employer, or section boundaries.
- Technical identifiers that rely on punctuation can be degraded by tokenization. For example, `C#` is split at `#`; `C++` is split at `+`. The separate keyword extractor may still detect these skills, but that does not change the model tokens.
- No explicit stopword removal, stemming, lemmatization, language detection, or sentence segmentation is implemented. Common words are in the vocabulary.

## 6. Training methodology

The notebook’s configuration sets `TRAIN=True`, `EPOCHS=15`, `BATCH=32`, `QUICK=False`, a fixed seed of 42, and GPU-only training by default. It constructs a **fresh** `JobMatcher()` for training rather than copying the weights loaded from the archive’s existing inference model. The archive’s existing model is evaluated separately.

Training uses:

- Random initialization of the new model’s parameters.
- Cross-entropy loss.
- Adam with learning rate 0.001.
- Batch size 32.
- A shuffled training loader; validation is not shuffled.
- Validation loss to choose and save the best checkpoint.
- Early stopping after three consecutive epochs without an improvement in validation loss.
- No listed learning-rate scheduler, data augmentation, class-weighting, or calibration procedure.

The serialized notebook output shows the run reached seven epochs and reloaded the best validation-loss checkpoint. The lowest shown validation loss is 0.3307 at epoch 4; later epochs have higher validation loss, even though later validation accuracy is slightly higher. The training code and config are in notebook cells 1, 9, 13, 15, and 17.

The tracked root `best.pt` is the checkpoint expected by [export_model.py](./export_model.py#L8), and `public/encoder.bin` is the runtime representation. The notebook records a newly trained checkpoint in its results directory. There is no artifact manifest or checksum in the repository that proves the tracked root checkpoint is byte-for-byte identical to that particular notebook output; this exact checkpoint-to-run linkage remains unverified.

## 7. Dataset and labels

The notebook expects an external `RJDB-Training` directory or ZIP containing `data/train.jsonl`, `data/dev.jsonl`, `data/test.jsonl`, `models/inference.npz`, and processed training arrays. The archive itself is **not present** in this repository; the `ml/` directory contains the notebook, not the dataset. The notebook’s source note cites Megagon Labs RJDB and an original Siamese BiLSTM project (notebook cell 20).

The notebook uses each row’s `Job-Description`, `Resume-matched`, and `Resume-unmatched` fields to make two labeled pairs: matched résumé = Strong (1), unmatched résumé = Weak (0). The repository does not include those rows or independent evidence about how the source labels were assigned.

Recorded split information:

| Split | Recorded contents |
|---|---:|
| Train | 50,000 source rows, converted to 100,000 résumé/job pairs |
| Validation | 2,454 source rows, converted to 4,908 pairs |
| Official test | 1,000 source rows, converted to 2,000 pairs; 1,000 Weak and 1,000 Strong |

The notebook checks for exact repeated job descriptions after lowercasing and whitespace normalization and reports none within or across train/dev/test. This does not rule out near-duplicate descriptions, repeated résumé content, source-level leakage, or label-construction bias. An optional GitHub benchmark is disabled by default (`CHECK_GITHUB=False`).

## 8. Prediction mathematics and actual output

Given token sequences for résumé and job description, the shared BiLSTM produces pooled vectors \(u, v \in \mathbb{R}^{128}\). The classifier input is:

`[u, v, |u - v|, u ⊙ v] ∈ R^512`

The dense head maps that vector to two logits `z₀` (Weak) and `z₁` (Strong). Runtime chooses Strong when `z₁ > z₀`; otherwise it chooses Weak. There is no application-defined threshold beyond that argmax.

The JavaScript returns:

`confidence = sigmoid(|z₁ - z₀|) × 100`

For two logits, `sigmoid(|z₁-z₀|)` is mathematically equal to the maximum of the two-class softmax probabilities. Thus it is the model’s top-class softmax confidence expressed as a percentage. It is **not** a calibrated probability that the candidate will be hired, succeed at the job, or meet an objective suitability standard. Calibration is not evaluated in the repository.

The result object also reports `truncated`, which indicates whether either input exceeded the 220-token limit. There is no returned embedding or continuous similarity score.

## 9. Exact interpretation in the application

The analyzer result separates:

- **Compatibility score:** computed by `calculateCompatibilityScore` using the deterministic ranker.
- **Model signal:** `Strong` or `Weak`, produced by the neural classifier.
- **Model confidence:** the neural top-class softmax confidence described above.
- **Matched/missing keywords:** extracted by a fixed skill list, not by neural explanations.

The distinction is explicit in the match report UI: [main.jsx](./main.jsx#L772) displays the weighted score and separately labels the Strong/Weak model signal and model confidence. The model does not provide an explainability trace for why a pair was classified.

## 10. Runtime and execution architecture

1. The main React app creates one module Web Worker at module load ([main.jsx](./main.jsx#L74)).
2. The analyzer posts the résumé and job description to that Worker.
3. When no predictor is cached, the Worker fetches `/encoder.bin` and `/vocab.json`, validates the responses, constructs the predictor, and retains it in memory ([worker.js](./worker.js#L1), [model-loader.js](./model-loader.js)).
4. Concurrent first messages now share the same in-progress asset-load promise. A failed load clears that promise so a later request can retry.
5. The custom JavaScript performs inference with `Float32Array` and ordinary JavaScript loops in the Worker.

This is browser-side, CPU JavaScript inference. No WebGPU, WebGL, browser ML runtime, GPU acceleration, or server inference is used. It does not require access to a third-party ML API. The first inference does require the application server to serve the static model files; there is no explicit service-worker offline cache or inference-result memoization. Analyzer history is separately written to localStorage. The single Worker keeps the synchronous matrix/recurrent loops off the UI thread; its JavaScript event loop runs inference work serially. There is no explicit request-ID/cancellation mechanism. The Worker’s result now carries a SHA-256 fingerprint of the exact weights and vocabulary assets as `modelVersion`, and the account analysis metadata persists it.

## 11. Frontend and database integration

The main front-end integration is `App.analyze()` in [main.jsx](./main.jsx#L310). It receives the Worker output, calculates compatibility separately, extracts keyword matches, displays the report, and writes analysis history to localStorage (`cmHistory`).

If the user has an active career profile, the app also calls `api.createAnalysis` with job title/description, compatibility score, model confidence, skill lists, model result, and model metadata ([main.jsx](./main.jsx#L358), [api.js](./api.js#L115)). The backend analysis route stores separate `compatibilityScore`, `modelConfidence`, and `scoreType` fields in `analysis_results` ([backend/routers/career.py](./backend/routers/career.py#L250)).

The analyzer’s account-save request does **not** include the raw résumé text. It does include the job description and derived analysis fields. Résumé version upload/storage is a separate workflow and should be understood according to its own consent and storage disclosure; this audit does not treat the analyzer’s local inference as proof that no other feature can transmit resume text.

The backend does not invoke the neural model. It validates ownership, stores the submitted record, and returns it. Historical result normalization is also backend/API behavior, not model inference.

## 12. Deterministic ranking compared with the neural model

| Component | Neural model | Deterministic ranker |
|---|---|---|
| Input | Whole résumé text + whole job-description text | Extracted profile fields and job text |
| Processing | Shared embedding/BiLSTM, max pooling, pair features, dense classifier | Fixed skills, regex-based years/education checks, and token-set overlap |
| Output | Weak/Strong class and top-class confidence | Integer score from 0 to 100 plus component details |
| Interpretation | Learned classification of source “matched/unmatched” labels | Rule-based estimate using explicit hand-authored weights |
| Current usage | Analyzer signal/confidence | Analyzer’s compatibility score and job discovery ranking |
| Combination | Not combined with the deterministic score | Does not consume model output in the analyzer’s score path |
| Limits | Depends on archive labels; not calibrated for hiring outcome | Fixed vocabulary, thresholds, and assumptions; no learned semantic representation |

`ranking.js` uses weights of 35% technical skill overlap, 25% experience compatibility, 20% token overlap, 10% education, and 10% demonstrated project/experience skills ([ranking.js](./ranking.js#L3), [ranking.js](./ranking.js#L133)). Its “semantic” component is a set-overlap calculation: normalized tokens longer than two characters, a stopword set, intersection count divided by the larger token-set size. It is not an embedding or semantic model.

Other rule behavior includes: no listed skill requirements gives a technical score of 50; no years requirement generally gives experience 75; a missing candidate-years value against a stated requirement gives 50; no degree requirement gives education 100; and absent job skills gives the project component 50. Skill detection itself uses a fixed hand-authored vocabulary in [career.js](./career.js#L1).

Job discovery calls `rankJobs` to sort search results ([discover.jsx](./discover.jsx#L226)). It does not call the BiLSTM. The analyzer’s deterministic compatibility score is calculated via [analysis-score.js](./analysis-score.js#L4), independently of the Worker output.

## 13. Other intelligence features

The repository includes additional “intelligence” features, but their backend implementation is rule-based:

- Gap analysis extracts skills/years/education using regular expressions and calculates a 60/25/15 skill/experience/education score when no caller-supplied score is provided ([backend/intelligence.py](./backend/intelligence.py#L176)).
- Resume version comparison compares fixed-list skills and section lines, then calculates requirement coverage ([backend/intelligence.py](./backend/intelligence.py#L281)).
- Interview questions are assembled from templates and profile/job fields ([backend/intelligence.py](./backend/intelligence.py#L325)).
- Job intelligence extracts titles, requirements, company/location patterns, and keywords from text ([backend/intelligence.py](./backend/intelligence.py#L85)).

These features do not execute the BiLSTM. The gap-analysis route can pass a compatibility score supplied in its request to the deterministic function; that is a caller-provided value, not server-side model inference ([backend/routers/intelligence.py](./backend/routers/intelligence.py#L51)).

## 14. Model quality evidence

The notebook contains saved output from an evaluation of the existing archive model and the fresh model:

| Evaluation recorded in notebook | Accuracy | Weak precision / recall / F1 | Strong precision / recall / F1 |
|---|---:|---|---|
| Existing archive model, official test | 85.85% (1,717/2,000) | 87.23% / 84.00% / 85.58% | 84.57% / 87.70% / 86.11% |
| Newly trained model, official test | 86.05% (1,721/2,000) | 86.82% / 85.00% / 85.90% | 85.31% / 87.10% / 86.19% |

These figures are embedded notebook outputs (cells 11 and 17), not a test run during this audit. The test is balanced and the notebook reports no exact repeated job descriptions between splits. The notebook evaluation function computes and saves a confusion matrix to its run results directory, but that generated JSON/PNG is not included in the repository.

I found no ROC-AUC, calibration curve/error, threshold analysis, confidence reliability, subgroup/fairness report, human review study, or real hiring-outcome evaluation. No conclusion about real-world accuracy or suitability follows from the reported pair-classification accuracy alone.

There is an unresolved artifact-lineage discrepancy: notebook cell 19 records its sample as Weak at 78.9% confidence, while the currently committed browser assets produce Weak at 98.4% on the same text. A separate NumPy forward pass over the current `encoder.bin` and `vocab.json` reproduced the browser result and logits, but PyTorch is unavailable in the configured environments and no manifest/checksum binds the committed `best.pt` and browser assets to the notebook run. This does not establish whether the difference is a checkpoint change or a PyTorch-to-JavaScript mapping defect; that comparison remains unverified.

## 15. Technical limitations and unresolved evidence

1. **Target ambiguity:** labels mean “matched” and “unmatched” in the archive’s source fields. Their adjudication criteria and inter-rater reliability are unavailable here.
2. **Dataset not reproducible from this checkout:** the RJDB-Training archive and raw/processed splits are absent. The notebook’s absolute paths and outputs do not replace the source data.
3. **Checkpoint provenance is incomplete:** the notebook records a trained checkpoint and the repo tracks `best.pt` plus exported assets, but there is no checksum/manifest binding these specific files to that exact run.
4. **No probability calibration:** confidence is a softmax-derived score but has not been shown to be calibrated.
5. **Limited context:** first 220 tokens only; important late résumé or job details can be omitted.
6. **Tokenizer consistency:** the exported filter string is currently unused by JavaScript inference; equivalence with notebook preprocessing is not regression-tested.
7. **Fixed binary decision:** there is no “uncertain/insufficient evidence” class or threshold chosen from validation cost tradeoffs.
8. **Text-pair classification is not demonstrated hiring suitability:** no interview, performance, retention, or recruiter decision labels are present in this repository.
9. **No model explanation:** the model does not attribute its prediction to specific skills, dates, education, or other text.
10. **Deterministic score limitations:** hand-built vocabularies and simple heuristics can miss synonyms, context, equivalences, and nuanced experience.

## 16. Security and privacy considerations

- Model inference happens locally in the browser Worker. The model files are public static assets and contain weights/vocabulary, not user credentials.
- Raw CV/JD strings are sent from the page to the same-origin Worker, not to an ML API.
- The analyzer’s account-save request includes the job description and derived result fields, not the CV text. The backend stores that job description in the analysis record.
- Separate resume-version and resume-storage features can send extracted text to the backend; their consent/disclosure flow is distinct from this analyzer’s model execution.
- The Worker fetches same-origin assets and reports download failures. There is no model authentication or confidentiality boundary around the weights, which is expected for a public client-side model.
- Avoid logging raw resume or job text in future diagnostics; the current model code itself does not log input text.

## 17. Potential improvements

- Treat the classifier as an auxiliary signal until representative job-market data, label documentation, and calibration evidence exist.
- Preserve and publish a model manifest: source archive/version, training commit, vocabulary hash, checkpoint hash, exporter version, preprocessing version, class order, and evaluation split definition.
- Add parity tests that run the same text through notebook preprocessing and browser preprocessing, including punctuation-heavy skills, Unicode, Markdown, empty text, and >220-token inputs.
- Evaluate on a genuinely external, deduplicated and representative set; report confusion matrix, precision/recall/F1, ROC-AUC where appropriate, calibration, subgroup metrics, and confidence intervals.
- Assess label quality and leakage, not only model architecture. Keep a human review process for employment-related use and avoid using the score as an automated hiring decision.
- Improve truncation strategy and test long inputs; consider section-aware input selection only after measuring it on a separate validation protocol.
- Keep compatibility and model confidence as distinct fields and labels. Do not convert class confidence into a fit percentage.
- If adding another model or AI layer, define a specific task and evaluation target first rather than stacking unvalidated scores.

## 18. Recommended next steps

1. Archive the exact RJDB-Training version and its terms in a reproducible, access-controlled location; record hashes and provenance without committing restricted data.
2. Confirm that root `best.pt`, `vocabulary.json`, `public/encoder.bin`, and `public/vocab.json` derive from the same run using reproducible export and checksum comparison.
3. Add tokenizer-parity and inference regression tests around the JS worker and Python notebook implementation.
4. Reproduce the notebook’s reported 86.05% result from the exact archived data/checkpoint, then add calibration and external-set evaluation before changing how users interpret the classifier.
5. Keep the current deterministic ranker as a transparent baseline and compare it with the classifier on the same held-out cases.
6. Do not replace the model or add a second AI layer yet. Keep this classifier only as a clearly labeled secondary Strong/Weak signal while gathering valid labels and outcome evidence. Reassess retraining versus replacement after the evaluation protocol is established.

## Mandatory diagrams

### Diagram A — Actual ML execution pipeline

```text
Résumé text (paste or local PDF/TXT extraction) ──┐
                                                  ├─> main.jsx posts [cv, jd]
Job description text ─────────────────────────────┘
       -> Web Worker fetches /encoder.bin + /vocab.json once
       -> lowercase / punctuation normalization / tokenize / OOV=1
       -> first 220 tokens per text
       -> shared 128-d embedding + 64-hidden-per-direction BiLSTM
       -> max-over-time pool each text to 128 dimensions
       -> [u, v, |u-v|, u*v] (512 dimensions)
       -> Dense 512->128->64->2 logits
       -> argmax: Weak or Strong; sigmoid(|zStrong-zWeak|) confidence
       -> UI shows model signal/confidence separately from compatibility
       -> optional local history and profile analysis record
```

### Diagram B — Overall RoleSync intelligence architecture

```text
                              ┌─────────────────────────────┐
Résumé / job text ───────────>│ React analyzer               │
                              │                              │
                              │  ┌────────────────────────┐  │
                              │  │ Web Worker + BiLSTM    │  │
                              │  │ Strong/Weak + confidence│ │
                              │  └────────────────────────┘  │
                              │              │               │
                              │  ┌────────────────────────┐  │
                              │  │ Deterministic ranker    │  │
                              │  │ weighted 0–100 score   │  │
                              │  └────────────────────────┘  │
                              └──────────────┬──────────────┘
                                             │ distinct result fields
                              ┌──────────────▼──────────────┐
                              │ FastAPI analysis endpoint   │
                              │ validates/records; no ML    │
                              └──────────────┬──────────────┘
                                             │
                              ┌──────────────▼──────────────┐
                              │ MongoDB analysis_results    │
                              │ compatibilityScore,         │
                              │ modelConfidence, scoreType  │
                              └─────────────────────────────┘

Job discovery ──> Jooble/RoleSync job results ──> deterministic rankJobs
Career-intelligence APIs ──> regex/keyword/rule-based backend functions
```

## Direct answers to the final questions

1. **What exactly is the model?** A shared-encoder Siamese BiLSTM with a two-class dense classification head.
2. **What does it learn/calculate?** It learns to distinguish source-labeled matched versus unmatched résumé/job-description pairs from the RJDB-Training archive.
3. **What does it take as input?** Full résumé and job-description text, tokenized with a 30,000-row/128-d embedding vocabulary and capped at 220 tokens each.
4. **What exactly does it return?** A Strong/Weak class, the maximum two-class softmax probability as confidence percent, and a truncation flag.
5. **Is that a genuine job compatibility score?** No. It is a learned binary-label confidence, not a calibrated fit percentage or employment outcome probability.
6. **How does it differ from the deterministic score?** The classifier learns pair-label patterns and returns a class/confidence; the deterministic ranker computes a weighted 0–100 score from explicit skills, experience, text overlap, education, and demonstrated skills. They are separate and are not combined.
7. **What training data was used?** The notebook expects the external RJDB-Training archive; it records 100,000 training pairs, 4,908 validation pairs, and 2,000 balanced official test pairs. The dataset itself is absent from this repository.
8. **Was it evaluated properly?** The notebook records standard classification metrics on an official held-out split and checks exact job-description duplicates. That is meaningful baseline evidence, but no external outcome validation, calibration, fairness, or independent reproduction is present here.
9. **Biggest weaknesses?** Unverifiable source-label quality, unavailable training archive, incomplete artifact lineage, 220-token truncation, tokenizer parity risk, no calibration/explanations, and no evidence that the labels represent hiring success.
10. **Improve, retrain, replace, or add a second layer?** Keep it only as a secondary, clearly labeled classifier for now. First reproduce the current result, establish label/data provenance, calibrate and evaluate on representative external data, and compare it to the deterministic baseline. Do not replace it or stack another AI layer until a measurable target and credible evaluation set exist.
