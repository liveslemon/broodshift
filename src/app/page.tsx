import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { fmtClock, runDay } from "@/lib/sim/engine";
import { DEFAULT_ASSUMPTIONS, FARM } from "@/lib/sim/farm";
import { SCENARIOS } from "@/lib/sim/scenarios";

// A frame from the simulation for the hero: 11:30 on an ordinary day, grid down, running on solar + battery
const hero = runDay("broodshift", SCENARIOS.ordinary, DEFAULT_ASSUMPTIONS).frames[138];

const STATS: { big: string; small: string; src: string; href?: string }[] = [
  {
    big: "₦1,362 → ₦3,277",
    small: "per litre of diesel, January to May 2026",
    src: "NBS Diesel Price Watch",
    href: "https://www.legit.ng/business-economy/energy/1716140-nbs-diesel-price-rises-8640-n3277litre-2026/",
  },
  {
    big: "3 collapses",
    small: "of the national grid in about a month (29 Dec 2025 to 27 Jan 2026)",
    src: "Daily Trust, TCN data",
    href: undefined,
  },
  {
    big: "320 of 4,000",
    small: "birds one Sokoto farmer lost in a single heat period, while spending ₦20,000 a day on diesel",
    src: "ICIR",
    href: undefined,
  },
  {
    big: "180 million",
    small: "birds in Nigeria's poultry sector; about 40 million in commercial houses",
    src: "Poultry Association of Nigeria; CSIRO",
    href: undefined,
  },
];

const LOOP = [
  {
    n: "01",
    title: "Sense",
    body: "Sensors in the house read temperature, humidity, ammonia and water flow. Clamps on each circuit see where every watt goes: grid, solar, battery or diesel.",
  },
  {
    n: "02",
    title: "Forecast",
    body: "Each morning Broodshift combines the weather forecast with this farm's own outage history to predict today's heat peak and when the grid is likely to fail.",
  },
  {
    n: "03",
    title: "Decide",
    body: "An optimiser plans the day: what to run early, how cold to pre-cool, how much to charge the battery, and the exact moment diesel is worth burning. Bird safety is a hard limit.",
  },
  {
    n: "04",
    title: "Act",
    body: "The edge controller switches fans, pumps and loads, and starts the generator only when needed. Safety rules run locally, so the house stays protected even without internet.",
  },
];

const DAY = [
  ["05:00", "Forecast: 39 °C peak, 70% chance the grid fails after 13:00. Feeding moved to the cool hours."],
  ["08:00", "Electrolytes + vitamin C added to the drinking water for the hot day ahead."],
  ["09:00", "Charges the battery and fills the overhead tank while grid power is still here."],
  ["09:30", "Moves the 7 kW feed mill off the afternoon, when the grid is likely to be gone."],
  ["10:00", "Pre-cools the house to store cold in its walls, floor and water."],
  ["13:30", "Grid collapses. The house coasts on solar, battery and stored cool. Egg-room AC paused."],
  ["17:55", "Starts the generator on purpose, near full load, for 35 minutes."],
  ["18:00", "Pen 3's water meter flags a sudden one-pen drop: a blocked drinker line, fixed 30 minutes later."],
];

const MODULES: { title: string; body: string; diff?: boolean }[] = [
  { title: "Climate", body: "Temperature, humidity, fans and evaporative pads. Keeps the house in the comfort band without wasting evaporative cooling on air that's already humid." },
  { title: "Air quality", body: "Ammonia and CO₂, with a ventilation floor that rises on its own when either one creeps up — minimum airflow for air quality, not just heat." },
  { title: "Water", body: "Per-pen water meters, the overhead tank, and electrolyte + vitamin C dosing on hot days." },
  { title: "Feed", body: "Meal timing and intake. On hot days, feeding moves to the cool hours so digestion heat doesn't stack on top of a heat peak." },
  { title: "Energy", body: "Grid, solar, battery and diesel, coordinated with everything above. This is the difference: it decides when to spend energy to protect birds at the lowest cost.", diff: true },
];

type Mark = "yes" | "no" | "part";
const COMPARE: { name: string; what: string; cells: Mark[]; us?: boolean }[] = [
  { name: "Farm Support Innovation (PenKeep)", what: "Measures temperature, humidity, ammonia and CO₂; controls fans and heaters", cells: ["yes", "no", "no", "no"] },
  { name: "PowerLabs, enee.io", what: "Energy switching and monitoring for businesses", cells: ["no", "no", "yes", "no"] },
  { name: "Solar installers and PPAs", what: "Solar and battery hardware, no intelligence layer", cells: ["no", "no", "part", "no"] },
  { name: "Broodshift", what: "Energy-aware climate, air, water and feed autopilot", cells: ["yes", "yes", "yes", "yes"], us: true },
];
const COMPARE_COLS = ["Climate & air quality control", "Water & feed automation", "Energy-aware decisions", "Paid from verified savings"];

function MarkIcon({ m }: { m: Mark }) {
  if (m === "yes")
    return (
      <svg aria-hidden="true" viewBox="0 0 16 16" className="mx-auto inline size-3.5 align-[-2px]">
        <circle cx="8" cy="8" r="6.5" fill="#4c7a3f" />
      </svg>
    );
  if (m === "part")
    return (
      <svg aria-hidden="true" viewBox="0 0 16 16" className="mx-auto inline size-3.5 align-[-2px]">
        <circle cx="8" cy="8" r="6.5" fill="none" stroke="#d9a441" strokeWidth="1.5" />
        <path d="M8 1.5 A6.5 6.5 0 0 1 8 14.5 Z" fill="#d9a441" />
      </svg>
    );
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="mx-auto inline size-3.5 align-[-2px]">
      <circle cx="8" cy="8" r="6.5" fill="none" stroke="#879b80" strokeWidth="1.5" />
    </svg>
  );
}

function Tag({ children, tone = "sage" }: { children: ReactNode; tone?: "amber" | "clay" | "sage" }) {
  const cls = tone === "amber" ? "text-yolk" : tone === "clay" ? "text-heat" : "text-cool";
  return <p className={`font-mono text-xs uppercase tracking-widest ${cls}`}>{children}</p>;
}

export default function Home() {
  return (
    <div className="grain overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-md bg-ivory px-4 py-3 font-semibold text-forest focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <nav aria-label="Primary navigation" className="sticky top-0 z-40 bg-forest text-ivory shadow-lg shadow-black/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 px-5 py-3">
          <Link href="/" aria-label="Broodshift home" className="rounded-sm text-ivory focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-yolk">
            <Logo />
          </Link>
          <Link
            href="/dashboard"
            className="rounded-full bg-yolk px-4 py-2 text-sm font-semibold text-ink transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ivory"
          >
            Explore the demo
          </Link>
          <ul className="order-3 flex w-full flex-wrap gap-x-5 gap-y-2 border-t border-ivory/10 pt-2 text-sm text-sage md:order-none md:w-auto md:border-0 md:pt-0">
            {[
              ["The idea", "#insight"],
              ["How it works", "#how"],
              ["Market", "#market"],
              ["Business", "#business"],
              ["Architecture", "#architecture"],
            ].map(([label, href]) => (
              <li key={href} className="shrink-0">
                <a
                  href={href}
                  className="rounded-sm transition hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-yolk"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      {/* hero: full-bleed photo */}
      <header className="relative flex min-h-[86vh] items-end overflow-hidden bg-forest">
        <Image
          src="/images/generator-fans.jpg"
          alt="A standby diesel generator beside a commercial poultry house's tunnel fans, feed bin and water tank"
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-forest via-forest/70 to-forest/10" />
        <div className="relative mx-auto w-full max-w-6xl px-5 pb-16 pt-32">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-sage">
            <span className="rounded-full border border-ivory/20 px-2 py-0.5 text-ivory/80">
              Simulation demo · no farm connected
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-yolk" /> Energy-aware climate autopilot for poultry farms
            </span>
            <span className="text-sage/50">—</span>
            <span>{fmtClock(hero.t)}, grid down, running on solar + battery</span>
          </div>
          <h1 className="mt-5 max-w-3xl text-5xl font-semibold leading-[1.02] tracking-tight text-ivory md:text-7xl">
            The autopilot for <span className="text-yolk">poultry houses.</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-ivory/80">
            Broodshift is a proposed controller for poultry-house climate, air, water, feed and energy. This prototype explores
            how forecasting and coordinated power management could protect bird welfare while reducing diesel use.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-5">
            <Link href="/dashboard" className="rounded-md bg-yolk px-6 py-3 font-semibold text-ink transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ivory">
              Explore the simulation →
            </Link>
            <a href="#how" className="rounded-sm text-ivory/80 underline decoration-ivory/30 underline-offset-4 hover:text-ivory hover:decoration-ivory/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-yolk">
              How it works
            </a>
          </div>
          <div className="mt-12 flex max-w-2xl flex-wrap border-t border-ivory/15 pt-5">
            {[
              ["Inside", `${hero.tIn.toFixed(1)}°C`, `outside ${hero.tOut.toFixed(1)}°C`],
              ["Ammonia", `${Math.round(hero.nh3)} ppm`, `limit ${FARM.nh3LimitPpm}`],
              ["Battery", `${Math.round(hero.socPct * 100)}%`, "solar + battery"],
              ["Diesel today", `${hero.dieselL.toFixed(1)} L`, "0 unplanned"],
            ].map(([label, value, sub], i) => (
              <div key={label} className={`w-1/2 py-2 pr-4 sm:w-auto sm:flex-1 ${i > 0 ? "sm:border-l sm:border-ivory/15 sm:pl-5" : ""}`}>
                <div className="text-[10.5px] uppercase tracking-wider text-sage">{label}</div>
                <div className="font-mono text-lg font-semibold leading-tight text-ivory">{value}</div>
                <div className="mt-0.5 text-[11px] text-ivory/55">{sub}</div>
              </div>
            ))}
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1}>
      {/* stats */}
      <section className="border-b border-line bg-panel">
        <h2 className="sr-only">Poultry sector context</h2>
        <div className="mx-auto grid max-w-6xl gap-px px-5 sm:grid-cols-2 lg:grid-cols-4">
          {STATS.map((s) => (
            <div key={s.big} className="py-7 pr-6">
              <div className="text-3xl font-semibold tracking-tight text-fg">{s.big}</div>
              <p className="mt-1 text-sm leading-snug text-muted">{s.small}</p>
              {s.href ? (
                <a href={s.href} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block rounded-sm font-mono text-[11px] text-dim hover:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cool">
                  Source: {s.src} ↗
                </a>
              ) : (
                <span className="mt-2 inline-block font-mono text-[11px] text-dim">Source: {s.src}</span>
              )}
            </div>
          ))}
        </div>
        <p className="border-t border-line px-5 py-3 text-[11px] text-dim">
          Figures as reported by the cited outlets; not independently verified by Broodshift. Linked where the original
          article was available online at time of writing.
        </p>
      </section>

      {/* problem — dark band with photo */}
      <section className="relative overflow-hidden bg-forest py-20 text-ivory">
        <div className="mx-auto max-w-6xl px-5">
          <Tag tone="amber">The problem</Tag>
          <h2 className="mt-3 max-w-3xl text-3xl font-semibold tracking-tight md:text-4xl">
            Commercial poultry farms run on a messy mix of grid, generator and solar that nobody coordinates.
          </h2>
          <div className="relative mt-8 aspect-[21/9] overflow-hidden rounded-2xl">
            <Image
              src="/images/hens-eggs.jpg"
              alt="Layers feeding at the trough in a battery-cage poultry house, eggs collecting on the belt"
              fill
              sizes="(min-width: 1024px) 1152px, 100vw"
              className="object-cover"
            />
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              ["The grid fails without warning", "Collapses and long cuts arrive at the worst time: hot afternoons, when fans matter most.", "sage"],
              ["Diesel is the shock variable", "Generators get started out of habit and left running \"just in case\", often at inefficient low load.", "clay"],
              ["Heat kills birds and eggs", "When fans stop in a sealed house, temperature climbs within minutes. Egg output drops from 5 crates to 3 on hot days.", "amber"],
            ].map(([t, b, tone]) => (
              <div key={t} className="rounded-2xl border border-ivory/15 bg-ink/40 p-6 backdrop-blur">
                <div className={`h-1 w-10 rounded-full ${tone === "clay" ? "bg-heat" : tone === "amber" ? "bg-yolk" : "bg-cool"}`} />
                <h3 className="mt-4 text-lg font-semibold">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ivory/75">{b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* what Broodshift controls */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <Tag tone="sage">What Broodshift controls</Tag>
        <h2 className="mt-3 max-w-3xl text-3xl font-semibold tracking-tight text-fg md:text-4xl">
          Five systems, run as one problem.
        </h2>
        <div className="mt-10 grid gap-4 md:grid-cols-5">
          {MODULES.map((m) => (
            <div
              key={m.title}
              className={`rounded-2xl border p-5 ${m.diff ? "border-yolk/50 bg-yolk-soft" : "border-line bg-panel"}`}
            >
              {m.diff && <div className="mb-2 inline-block rounded-full bg-yolk/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-heat">The difference</div>}
              <h3 className="font-semibold text-fg">{m.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{m.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* insight */}
      <section id="insight" className="scroll-mt-28 border-y border-line bg-panel-2/60">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 lg:grid-cols-2">
          <div>
            <Tag tone="clay">The energy difference</Tag>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-fg md:text-4xl">Every poultry farm already owns three batteries.</h2>
            <p className="mt-4 leading-relaxed text-muted">
              Climate and air-quality control exist elsewhere. What nobody else does is treat bird safety and energy cost
              as <em className="text-fg">one</em> problem. Broodshift charges all three stores while power is cheap, then
              spends them when the grid fails, so diesel becomes the last resort instead of the first reflex.
            </p>
            <p className="mt-4 text-sm text-dim">
              Named after the broody hen, who keeps her chicks at the right temperature with no generator at all.
            </p>
            <div className="relative mt-6 aspect-[4/3] overflow-hidden rounded-2xl border border-line">
              <Image
                src="/images/solar-roof.jpg"
                alt="Solar panels mounted on a poultry house roof, feed silos in the background"
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
            </div>
          </div>
          <div className="grid gap-3">
            {[
              ["The battery bank", "Charged from grid and solar before the predicted outage, and kept in reserve for the fans.", "leaf"],
              ["The building itself", "Pre-cooled to 23 °C in the morning. Walls, floor and slab absorb heat later, so the house coasts.", "cool"],
              ["The overhead water tank", "Filled to 100% while power is cheap, so the borehole pump never needs diesel.", "cool"],
            ].map(([t, b, c], i) => (
              <div key={t} className="flex gap-4 rounded-2xl border border-line bg-panel p-5">
                <div
                  className={`grid size-10 shrink-0 place-items-center rounded-xl font-mono text-sm font-semibold ${c === "leaf" ? "bg-leaf/15 text-leaf" : "bg-cool/15 text-cool"}`}
                >
                  {i + 1}
                </div>
                <div>
                  <h3 className="font-semibold text-fg">{t}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{b}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* how it works */}
      <section id="how" className="scroll-mt-28 mx-auto max-w-6xl px-5 py-20">
        <Tag tone="sage">How it works</Tag>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight text-fg md:text-4xl">A control loop that thinks ahead.</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-4">
          {LOOP.map((s) => (
            <div key={s.n} className="rounded-2xl border border-line bg-panel p-6">
              <div className="font-mono text-sm text-dim">{s.n}</div>
              <h3 className="mt-3 text-xl font-semibold text-fg">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{s.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 grid gap-8 rounded-3xl border border-line bg-panel p-6 md:p-10 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <div className="relative mb-6 aspect-[9/16] max-h-80 overflow-hidden rounded-2xl border border-line">
              <Image
                src="/images/cage-interior.jpg"
                alt="Tiered battery cages inside a poultry house, birds in every row"
                fill
                sizes="(min-width: 1024px) 420px, 100vw"
                className="object-cover"
              />
            </div>
            <h3 className="text-2xl font-semibold text-fg">A heatwave day, with Broodshift</h3>
            <p className="mt-3 text-muted">
              39 °C, and the grid collapses at 13:30. In the simulation, the typical farm burns 26 litres of diesel. Broodshift
              burns 4, and keeps the house at the same temperature.
            </p>
            <Link href="/dashboard" className="mt-6 inline-block rounded-full bg-yolk px-5 py-2.5 text-sm font-semibold text-ink hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cool">
              Explore the simulation →
            </Link>
          </div>
          <ol className="space-y-3">
            {DAY.map(([t, b]) => (
              <li key={t} className="flex gap-4">
                <time dateTime={t} className="w-12 shrink-0 font-mono text-sm text-heat">{t}</time>
                <span className="text-sm leading-relaxed text-muted">{b}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* market */}
      <section id="market" className="scroll-mt-28 border-y border-line bg-panel-2/60">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <Tag tone="sage">Where Broodshift fits</Tag>
          <h2 className="mt-3 max-w-3xl text-3xl font-semibold tracking-tight text-fg md:text-4xl">
            Poultry climate tools don’t manage energy. Energy tools don’t know about birds.
          </h2>
          <div className="relative mt-8 aspect-[16/7] overflow-hidden rounded-2xl border border-line">
            <Image
              src="/images/farm-complex.jpg"
              alt="Aerial view of a large commercial poultry farm complex with multiple houses, feed silos and an office building"
              fill
              sizes="(min-width: 1024px) 1152px, 100vw"
              className="object-cover"
            />
          </div>
          <div
            role="region"
            aria-label="Competitor feature comparison"
            tabIndex={0}
            className="mt-8 contain-paint overflow-x-auto rounded-2xl border border-line bg-panel focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cool"
          >
            <table className="w-full min-w-[720px] text-sm">
              <caption className="sr-only">Comparison of poultry climate, water, feed, energy and savings capabilities</caption>
              <thead className="bg-forest text-left text-xs text-sage">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Provider</th>
                  {COMPARE_COLS.map((c) => (
                    <th key={c} scope="col" className="px-4 py-3 text-center font-medium text-ivory/90">{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {COMPARE.map((r) => (
                  <tr key={r.name} className={`border-t border-line ${r.us ? "bg-yolk-soft" : ""}`}>
                    <th scope="row" className="px-4 py-3 text-left font-normal">
                      <div className={`font-medium ${r.us ? "text-heat" : "text-fg"}`}>{r.name}</div>
                      <div className="text-xs text-muted">{r.what}</div>
                    </th>
                    {r.cells.map((m, i) => (
                      <td key={i} className="px-4 py-3 text-center text-lg">
                        <MarkIcon m={m} />
                        <span className="sr-only">{m === "yes" ? "Yes" : m === "part" ? "Partly" : "No"}</span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-dim">
            Filled = yes, half = partly, empty = no. Based on public product information, November 2026. PenKeep (Farm Support
            Innovation) is a strong, honest comparison: it measures temperature, humidity, ammonia and CO₂ and controls fans
            and heaters, and won the ₦100m InnovateNaija prize in 2026. It doesn&apos;t automate water or feed, and it doesn&apos;t
            choose between grid, solar, battery and diesel — which is also a natural integration point, not just competition.
          </p>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              ["First customers", "Commercial layer farms with 5,000–50,000 birds, a generator, and grid or solar. Starting in Ogun, Oyo and the Lagos fringe."],
              ["Beachhead market", "About 40 million birds live in commercial, intensive houses in Nigeria. Every one of those houses needs fans, water and light through every outage."],
              ["Channels", "Solar installers who need a reason to sell batteries to farms, feed and day-old-chick suppliers who visit weekly, and PAN state chapters."],
            ].map(([t, b]) => (
              <div key={t} className="rounded-2xl border border-line bg-panel p-6">
                <h3 className="font-semibold text-fg">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* business */}
      <section id="business" className="scroll-mt-28 mx-auto max-w-6xl px-5 py-20">
        <Tag tone="clay">Business model</Tag>
        <h2 className="mt-3 max-w-4xl text-3xl font-semibold tracking-tight text-fg md:text-4xl">A proposed model that aligns payment with verified farm savings.</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            ["Shadow mode", "Free, 30 days", "Broodshift watches the farm and reports what it would have saved. This builds trust and calibrates the model to the house.", false],
            ["Autopilot", "30% of verified savings", "Broodshift takes control. A monthly report shows litres avoided and birds protected. A small monthly floor covers support.", true],
            ["Retrofit kit", "₦350k–600k per house", "Sensors, an ESP32 controller and relay interface, installed by partner installers. Works with the farm's existing generator, inverter and solar.", false],
          ].map(([t, price, b, hl]) => (
            <div key={t as string} className={`rounded-2xl border p-6 ${hl ? "border-yolk/50 bg-yolk-soft" : "border-line bg-panel"}`}>
              <h3 className="text-lg font-semibold text-fg">{t}</h3>
              <div className={`mt-1 font-mono text-sm ${hl ? "text-heat" : "text-cool"}`}>{price}</div>
              <p className="mt-3 text-sm leading-relaxed text-muted">{b}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 max-w-3xl text-sm text-muted">
          Later revenue: multi-farm licences for large operators, solar sizing referrals (the data proves the business case for
          more panels), and anonymised benchmarks for feed mills, insurers and banks, only with farmer consent.
        </p>
        <p className="mt-3 max-w-3xl text-xs text-dim">
          Proposed model, not a finalised commercial term: &ldquo;verified savings&rdquo; during shadow mode means diesel/grid
          spend and bird losses measured against that same farm&apos;s own pre-Broodshift baseline, metered the same way
          before and after.
          The 30% figure and ₦350k–600k retrofit range are indicative, pending pilot validation with real farms.
        </p>
      </section>

      {/* architecture */}
      <section id="architecture" className="scroll-mt-28 border-y border-line bg-panel-2/60">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <Tag tone="sage">Production architecture</Tag>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-fg md:text-4xl">Built to keep working when the internet doesn’t.</h2>
          <div className="mt-10 grid items-stretch gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr]">
            {[
              ["In the house", "Temperature, humidity and ammonia sensors · water-flow meters per pen · current clamps on each circuit · generator fuel level"],
              ["Edge controller", "ESP32 + relays. Runs the safety rules locally: fans never stop because the cloud is down"],
              ["Broodshift cloud", "MQTT ingest · FastAPI · PostgreSQL time-series · weather + outage forecaster · optimiser"],
              ["The farmer", "Next.js dashboard · WhatsApp and SMS alerts · monthly savings report"],
            ].flatMap(([t, b], i, arr) => {
              const card = (
                <div key={t} className="rounded-2xl border border-line bg-panel p-5">
                  <h3 className="font-semibold text-fg">{t}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{b}</p>
                </div>
              );
              return i < arr.length - 1
                ? [card, <div key={`${t}-a`} className="hidden items-center text-2xl text-heat md:flex">→</div>]
                : [card];
            })}
          </div>
          <p className="mt-5 text-sm text-dim">
            This prototype runs the whole stack as a simulation in the browser: the same forecaster, decision rules and physics,
            with simulated sensors.
          </p>
        </div>
      </section>

      {/* roadmap */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <Tag tone="sage">Next 12 months</Tag>
        <h2 className="mt-3 max-w-3xl text-3xl font-semibold tracking-tight text-fg md:text-4xl">
          From prototype to pilot, one measured step at a time.
        </h2>
        <div className="mt-6 grid gap-4 md:grid-cols-4">
          {[
            ["Month 0–1", "Prototype + 10 farmer interviews to check generator hours, diesel spend and heat losses."],
            ["Month 2–4", "Shadow-mode pilots on 3 farms. Calibrate the thermal model with real data."],
            ["Month 5–8", "First 5–10 paid savings-share contracts. Apply to InnovateNaija 2027 and energy-access funds."],
            ["Month 9–12", "30–50 houses. Publish an impact report. Partner with a solar financier."],
          ].map(([t, b]) => (
            <div key={t} className="border-l-2 border-yolk/60 pl-4">
              <div className="font-mono text-sm text-heat">{t}</div>
              <p className="mt-1 text-sm leading-relaxed text-muted">{b}</p>
            </div>
          ))}
        </div>
        <p className="mt-10 text-muted">
          <span className="text-fg">The bigger vision:</span> the same engine runs hatcheries, cold rooms and greenhouses: any
          building where something alive or perishable depends on power that Nigeria can’t guarantee.
        </p>
      </section>

      {/* CTA */}
      <section className="bg-forest py-20 text-ivory">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 md:flex-row md:items-center">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight">See it for yourself.</h2>
            <p className="mt-2 text-sage">Climate, air, water, feed and energy for one house, live on one screen.</p>
          </div>
          <Link href="/dashboard" className="rounded-full bg-yolk px-6 py-3 font-semibold text-ink hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ivory">
            Explore the simulation →
          </Link>
        </div>
      </section>
      </main>

      <footer className="border-t border-line bg-panel">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-8 text-xs text-dim md:flex-row md:items-center md:justify-between">
          <Logo className="opacity-90" />
          <span>Prototype for the Innovation and New Technologies CA, School of Science and Technology, Pan-Atlantic University.</span>
          <span>Simulation figures are modelling assumptions.</span>
        </div>
      </footer>
    </div>
  );
}
