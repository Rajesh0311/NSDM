# ACE × NSDM field lab

Release 1 · 19 December 2026 · Original synthetic examples

The question is whether an additional review improves a decision enough to justify its cost and delay. The fixtures expose the arithmetic. They do not estimate real model or reviewer performance.

## Reproduce

Download reproduce.py and the six reference CSVs below into a fresh folder. Use Python 3.10 or later. There are no dependencies outside the standard library. Give the generator an unused destination because it replaces files with the same names inside that folder.

```sh
python reproduce.py rerun
python -c "from pathlib import Path as P; print({p.name:p.read_bytes()==P(p.name).read_bytes() for p in P('rerun').glob('*.csv')})"
```

Expect six True values with identical newline handling and random number implementation. The fixed input CSV is authoritative if runtimes disagree. Exercise prompts are separately authored. Changing the CSVs on disk does not change the published page, which embeds its release inputs for offline calculation. To try another population offline, import reproduce.py and pass records with the same fields to replay.

## Data dictionary

- decisions.csv contains 120 fictional case IDs in processing order. Each group contains 40 cases. All rows incur one proposal unit. authorised and evidence are independent mandatory checks in the logic. Their deterministic patterns are deliberately artificial. A zero means no action. score is an uncalibrated integer, not a probability. automatic and reviewer are alternative binary proposals. truth is the scoring key. base_seconds is the proposal duration and review_seconds the extra review duration. No overlap or waiting time is modelled. Never use truth to choose a route.
- baseline.csv stores a row per policy. The direct route uses the first proposal. The selective route requests review below 80. The review route requests it for every eligible case. Allocate 30 slots in file order. Times above 850 seconds are late. Slots cannot be reclaimed. A missed review slot leaves an item pending. The model does not fall back to an unchecked answer.
- Each case ends in exactly one of correct, wrong, blocked, capacity or late. reviewed counts allocated slots including late reviews. Spend equals 120 plus 2 per allocated review. Total loss adds 20 per wrong and 4 per capacity or late case. Blocks receive no additional loss because the same gate is mandatory for all routes. Changing that gate requires a different loss function. Cost per correct excludes harm. With zero correct decisions the ratio is undefined. The lab applies the completion floor after scoring.
- sweep.csv holds the selective policy at thresholds 50 through 100 in steps of five and budgets of 0, 15, 30, 60 and 120 slots. Do not treat 55 evaluations of the same data as independent replications. Reviewer decisions share the case and its difficulty with model proposals. Synthetic outcomes are available even for unselected routes. Real deployments rarely reveal those counterfactuals.
- order.csv pairs three rules on each shuffle of the same 120 cases using seeds 47000 through 47199. Arrival follows the shuffle. Low-score sorts ascending and shift-first gives the shifted group priority. Both preserve ties. Completed counts on-time correct and wrong decisions. meets_floor flags at least 60. Other fields follow baseline.csv. These 600 rows probe allocation sensitivity, with no new cases or queue delay.
- telemetry.csv contains 200 event IDs. failed and retained are binary. The illustrative design keeps every failure and samples successful blocks at a fixed offset of 3 out of ten possible starts. inclusion describes probabilities under a uniform choice of start. Sum retained records with weights 1/inclusion before taking a ratio. Exact recovery on this balanced construction is special. Reorder failures into bursts and vary the offset to expose sampling uncertainty.
- controls.csv contains 13 independent examples. Interpret value as raw text, including a blank and a Boolean-looking string. Read Celsius as C and kelvin as K. Quantity must be absolute. source is a fictional identifier. consistent, permitted and writes are binary controls and budget is an integer remaining. expected is the first decision reason. The test key is for classification only. No service is contacted.
- exercises.csv pairs a book and chapter number with an original exercise and the matching lab anchor, topic, ISBN, edition and public guide. The cost anchor is on tools.html. Other lab anchors are on field-lab.html. Inference Engineering starts at chapter 0. This is a learning index, not research observations.

## Checks and extensions

1. Set the review threshold to 0 and compare against direct. At 100 every generated score requests review. Compare against review all. Remove every slot and confirm the losses still include every pending case.
2. Compare effects by group. A method that saves labour in routine cases may be poor on shifted inputs. Shuffle case order to examine who loses access when capacity runs out.
3. Change error and deferral costs before ranking routes. With the default review budget, selective saves 27 mistakes and adds 41 unfinished cases and 60 spending units compared with direct. Its improvement is 27 times error loss minus 41 times unfinished loss minus 60. A zero result is a tie. This equation applies to those fixed paths only.
4. For a new study freeze the minimum completion requirement, tolerable serious error, metric, deadline, comparator, allocation rule and uncertainty method before opening new labels. Keep a separate time period or site for confirmation. Report abstentions, missing labels and reviewer disagreements.
5. Each capacity and energy result is an analytic bound under stated assumptions. For measurements, record the hardware, precision, model version, active sequence lengths, batching, first output, completion times, warm-up, transfer cost, measured energy boundary and unmatched cases.

A browser trace export contains one row per case and policy plus the user-selected parameters, action route, status, seconds, spend and total loss. No external calls or user data are required.
