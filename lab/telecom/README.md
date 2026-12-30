# AI Telecoms Lab v1.0 | 30 December 2026
Independent educational research. No company affiliation or production access.
## Data dictionary
- operators.csv: name, alternate brand/search aliases, broad regional research grouping. Not exhaustive, not a market-share ranking, group/subsidiary overlap is intentional.
- operator_evidence.csv: semicolon-separated operators and topics, observation date or reported period, evidence stage, paraphrased factual observation, scope limits and original public URL. Announcements remain company claims unless independently checked. No operator outcome is attributed to a synthetic experiment.
- resources.csv: curated bibliography of research, tools, standards and datasets, purpose, transfer considerations and links. No third-party raw data or copyrighted figures are replicated.
- africa_traffic.csv: geography, 2024 observation year, monthly GB per mobile broadband subscription (rounded values), ITU slide URL, missingness note. Not an individual data allowance, retail price, a forecast or an AI adoption metric. Verify the original table before further aggregation. Missing is blank, never zero.
- ran.csv, energy.csv, offer.csv, fraud.csv, edge.csv, change.csv, attach.csv: synthetic sensitivity cases with labelled inputs, deterministic decision, and four calculated outputs. Independent one- and two-factor deviations from a baseline; not a representative sample, forecast or full factorial. Model inputs use the browser labels and units specified in model.js. Null means not attainable. Percentage inputs are 0–100 values; pp means percentage points. Fractional expected case counts are intentionally unrounded.
## Reproduction
From this directory run `python catalog.py` and `node reproduce.js` (Python 3, Node 18+; no dependencies). Review source changes before publishing. The suite verifies representative arithmetic, gates and finite outputs. Browser and generator share model.js. The results.js file records baseline outcomes and row counts.
## Evidence and data rights
Keep operator announcements, standards, independent research, official statistics and simulated records separate. Check original dataset licences, endpoint terms, privacy and consent before collecting or redistributing. Publication links do not grant production API access. No real SIM/account identifiers, operator-private telemetry, proprietary catalogue, or personal data are included. Use synthetic fixtures until authorized de-identified source data is available.
## Next validation
Independent arithmetic review, holdout cases, empirical distributions, measured service outcomes and genuine controlled trials remain future work. A positive decision is a candidate for investigation, not permission to act in a network or customer account.
