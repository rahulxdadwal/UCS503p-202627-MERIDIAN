# Meridian research workspace

Meridian is a local-first Chrome extension for collecting research, organizing a spatial map and searching saved material with on-device embeddings.

## Setup

Use Node.js 22.12+ (validated with Node 24.11.1) and npm. From this directory:

```sh
npm ci
npm run assets:prepare
npm run build
```

Setup needs internet access to install dependencies and download the pinned public model. Runtime inference needs no internet, backend, API key or account.

The preparation script downloads `Xenova/all-MiniLM-L6-v2` at revision `751bff37182d3f1213fa05d7196b954e230abad9`, verifies every model file against `assets.lock.json`, and copies the matching WASM glue and binary from the installed ONNX Runtime. Downloads are written atomically; rerunning skips verified model files. The build checks integrity before bundling. Build never downloads assets.

Model files, runtime copies, dependencies, build output, caches and test output are excluded by this directory's `.gitignore`. Commit the source, manifests and lockfiles, not those generated files. Your teammates run the same preparation command after cloning.

## Load and use

Open chrome://extensions, enable Developer mode, choose Load unpacked and select the built dist directory. Open Meridian from the extension toolbar.

1. Capture a tab or import Markdown, HTML, text or a PDF with selectable text. Scans require OCR first.
2. Search by concept and inspect the matching passages. Pin cards to keep their positions during reorganization.
3. Export the workspace as JSON for restoration or save an HTML archive for reading.

PDF.js runs locally. The layout worker uses UMAP for four or more cards and circular placement for smaller sets, followed by spring relaxation. On startup, Meridian removes unpinned previews older than seven days from OPFS and IndexedDB. This leaves document text and embeddings intact.

## Verification

Run `npm run browser:install` once and then `npm test`. This verifies the assets, type-checks the extension, builds the production bundle and runs Playwright. The offline PDF workflow covers import, reload, semantic search and JSON export. URL capture requires network access for uncached pages.
