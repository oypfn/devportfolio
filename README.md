# Developer Portfolio

A responsive portfolio site to present selected software projects, technical interests and contact information.

## Application projects

| Project | What it does | Stack |
| --- | --- | --- |
| [Turno Board](projects/turno-board/) | Schedules day and overnight shifts, checks conflicts and exports filtered CSVs | JavaScript, HTML, CSS |
| [Stockroom API](projects/stockroom-api/) | Tracks inventory, filters low stock and records retry-safe movements | Python, SQLite, OpenAPI |
| [Ledger Check](projects/ledger-check/) | Reconciles CSV transactions with configurable tolerance and JSON or CSV reports | Python, CSV, JSON |
| [Contrast Lab](projects/contrast-lab/) | Checks text contrast, previews color pairs and generates CSS | JavaScript, HTML, CSS |
| [Ruta Mínima](projects/ruta-minima/) | Finds the fastest route through a directed network from CSV | Go, Dijkstra, CSV |
| [CSV Preflight](projects/csv-preflight/) | Validates local inventory CSVs and pinpoints import errors by line | JavaScript, HTML, CSS |
| [JSON Fixture Diff](projects/json-fixture-diff/) | Compares local JSON fixtures and reports structural changes by path | Python, JSON |

Each project has a Spanish setup guide, runnable examples and automated tests. See the [project directory](projects/) for details.

## Contact
**Rayane Achou · Bilbao, Spain**

- [Connect on LinkedIn](https://www.linkedin.com/in/rayane-achou-9790b93b9/)
- [GitHub profile](https://github.com/oypfn)

For a quick look at the work, start with [Contrast Lab](projects/contrast-lab/) for web accessibility, [Stockroom API](projects/stockroom-api/) for API design and testing, or [Turno Board](projects/turno-board/) for practical interface logic.

## Run locally
```bash
npm install
npm run dev
npm run build
npm run lint
```

## Features
- Responsive section-based layout
- Selected projects linked to their source files and run guides
- About, skills and contact sections
- No third-party analytics or tracking

## Deployment
Build with `npm run build` and publish `dist` using GitHub Pages, Netlify or Vercel. Configure the Vite base path for repository-subpath deployments.

No license has been selected.
