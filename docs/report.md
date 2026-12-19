# CareerMatch Project Report

## Executive summary

CareerMatch is a client-side React/Vite application that compares a résumé and a job description. The main application path is implemented and the production build succeeds. The browser model and its current weights can perform inference locally.

The project does **not** have an automated test suite. The optional PyTorch model-export workflow is present but could not be verified in this environment because PyTorch is not installed. The app itself does not need Python or a backend.

## Validation performed

- `npm run build` completed successfully with Vite.
- The generated production build includes the application, PDF worker, model worker, and static assets.
- A direct Node.js inference test loaded `public/encoder.bin` and `public/vocab.json`.
- The sample résumé/job pair produced a strong result with 78.3% confidence.
- `npm test` exits with an error because it is only a placeholder.
- The current `vocabulary.json` and `public/vocab.json` contain the same 29,999-token vocabulary.

## Feature status

| Feature | Status | Notes |
|---|---|---|
| React/Vite application startup | Working | The production build completes successfully. |
| Home page and navigation | Implemented / not browser-verified | Home, Analyzer, Dashboard, and Result are state-based views. Automated browser interaction was not available. |
| Résumé upload: TXT | Working by implementation | Reads the selected text file and trims it before analysis. |
| Résumé upload: PDF | Implemented / conditional | Uses PDF.js and requires selectable text. Scanned/image-only PDFs will not extract text. |
| Résumé paste | Working by implementation | Provides a textarea and live word count. |
| Drag-and-drop résumé upload | Implemented / not browser-verified | Accepts PDF/TXT and applies the 5 MB limit. |
| Job-description paste | Working by implementation | Uses a textarea and live word count. |
| Clipboard paste for job description | Partial | Uses the Clipboard API when permission is available; otherwise it focuses the field and gives a keyboard-paste instruction. |
| Sample résumé/job pair | Working | Loads the built-in example and opens the analyzer. |
| Input validation | Working | Requires both résumé and job description and reports missing inputs. |
| Browser-side model inference | Working | The worker loads `encoder.bin` and `vocab.json`, then runs the Siamese BiLSTM locally. |
| English token truncation | Working | The model uses at most 220 tokens per document and reports when input was truncated. |
| Strong/weak prediction | Working | The model returns a class and confidence for the prediction. |
| Keyword matching | Working | Uses the separate built-in dictionary to identify matched and missing terms. |
| Match report | Working by implementation | Shows confidence, class, matched/missing keywords, and a next-step suggestion. |
| Save report | Working by implementation | Toggles a saved flag and updates local storage. |
| Dashboard history | Working by implementation | Lists reports, supports search and All/Strong/Weak/Saved filters, and shows report counts. |
| Delete report | Working by implementation | Requires confirmation before deleting a report. |
| Skills-to-review summary | Working by implementation | Counts missing keywords across reports and shows the top five. |
| Local browser history | Partial | Normal browser storage is used, but storage read/write failures are silently ignored. Corrupted valid JSON may also cause the dashboard to fail because it is not validated as an array. |
| Print / save PDF | Working by implementation | Uses the browser print dialog. PDF output depends on the browser's print behavior. |
| Help dialog | Working by implementation | Uses a native `<dialog>` and explains the workflow. |
| Responsive styling | Implemented / not browser-verified | CSS is included in the build, but visual behavior was not tested in a browser. |
| Optional model export (`export_model.py`) | Not verified | The script is present, but the current environment does not have PyTorch, and the conversion was not run. |
| Automated tests | Not working | `npm test` is a placeholder that always exits with an error. |

## Working application flow

1. The user opens the app and can choose the analyzer or sample.
2. The user uploads/pastes a résumé and pastes a job description.
3. The app validates both inputs.
4. A web worker loads the model assets and performs inference.
5. The app computes matched/missing keyword lists.
6. The result is shown and added to local history.
7. The user can save, revisit, search, filter, delete, or print reports.

## Known limitations and not-working items

### Automated tests

`package.json` defines:

```text
"test": "echo \"Error: no test specified\" && exit 1"
```

Therefore there is no regression test, component test, or end-to-end test coverage.

### Model export cannot be validated here

`export_model.py` requires NumPy and PyTorch and expects a results directory containing `best.pt` and `vocabulary.json`. The current Python environment has NumPy but not PyTorch, so the export workflow could not be executed.

The project also contains `best.pt` and `vocabulary.json`, but the browser currently uses `public/encoder.bin` and `public/vocab.json`. The export script would overwrite the browser assets if run successfully.

### Documentation mismatch

The README says the companion `export_model.py` is in the downloadable source ZIP. The `RJDB-Training.zip` archive does not contain `export_model.py`; the script is present at the project root instead.

### Storage failure behavior

The application updates React state even if `localStorage.setItem()` fails. It also suppresses storage read/write exceptions. This means the UI can appear to save a report while the report will not survive a reload in a storage-denied or quota-exceeded browser.

### Browser verification not performed

The build and model inference were verified, but no automated browser test was run. Consequently, UI interactions, PDF extraction in a real browser, clipboard permissions, responsive layout, and print behavior are marked as implemented or conditional rather than fully browser-verified.

## Model and data caveats

- The model is trained/evaluated on synthetic RJDB data and should not be treated as real hiring accuracy.
- Confidence describes the model's predicted class; it is not a probability of being hired.
- Keyword matching uses a limited dictionary and is separate from the neural prediction.
- PDF support requires text that PDF.js can extract.
- The browser receives all deployed model weights; reports already saved are not recomputed after weights change.

## Overall conclusion

The primary CareerMatch experience is implemented and working at the build and model level. The local inference, report generation, dashboard, history, and static deployment flow are the strongest parts of the project. The main gaps are lack of automated tests, incomplete browser-level verification, silent local-storage failure handling, and an optional model-export workflow that is not runnable in the current environment.
