# Developer Portfolio

A responsive portfolio site to present selected software projects, technical interests and contact information.

## Application projects

| Project | What it does | Stack |
| --- | --- | --- |
| [Turno Board](projects/turno-board/) | Schedules day and overnight shifts, checks conflicts and exports filtered CSVs | JavaScript, HTML, CSS |
| [Stockroom API](projects/stockroom-api/) | Tracks inventory, filters low stock and records retry-safe movements | Python, SQLite, OpenAPI |
| [Ledger Check](projects/ledger-check/) | Reconciles CSV transactions with configurable tolerance and JSON or CSV reports | Python, CSV, JSON |

Each project has a Spanish setup guide, runnable examples and automated tests. See the [project directory](projects/) for details.

## Personalization required before publishing
Replace the placeholder contact email in `src/App.tsx` with a verified address. Review the biography, skill list and availability statement so every claim reflects your real experience.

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
