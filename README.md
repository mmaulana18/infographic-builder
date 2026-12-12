# Infographic Builder — Parametric Vector Studio

A client-side parametric vector infographic & custom-shape chart builder that renders pure, editable SVG and exports directly to **Pure SVG**, **Copy SVG (Figma-ready)**, **High-Res PNG (2×/3×)**, **Vector PDF**, and **Project JSON**.

---

## Live Deployment on GitHub Pages (Free Domain + Auto-Update)

This repository includes an automated CI/CD pipeline at `.github/workflows/deploy.yml`.

### First-Time Setup
1. Push this repository to GitHub (branch `main` or `master`).
2. Open your GitHub repository → **Settings** → **Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Your site will automatically build and go live at:
   `https://<your-username>.github.io/<your-repo-name>/`

### Maintenance & Ongoing Feature Updates
Every time you edit code locally (or via a pull request) and push to `main`:
1. GitHub Actions automatically runs `npm run lint` (TypeScript check) and `npm run build`.
2. If the check passes, the live website updates automatically within ~1 minute.
3. If there is a code error, deployment is blocked so your live site stays safe and unbroken.

> **Note on Custom Domain:** If you later connect a custom domain in GitHub Pages settings, add a Repository Variable `CUSTOM_DOMAIN_ROOT=true` under **Settings → Secrets and variables → Actions → Variables** so Vite builds with root `/` paths.

> **Note on AI Text Extraction (`/api/ai/extract`):** 100% of the infographic editor, templates, shapes, typography, color engine, dragging, and SVG/PNG/PDF/JSON exports run client-side in the browser on GitHub Pages. If you also want the optional **AI Text to Infographic** modal live outside AI Studio, deploy `server.ts` on a Node.js host (e.g., Cloud Run, Render, Railway) with `GEMINI_API_KEY`, then set `VITE_API_BASE_URL` in GitHub Actions Variables.

---

## Local Development

```bash
npm install
npm run dev      # Starts dev server on http://localhost:3000
npm run lint     # Runs TypeScript type-checking (tsc --noEmit)
npm run build    # Builds production static bundle into dist/
npm run preview  # Previews production build locally
```

---

## Project Architecture (Maintenance Guide)

- `src/types/infographic.ts` — Central TypeScript state schema (`InfographicState`, paints, markers, connectors, typography, dividers)
- `src/data/presets.ts` — Template catalog & default workspace state
- `src/engine/svgRenderer.ts` — Root SVG orchestrator (interactive canvas vs pure export mode)
- `src/engine/templates/` — Parametric vector layout renderers (`chrome.ts`, `schemaATemplates.ts`, `schemaBTemplates.ts`, `schemaCTemplates.ts`)
- `src/engine/colorEngine.ts` — Solid, Linear Gradient, Radial Gradient & auto-contrast paint engine
- `src/engine/shapeEngine.ts` — Universal custom shapes, unit flip/rotate transforms & 5-color SVG lock
- `src/engine/exporter.ts` — Pure SVG, Figma clipboard, 2×/3× PNG, Vector PDF & JSON export
- `src/components/` — Modular Studio UI (`ArtboardCanvas`, `TemplatePanel`, `ContentPanel`, `ColorPanel`, `PaintEditor`, `IconPickerPopover`)
- `server.ts` — Optional Express + Gemini API server for `/api/ai/extract`
