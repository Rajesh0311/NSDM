# ACE × NSDM · Shared failure studies · v1
In a clean directory use Node 18+ and run `node tests.js --check` to compare the three grids to regenerated outputs and check boundary properties. Run `node tests.js` to regenerate (overwrites the three CSVs). tests.js also supplies the browser functions. No API access. Open https://neuro-symbolic-decisions.co.za/coupling.html for interactive examples, derivations, references and limitations.

Each row represents an equally counted synthetic stress condition. Counts have no implied population weights. Calculations classify before rounding. Each set of input fields is a composite key. Rates in inputs use percent. Output probabilities use fractions.

verify.csv • error, share, loss, fee, alarm. Two binary verifiers have equal marginal error. With share% probability copy the error indicator, otherwise draw independently. loss is rand per miss, fee is rand per second check on all cases, alarm is rand per perfect adjudication on disagreements. joint and disagree are probabilities. benefit is avoided expected loss, review is expected adjudication cost. break_even_fee is their difference. net subtracts fee. Compare to same row at share=0. Count strict positive to strict negative transitions with tolerance 1e-8. Zero net is a tie.

fleet.csv • load, delay, cover, late. Direct occupancy %, months offline, % of spare hours conditionally sold and % of direct revenue outstanding. All outputs USD. intact includes spare sales and timely collection, no_support removes spare sales, late_only delays direct cash, both imposes both shocks. Count no_support and late_only nonnegative but both negative. This is a new slice of Systems Lab using the same 1,000-GPU fleet, fixed $2 hourly rate, 1.2 kW at $0.08/kWh, fixed $1.5m and $8.22m debt service. Synthetic buyer exit is a stress, not a contractual assertion.

tail.csv • slow, workers, common. Marginal slow %, worker count and shared regime %. independent is any slow under independence. shared is any slow in a mixture where all workers share the delay indicator in the common regime. all_late is joint delay under that mixture. Tiny probabilities can underflow. The algebra in the page is authoritative for these tails.

Do not sum these grids with prior cases as unique observations. Evaluate the models on new paired traces before adopting a policy.
