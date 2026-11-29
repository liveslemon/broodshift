# How Broodshift works (and how the simulation works)

This explains every part of the prototype in plain language, so you can answer any question about it. Read it once before the presentation.

---

## 1. The idea in one paragraph

Broodshift is a proposed controller for **climate, air quality, water, feed and energy** in a poultry house. This prototype tests a product hypothesis: coordinating those decisions with the farm's grid, solar, battery and generator could reduce fuel use without compromising bird welfare. Its deterministic scenarios compare two rule sets under identical assumed conditions. They are illustrative model outputs, not field evidence. Competitor and market claims in the pitch should be backed by current primary sources before submission.

1. **charges three stores while power is cheap:** the battery, the building itself (pre-cooling), and the overhead water tank;
2. **moves flexible loads** (the feed mill, and on hot days the birds' meals themselves) to hours when the grid is up and the air is cooler;
3. **keeps a ventilation floor** that rises on its own when ammonia or CO₂ creep up, independent of whether the birds are hot;
4. **doses electrolytes and vitamin C** on hot days, and reads per-pen water meters to catch a blocked drinker line in 30 minutes instead of overnight;
5. **coasts through outages** on solar, battery and stored cool, pausing non-essential loads;
6. **burns diesel only on purpose**, when the battery or the birds truly need it, and runs the generator near full load so every litre also recharges the battery.

Energy-awareness is Broodshift's differentiator, not its whole job: competitors already do climate and air-quality monitoring well. The pitch line: **"The autopilot for poultry houses."**

---

## 2. What the simulation is

`src/lib/sim/engine.ts` simulates one 24-hour day in **5-minute steps** (288 steps). It runs the same day **twice**:

- **Typical farm:** realistic habits (explained in section 5).
- **Broodshift:** the forecast-aware controller.

Both farms have exactly the same house, birds, weather, solar panels, battery and generator. **Only the decisions differ.** That is the fairest possible comparison: any difference in diesel, temperature or dead birds comes from the decisions alone.

The whole day is calculated in the browser, then replayed through its frames at an ambient pace (about one simulated hour per ten seconds). The dashboard can pause playback; the guided walkthrough starts at 12:45 on the worst-day scenario. It does not provide arbitrary scrubbing or historical farm playback.

No sensors, controller hardware, or real shadow-mode farm are connected. A stateless server API runs the dashboard's outage counterfactual; it stores no farm records and accepts no equipment commands. “Live” refers only to the changing position in this client-side simulation.

---

## 3. The farm (`src/lib/sim/farm.ts`)

| Thing | Value | Why |
|---|---|---|
| Birds | 10,000 layers | A typical mid-sized commercial layer house |
| Solar | 15 kWp | A common farm installation |
| Battery | 40 kWh, max 15 kW, never below 15% | Protects battery life |
| Generator | 24 kW (30 kVA) | The size usually quoted for a 10,000-layer farm |
| Cooling (tunnel fans + pads) | 12 kW at full power | |
| Feed mill | 7 kW, must run 2 h a day | The main flexible load |
| Egg-room AC | 2 kW | Can pause for a few hours |
| Water pump | 3 kW, 2,000 L/h, into a 5,000 L tank | |
| Diesel | ₦1,800/L | Conservative. NBS reported ₦3,277/L in May 2026; depot prices later eased to around ₦1,800 |
| Grid tariff | ₦150/kWh | Assumption |
| Hen value / crate of eggs | ₦9,000 / ₦5,500 | Assumptions. All four prices can be changed live under **Assumptions** |

---

## 4. The physics

### 4.1 House temperature (a two-node thermal model)

The house is modelled as two things that hold heat:

- **the air** inside the house (heats and cools fast), and
- **the thermal mass:** floor slab, walls, equipment and water (heats and cools slowly).

Every 5 minutes the air temperature changes by:

```
change in air temp per hour =
    0.6 × (outside − air)              heat leaking in through walls and roof
  + 8 × (birds alive / 10,000)          body heat of the flock
  + 0.8 × (mass − air)                 the mass warming or cooling the air
  − 4 × cooling level × (air − (outside − 10))   fans + evaporative pads
```

and the mass follows the air slowly: `change in mass temp per hour = 0.12 × (air − mass)`.

What this means in practice:

- With **fans at full power**, the house settles about 7 °C below outside air. At 39 °C outside, it settles around 32 °C.
- With **fans off**, 10,000 birds heat a sealed house by about 8–10 °C per hour. That's why a fan failure at peak heat is so dangerous.
- **Pre-cooling** cools the mass in the morning. Later, the cool mass soaks up heat from the air, which is the "thermal battery" effect.

Honest note: at 39 °C outside you can't store a huge amount of cool. In the simulation, pre-cooling keeps Broodshift's house about 1–1.5 °C cooler in the late morning. **Most of the savings come from the battery strategy and load shifting**, not from pre-cooling alone. Say so if asked: it's a strength to know where the value comes from.

### 4.2 Air quality: ammonia and CO2 (modelling assumptions)

The house air is treated as one well-mixed volume (no separate pens for air, only for water — see 4.4). Two gases are tracked:

- **Air changes per hour** = 25 × ventilation level (the same 0–1 fan level used for cooling) + 0.4 leakage, always present even with the fans off.
- **Ammonia:** `d(NH3)/dt = generation − air changes × NH3`, where generation = 45 ppm/h × max(0.3, 1 + 0.05 × (air temp − 25)) × litter wetness, and litter wetness = 0.6 + 1.2 × max(0, indoor RH − 65%). Hotter, wetter litter makes more ammonia; more airflow clears it faster.
- **CO2:** `d(CO2)/dt = 5,500 ppm/h × (birds alive ÷ 10,000) − air changes × (CO2 − 420)`, floored at 420 ppm (outdoor baseline).
- **Limits:** 25 ppm NH3, 3,000 ppm CO2 — standard poultry-house thresholds. The simulation tracks minutes above each limit and the day's peak.
- **Broodshift's ventilation floor** rises on its own: `max(0.12, 0.12 + (NH3 − 12)/25, 0.12 + (CO2 − 2200)/3000)`. The fan level is the larger of this floor and whatever heat alone would need — so on a cool, stuffy night the fans still run for air quality, not temperature.
- **The typical farm's habit** is curtains down at night and in the rain, with a ventilation floor of just 0.04 (versus 0.12 open) and a fan setpoint of 29.5 °C instead of 28 °C — a comfort habit, not an air-quality decision. This is exactly when ammonia and CO2 build up fastest.
- **Egg effect:** while ammonia is above 25 ppm, the house loses an extra 4% of that hour's eggs (stress reduces lay).

Honest note: 45 ppm/h and the litter-wetness formula are assumptions tuned to behave the way deep-litter houses are commonly described (ammonia climbs with heat and wet litter, clears with airflow), not a measured curve for a specific house. A real deployment calibrates them against an actual NH3 sensor.

### 4.3 Humidity and evaporative pads (modelling assumptions)

- **Outdoor RH** follows a daily curve: humid at night, driest at the afternoon heat peak (opposite phase from temperature).
- **Pad effectiveness** = clamp((1 − outdoor RH) / 0.45, 0.15, 1). Evaporative pads work by evaporation, so they do less on a humid day — this is physically real, not just a Broodshift trick.
- **Pads wanted** once the heat-driven fan level is above 25% — pads are a heat response, not run continuously.
- **Broodshift keeps pads off** when indoor RH is already above 80% and the air is below 28 °C: adding more moisture to already-damp air helps nobody, and bird temperature always comes first (if it's genuinely hot, pads turn on regardless of humidity). The typical farm has no such rule.
- **Indoor RH** relaxes toward outdoor RH + 5%, plus a pad humidification term, minus a drying term from ventilation, clamped 30–98%, at a rate of 3×/hour (a first-order lag, not an instant jump).

### 4.4 Water, pens and dosing (modelling assumptions)

- Drinking water is split equally across the house's 4 pens, each with a real-time meter in the Broodshift model.
- **Drinker-line fault:** every scenario includes a pen 3 line that partially blocks at 17:30, dropping that pen to 72% of normal flow. The farm loses 30% of that pen's eggs while it's blocked — a stress effect, not just a water-balance one.
- **Broodshift detects it**: if a pen drinks under 80% of the other pens' average for 30 continuous minutes, it raises an alert naming the pattern ("sudden, in one pen, so it looks like a blocked line, not disease") and staff fix it 30 minutes later.
- **The typical farm has no per-pen meters**, so the same fault goes unnoticed until the next morning's walk.
- **Dosing:** on hot days (forecast peak ≥ 36 °C), Broodshift adds electrolytes and vitamin C to the water from 08:00 to 19:00. While dosing, heat-related mortality and the heat egg-drop are both multiplied by 0.65. This is an assumption based on common poultry-industry practice, not a result measured in this model — see the judge questions below.

### 4.5 Feed and digestion heat (modelling assumptions)

- Layers eat about 115 g/bird/day either way — Broodshift changes *when*, not *how much*.
- **The typical farm** feeds three times out of habit: 06:00, 12:00, 17:00, 45 minutes each.
- **Broodshift on hot days** moves to four shorter windows in the cool hours — 05:00, 09:00, 17:30, 19:15 — with nothing between 10:00 and 17:00, so birds aren't digesting through the heat peak.
- **Digestion heat:** for 3 hours after a meal, bird body heat is boosted by up to 20% (tapering linearly to zero), because digestion itself generates heat. Feeding at the wrong time stacks this on top of whatever the weather is already doing.

### 4.6 Birds

| House air | Effect in the model |
|---|---|
| below 32 °C | comfortable |
| above 32 °C | heat stress: counted in "minutes above 32 °C", egg output drops |
| above 35 °C | birds start dying: mortality per hour = 0.003 × (temp − 35)² of the living flock (× 0.65 while Broodshift is dosing electrolytes) |
| water tank empty and above 28 °C | extra dehydration deaths |

Egg losses: above 30 °C, a share of the day's eggs is lost (7% per degree above 30, × 0.65 while dosing), plus an extra 4% while ammonia is above 25 ppm, plus a share lost to the blocked pen, plus the eggs that dead birds would have laid.

### 4.7 Power dispatch (every 5 minutes)

1. Solar powers the loads first.
2. **Grid up:** the grid covers the rest. Spare solar charges the battery. Broodshift may also charge the battery from the grid.
3. **Grid down, generator running:** the generator covers the rest and charges the battery with what's left over.
4. **Grid down, no generator:** the battery covers the rest, up to 15 kW and down to 15% charge. If that isn't enough:
   - the **typical inverter trips**: everything goes dark, fans included, until the grid or generator comes back;
   - **Broodshift sheds loads** in this order: egg-room AC → feed mill → office → pump → feeders → lights → (last of all) part of the cooling.

**Diesel use** follows the standard generator fuel curve used by HOMER, the widely used microgrid design tool:
`litres per hour = 0.08145 × 24 kW (rated) + 0.246 × kW actually supplied`.
This is why a generator idling at low load is wasteful: it burns about 2 L/h even when it supplies almost nothing.

---

## 5. The two controllers

### Typical farm (realistic habits)

- Fans start ramping up at **28 °C** (29.5 °C and a 0.04 ventilation floor when curtains are down — night or rain).
- **Curtains down** at night and in the rain: less airflow, out of habit, not because anyone read an ammonia sensor.
- No per-pen water meters, no humidity-aware pad logic, no feed-timing changes on hot days.
- Battery charges **only from spare solar** (common, to keep grid bills low).
- When the grid fails, the inverter runs **everything** from the battery, including the feed mill and egg-room AC.
- The feed mill runs **after lunch, 12:30–14:30**, out of habit; birds are fed 06:00, 12:00 and 17:00 regardless of the weather.
- The inverter **auto-starts the generator at 50% battery**, and it runs **until the grid returns**, needed or not.
- If the battery runs flat with no generator, the inverter shuts down and needs a reset.

### Broodshift

- **05:00 forecast:** knows the expected peak temperature and the probability and window of a grid outage. In the scenarios this is given as "70% chance of a grid cut from 13:00, learned from 60 days of this feeder's history". In a real product it would come from a weather API plus the farm's own outage log.
- **Ventilation floor:** rises on its own when ammonia or CO2 climb, independent of heat — see 4.2.
- **Pads:** stay off when the air is already humid and birds aren't hot — see 4.3.
- **Battery:** charges from the grid before a likely outage, only as much as it expects to need (outage hours × expected shortfall × 1.2, capped at full).
- **Water tank:** filled to 98% before the outage. During the outage the pump only runs if the tank falls below 15%. Per-pen meters catch a blocked line in 30 minutes — see 4.4.
- **Feed mill:** runs as soon as solar is strong and the grid is up (from 09:30), not after lunch. On hot days, the birds' own meals move to the cool hours — see 4.5.
- **Dosing:** electrolytes + vitamin C on hot days, 08:00–19:00 — see 4.4.
- **Pre-cooling:** on a hot day, the fan target drops to 23 °C for three hours before the expected outage.
- **During the outage:** target 27.5 °C (still comfortable), egg-room AC paused for up to 3 hours, non-essential loads shed first if power is short.
- **Generator:** starts only if the battery falls below 22%, or if the house is above 31 °C with the battery below 30%. When it runs, it runs at about 85% load so the extra power recharges the battery. It stops once the battery is back above 55%.

---

## 6. The four scenarios (`src/lib/sim/scenarios.ts`)

| Scenario | Weather | Grid | Extra |
|---|---|---|---|
| Heatwave | 26–39 °C | down 13:30–18:30 | |
| Worst day | 26–39 °C | down 13:30–18:30 | generator broken 14:30–17:45 |
| Ordinary day | 23–34 °C | down 11:00–12:30 and 19:00–23:00 | |
| Rainy day | 22–29 °C, 55% solar | down 16:00–20:30 (storm) | rain 02:00–09:00 and 15:30–17:00 |

Every scenario also includes a pen 3 drinker-line fault at 17:30 (see 4.4). The monthly projection (section 7) strips it out, because a blocked drinker isn't a daily event.

## 7. Illustrative results (default assumptions)

| | Typical | Broodshift |
|---|---|---|
| **Heatwave:** diesel | 26.8 L (4.8 h) | 4.1 L (0.6 h) |
| **Heatwave:** total cost of the day | ₦147,152 | ₦67,073 |
| **Worst day:** birds lost | 133 | 0 |
| **Worst day:** hottest moment | 38.5 °C | 31.6 °C |
| **Worst day:** ammonia / CO2 during the blackout | peak ≈40 ppm / ≈5,900 ppm | never climbs |
| **Ordinary day:** diesel | 14.7 L | 1.2 L |
| **Rainy day:** minutes above 25 ppm NH3 / 3,000 ppm CO2 | ≈200 min / ≈175 min | 0 / 0 |
| **Month** (8 heatwave + 22 ordinary days, no breakdowns or blocked drinkers) | | **≈ ₦870,000 saved per house** |

"Total cost of the day" = diesel + grid + value of birds lost + value of eggs lost. Energy left in the battery at midnight is credited at the grid price, because it carries into tomorrow. This stops Broodshift from looking good just by draining the battery, or bad just by charging it.

The 30% savings share would earn Broodshift about ₦260,000 per house per month, and the farmer keeps about ₦610,000.

These are reproducible outputs for the current model parameters, not forecasts or verified savings. They can change as code or assumptions change. Run `npm test` for key behavioral checks and `npm run sim:report` to print the current outputs for all four scenarios.

---

## 8. Questions a judge is likely to ask

**"Isn't this just PenKeep?"**
No. Farm Support Innovation's PenKeep is a strong product (it won the ₦100m InnovateNaija prize in 2026): it measures temperature, humidity, ammonia and CO2, and controls fans and heaters. But it doesn't automate water or feed, and it doesn't choose between grid, solar, battery and diesel. PowerLabs and enee.io do energy switching for factories, banks and hospitals, but know nothing about birds. Broodshift sits in the overlap: climate, air, water and feed together, with energy as the thing nobody else does. PenKeep is also a natural integration partner.

**"How do you measure ammonia?"**
In the real product, with an electrochemical NH3 sensor (the same class PenKeep and most poultry-climate controllers use) and a CO2 sensor, both inside the house. In this prototype, both are simulated from a well-mixed-air model (section 4.2) driven by temperature, litter wetness and airflow — not measured. The model is tuned to behave the way deep-litter houses are commonly described, not calibrated to a specific house.

**"Why not just open the curtains?"**
That's roughly what Broodshift's higher ventilation floor does — more airflow clears ammonia and CO2. The typical farm's habit of closing curtains at night and in the rain (comfort and keeping the rain out) is exactly what lets both gases build up; Broodshift's floor rises on its own when the air quality numbers say so, regardless of temperature or the weather outside the curtains.

**"Is the dosing effect proven?"**
No — it's labelled as an assumption based on common practice (electrolytes and vitamin C are widely used to reduce heat stress in layers), not a result this model derives from first principles. The 0.65 multiplier on heat mortality and egg-drop is a placeholder for "measurably better, direction and rough size assumed." A real deployment would need field trials before quoting a number that specific.

**"Where do the other numbers come from?"**
The farm parameters are intended as representative sizes, not a surveyed farm. The fuel curve uses HOMER-style coefficients. The thermal, ammonia, CO2, humidity, mortality and feed coefficients are all **modelling assumptions**, chosen to behave plausibly rather than measured from a real house. Calibration during a proposed 30-day shadow-mode pilot is future work. Never claim these prototype values are measured.

**"Why does Broodshift spend more on the grid?"**
On purpose. It buys grid power at about ₦150/kWh to charge the battery, instead of making power with diesel later at roughly ₦500/kWh (₦1,800 per litre ÷ about 3.5 kWh per litre). Spending a little more on the grid saves a lot more on diesel.

**"What if the forecast is wrong?"**
The worst case is a full battery and a cool house, which costs a little extra grid power. The safety rules never depend on the forecast: if the house gets hot, the air goes bad, or the battery gets low, Broodshift acts anyway.

**"What if the internet goes down?"**
In the real product, the safety rules (fans on above a temperature or a ppm limit, generator start on low battery) run **locally on the ESP32 controller**. The cloud only does the planning and optimisation.

**"Is the AI real?"**
The prototype's controller is a rule-based planner with a forecast, which is how you'd start in practice because it's explainable and safe. The roadmap replaces the fixed rules with an optimiser (model-predictive control) once real farm data exists. The forecasting of outages from each feeder's history is the machine-learning part.

**"How do you make money?"**
The proposed model is a free 30-day shadow mode, then a share of verified savings with a small monthly floor. Retrofit kit prices are preliminary assumptions. Neither terms nor performance have been validated with a pilot farm.

**"Why will farmers trust it?"**
Shadow mode first: Broodshift only watches and reports what it *would* have saved. A manual override is always available, and the local safety rules are fixed.

---

## 9. Limitations to admit

- One house, one day, deterministic weather. A real system faces uncertainty.
- The ammonia, CO2 and humidity models are simplified: one well-mixed air volume, no wind, no litter management beyond a wetness factor tied to humidity.
- Pens exist for water only in this prototype — air quality is modelled as one shared volume.
- The dosing effect (0.65×) and the digestion-heat boost (20%, 3-hour taper) are assumptions, not measured results — flag them as such if asked.
- Battery wear, generator maintenance and the egg-room's own temperature aren't modelled.
- The outage forecast is given to Broodshift, not learned, in this prototype.
- All prices and coefficients are assumptions you can change under **Assumptions** (pricing) or in `farm.ts` (physics).
- Cost summaries omit several real operating costs (including battery degradation, maintenance, installation, financing and downtime), so they are not profit or ROI estimates.
- The typical-farm controller is a constructed comparison baseline, not a measured representation of all farms.
- The monthly estimate assumes a fixed mix of eight heatwave and 22 ordinary days; it is not based on local weather frequencies or farm history.
- The dashboard also shows a sensitivity range using four to 12 heatwave days. This is a scenario-mix comparison, not a statistical confidence interval or a probability-based forecast.

## 10. Proposed deployment and safety plan

The dashboard's “shadow mode” language describes a **proposed product workflow**, not a running trial. Before controlling equipment on a farm:

1. **Agree on scope and consent.** Select one house with the farmer and installer. Document the controller's permitted outputs, operating hours, emergency contacts, data ownership, retention, and rollback procedure.
2. **Install read-only sensors first.** Log calibrated inside/outside temperature and humidity, NH₃ and CO₂, per-pen water flow, grid state, generator state/fuel use, battery state of charge, and relevant load power. Record units, sampling rates, sensor locations, calibration dates, and missing-data quality.
3. **Run a real shadow period.** Compare timestamp-aligned model predictions with sensor and operator logs through representative weather and outages. Do not treat this browser demo's fixed scenarios as farm history. Identify bias, missing data, sensor drift, and unsafe recommendations with the farm operator.
4. **Calibrate and report uncertainty.** Fit only parameters supported by farm measurements; reserve separate days/outages for validation. Publish error ranges and failure cases, not only average savings. Use a farmer-approved baseline and metered energy accounting before making savings claims.
5. **Keep safety local and independent.** A future controller should enforce hardwired temperature/ventilation limits locally, preserve manual control, and fail to a documented safe state on sensor disagreement, stale data, communications loss, watchdog timeout, or actuator fault. Forecasts and cloud services must never be the sole source of bird-safety decisions.
6. **Commission incrementally.** Start with operator-approved recommendations, then supervised low-risk actions, one actuator at a time. Verify interlocks, alarms, emergency stop, power-loss behavior and rollback with the installer before enabling autonomous operation.
7. **Monitor after rollout.** Keep an audit log of inputs, decisions, overrides and outcomes; provide a straightforward way for staff to report a bad recommendation; and pause automation automatically when sensor quality or system health falls below agreed limits.

These are design requirements for future engineering and field validation. The current prototype implements none of the sensor ingestion, safety interlocks, audit persistence, consent workflow, or backend monitoring described here; its only backend function is running stateless simulation analyses.

## 11. Presentation walkthrough

1. On Overview, select **Start walkthrough**. It selects the worst-day scenario and typical-farm controller, pauses at 12:45, and clears any prior manual override.
2. Resume playback. Point out the grid outage at 13:30, the generator fault at 14:30, and the active issue/action panel. Pause as needed.
3. Switch to Broodshift while keeping the scenario and playhead aligned. Compare the same-time readings, controller log, and modelled outputs.
4. Open the printable report to show the scenario assumptions and explicit simulation disclaimer.

State clearly that this is a deterministic model comparison, not live farm data, and distinguish implemented prototype behavior from the proposed field system. In the pitch, attach primary sources to external market, competitor, tariff, fuel-price, and welfare-threshold claims; label estimates and proposed pricing as such.
