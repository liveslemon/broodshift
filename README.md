# Broodshift

**The autopilot for poultry houses.**

Broodshift is a proposed poultry-house controller that treats climate, air quality, water, feed and energy as one operating problem. This prototype explores whether forecast-aware load shifting, ventilation and battery management could reduce diesel use while protecting bird welfare. Its results are model outputs, not evidence of field performance.

This repository is the prototype for the *Innovation and New Technologies* CA (School of Science and Technology, Pan-Atlantic University). It has two pages:

| Page | What it shows |
|---|---|
| `/` | The pitch: problem, what Broodshift controls, insight, how it works, competitors, business model, architecture, roadmap |
| `/dashboard` | An interactive simulation of one house: modelled climate/air/water/feed/energy status, controller actions, and a same-scenario comparison |

The dashboard simulation runs in the browser, with a small server API for counterfactual outage analysis. Saved outage comparisons (the Resilience lab's "Shared study library") persist to a Postgres database (Supabase); everything else needs no database or API key to set up — see [Database setup](#database-setup-optional) below.

---

## 1. Run it on your laptop

You need **Node.js 20.9 or newer** (get the LTS version from [nodejs.org](https://nodejs.org)).

Unzip the project, open the `broodshift` folder in VS Code, and open a terminal there (**Terminal → New Terminal**).

```bash
# in the project folder
npm install        # first time only, takes a minute
npm run dev        # starts the site
```

Open **http://localhost:3000** in your browser. Edits to the code show up instantly.

Other commands:

```bash
npm run build              # production build (what Vercel runs)
npm run start              # serve the production build locally
npm run lint                # check the code
npm test                    # test the simulation's key invariants and scenario outcomes
npm run sim:report          # run the simulation in the terminal and print the numbers
npm run db:migrate:deploy   # apply Prisma migrations to the configured database
```

### Database setup (optional)

The dashboard works with no database at all — the only feature that needs one is the Resilience lab's "Shared study
library" (saving an outage comparison so it's visible across sessions/devices). Without a database, saving is disabled
and the rest of the app is unaffected.

To enable it:

1. Create a free [Supabase](https://supabase.com) project.
2. In the project folder, create `.env.local` with the pooled and direct connection strings from Supabase's
   Database settings:
   ```
   DATABASE_URL="postgresql://...pooler.supabase.com:6543/postgres?pgbouncer=true"
   DIRECT_URL="postgresql://...pooler.supabase.com:5432/postgres"
   ```
3. Run `npm run db:migrate:deploy` to create the `ResilienceStudy` table.

When deploying (e.g. on Vercel), set the same two environment variables there.

## 2. Put it on GitHub

1. Create a new **empty** repository on github.com called `broodshift` (don't add a README).
2. In the project folder:

```bash
git init
git add .
git commit -m "Broodshift prototype"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/broodshift.git
git push -u origin main
```

## 3. Deploy it on Vercel (free)

1. Go to [vercel.com](https://vercel.com) and sign in with GitHub.
2. Click **Add New → Project**, pick the `broodshift` repository, and click **Deploy**. No settings to change.
3. In about a minute you get a live link like `broodshift.vercel.app`. Every `git push` redeploys automatically.

---

## The dashboard

`/dashboard` is a simulation demo, not a live farm console. It has no connected sensors, controller hardware, or active shadow-mode trial. Readings are replayed from a deterministic 24-hour model; use the pause button and scenario/controller selectors to inspect and compare them. Every simulated reading is computed by the model:

- **Overview** (`/dashboard`) — modelled readings, active issues, performance KPIs, and (in the tabs below) controller comparison, the Blackout Survival Envelope counterfactual, trends, business/equipment outlook, and the event log.
- **Power & energy** (`/dashboard/power`) — current simulated grid/solar/battery/generator flow, a manual generator override that changes the simulation, and an illustrative 14-day cost model.
- **Water & feed** (`/dashboard/water-feed`) — per-pen water flow (with the faulty pen flagged), the feed schedule, and heat dosing status.
- **Devices** (`/dashboard/devices`) — a simulated sensor/controller registry with modelled readings, condition flags, and a prototype workflow to report a faulty device, order a replacement part, or request a technician visit. Requests are kept in memory for the session only; nothing is sent to a service provider.
- **Alerts** (`/dashboard/alerts`) — the filterable event log for the selected controller and simulated day.
- **Report** (`/dashboard/report`) — a print-friendly typical-vs-Broodshift summary of the day, linked from Overview's Comparison tab (owner view).
- **Settings** (`/dashboard/settings`) — the four business assumptions (diesel price, grid tariff, hen value, egg price) that every naira figure recomputes from live, notification channels, and data export. The owner/technician role switch lives in the top bar, since it affects every page.

### Guided presentation walkthrough

On Overview, choose **Start walkthrough**. It selects the worst-day scenario, sets the typical-farm controller, pauses at 12:45 just before the grid outage, and clears any prior manual override. Resume with the play button to observe the grid failure at 13:30 and generator fault at 14:30. Then switch the controller to Broodshift; the time cursor stays aligned so you can compare the same conditions. Use **Needs attention**, the controller log, and the KPIs to explain the modelled response. Pause at any point to discuss a reading.

The scenario comparison is deterministic and illustrative. It is not a controlled field trial and does not prove that the projected savings or welfare outcomes will occur on a real farm.

### Backend API

The dashboard's **Blackout Survival Envelope** calls a server-side simulation endpoint to compare the two controllers under a selected outage duration:

- `POST /api/simulation/resilience` — JSON body: `{"scenarioId":"heatwave_fault","durationHours":6}`. It returns first welfare-guardrail breach, modelled heat-stress exposure, cooling delivered, battery at restoration, and diesel used for both controllers. Durations are limited to 1–8 hours and must fit within the selected 24-hour scenario. Stateless — nothing is saved.
- `GET`/`POST /api/simulation/studies` — reads/writes the "Shared study library": up to 8 recent saved outage comparisons, persisted to Postgres via Prisma. Returns `503` if no database is configured (see [Database setup](#database-setup-optional)).
- `GET /api/health` — deployment health check.

These endpoints accept no real sensor readings or equipment commands, and their outputs are model results, not field forecasts. The same Next.js app serves the UI and API routes, so deploying the app also deploys this backend. Locally, run `npm run dev`, then check `http://localhost:3000/api/health`; the production deployment uses the same endpoints.

---

## Project structure

```
prisma/
  schema.prisma             ResilienceStudy model (see Database setup)
  migrations/
src/
  app/
    api/
      health/route.ts         deployment health check
      simulation/
        resilience/route.ts   stateless outage-comparison endpoint
        studies/route.ts       saved-comparison library (reads/writes Postgres)
    page.tsx                 landing page (the pitch)
    dashboard/
      layout.tsx              sidebar, top bar, SimProvider
      page.tsx                Overview
      power/page.tsx          Power & energy
      water-feed/page.tsx     Water & feed
      devices/page.tsx        Devices: registry, issue/part/technician requests
      alerts/page.tsx         Alerts
      report/page.tsx         printable day report
      settings/page.tsx       assumptions, notifications, data export
    globals.css              theme colours + scene animations
    icon.svg                 favicon
  components/
    Logo.tsx
    sim/
      *Page.tsx              one component per dashboard route, named above
      EventFeed.tsx           simulated controller event log
      DayChart.tsx            day chart (temp/NH3/CO2/humidity/pen water/diesel)
      PowerFlowDiagram.tsx    grid/solar/battery/generator flow diagram
      TrendChart.tsx          14-day diesel-cost trend
      Sidebar.tsx, TopBar.tsx, MobileNav.tsx   navigation chrome
  lib/
    sim/
      engine.ts           orchestrates one day: decisions, dispatch order, narration
      energy.ts           where the power comes from: generator, dispatch, battery, fuel
      animals.ts          what heat, air quality, water and feed do to the house and birds
      results.ts          day summaries and the monthly projection
      history.ts          the 14-day trend, built from the two simulated scenarios
      maintenance.ts      generator service-interval tracking
      util.ts             shared constants and small helpers
      farm.ts             all farm parameters and assumptions in one place
      scenarios.ts        heatwave, worst day, ordinary day, rainy day
      types.ts
    format.ts             naira formatting, temperature colours
    prisma.ts             lazy Prisma client (null if DATABASE_URL isn't set)
scripts/
  report.ts               prints a text report of every scenario (npm run sim:report)
docs/
  HOW-IT-WORKS.md         how the model works, its limits, and likely questions
src/lib/sim/engine.test.ts focused tests for model behavior and invariants
```

To change the farm (number of birds, battery size, solar, generator, diesel price…), edit `src/lib/sim/farm.ts`. To change a scenario (temperatures, when the grid fails, the generator breakdown), edit `src/lib/sim/scenarios.ts`.

**Read `docs/HOW-IT-WORKS.md` before presenting.** It explains every part of the model in plain language and lists the questions a judge is likely to ask.

## Tech

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui for interactive chrome (sidebar, dialogs, tables, forms) · hand-drawn SVG for the simulation's own charts and diagrams (no chart library).

## Scope and evidence note

All simulated figures (thermal behaviour, fuel use, mortality, prices and projected savings) are **illustrative model outputs**, not field measurements. The 30-day shadow-mode period is a proposed deployment step; no real farm is currently connected or enrolled. See [HOW-IT-WORKS.md](./docs/HOW-IT-WORKS.md) for limitations, a deployment validation plan, and the assumptions that must be tested before making performance claims.
