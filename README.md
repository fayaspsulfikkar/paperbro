# Gradient — Semester Exam Calculator

A minimal, mathematically exact, offline-capable web application for calculating required semester paper examination marks based on the verified `40 + 60 = 100` examination structure.

**Live Website:** https://gradient-exam-calculator.vercel.app

## Examination Structure

- **Previous module assessments**: `40` marks (configurable under Advanced exam settings).
- **Paper examination**: `60` marks (default Paper 1: `3` subjects × `20` marks = `60`):
  1. `Python Programming` (`10` Theory + `10` Practical)
  2. `NumPy, Pandas & Matplotlib` (`10` Theory + `10` Practical)
  3. `Mathematics` (`10` Theory + `10` Practical)
- **Passing rules (overall aggregate + practical cutoffs only)**:
  - **Regular**: `40 / 100` overall (`40%`).
  - **PAP** (Pay After Placement): `50 / 100` overall (`50%`).
  - **Custom**: any desired overall target from `0` to `100`.
  - **Mandatory practical cutoff**: `3 / 10` in the practical section of **every** subject independently. Failing any practical cutoff fails the paper even when the overall aggregate meets the target.
  - No independent paper examination percentage cutoff (`40%` / `50%`) and no separate theory cutoff by default.

## Core Formulas

- Module contribution: `(Sum of previous module marks / Maximum module marks) × 40` (or entered directly out of `40`).
- Required paper marks: `max(0, Target aggregate − Module contribution, Number of subjects × 3)`.
- Final aggregate: `Module contribution + Total paper examination marks out of 60`.
- Required marks are rounded **upward** to the selected marking increment (`0.1` default, `0.01`, `0.5`, `1`). Impossible targets are never silently clamped.

## Local Development

```bash
npm install
npm run dev         # Local dev server
npm run typecheck   # Strict TypeScript check
npm run test:run    # Run Vitest unit tests (17 tests incl. real portal cases)
npm run build       # Typecheck, build production bundle + PWA service worker
npm run preview     # Preview production build locally
```

## Features

- Direct portal aggregate entry (`/40`) or individual module marks table (`/10` theory + `/10` practical)
- Instant live calculation with no login or backend required
- Expandable **How can I distribute these marks?** simulator with editable subject marks, suggested splits, and live `PASSED` / `FAILED` practical cutoff checks
- **How is this calculated?**, **What about my remaining modules?** (with reverse calculator), **Compare other targets** chart, and **Advanced exam settings**
- Local-only history, paper profiles, PNG/PDF report export, light/dark themes, and offline PWA support

## Deployment

Connected directly to Vercel from `main`. Every push to `main` automatically triggers a production deployment (`npm run build` → `dist/`).
