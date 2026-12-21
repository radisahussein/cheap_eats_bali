# Six-week growth sprint

One number to grow: **Directions taps** (a visitor heading out to eat). Target 450 in six weeks from 3,000 visits.
Budget Rp 0: the free `vercel.app` address, no ads. Audience: Bali locals first, in Indonesian (English second).
The site work (addresses, area pages, events, tests) is already built; see `PROGRESS.md` › Growth site changes and
`docs/launch.md` for going live. This folder is the run itself.

## Targets

| Stage | Six-week target | Share of the stage before | PostHog source |
|---|---|---|---|
| Visits | 3,000 | | unique visitors of `$pageview` |
| Open a place | 1,200 | 40% | unique visitors with `place_opened` |
| Directions taps | 450 | 15% of visits | unique visitors with `directions_tapped` |
| Sign-ups | 90 | 3% of visits | `signed_up` |
| Add a place or review | 45 | 1.5% of visits | `place_added` + `review_added`, unique people |

Week 1 measures the real rates. After the week 1 readout the targets are reset **once** (edit `TARGETS` in
`lib/growth-readout.ts`, then this table) and not again.

## Channels and visit targets

| Channel | Visits | Who | Link tag |
|---|---|---|---|
| Short videos, 3 a week (TikTok, Instagram) | 1,300 | captain films, crew scripts (`week-N.md`) | `?utm_source=video` |
| Weekly area list in Bali groups | 900 | captain posts | `?utm_source=group` |
| Friends and WhatsApp | 500 | captain invites | `?utm_source=share` (set by the share button) |
| QR stickers at 10 warungs (each opens that place's page) | 150 | captain, one afternoon | `?utm_source=qr` |
| Area pages in search | 150 | none; slow, new sites take 3–6 months to rank | none |

Ads are out (budget Rp 0), so the 1,000 ad visits of the original plan are not replaced. If week 3 pace is below
60% of the visit line, put the extra effort into videos and groups, not money.

## The week, about 4 hours of the captain's time

| Day | Task |
|---|---|
| Mon | Run the readout (below), paste last week's video numbers, read the crew's note |
| Tue–Thu | Film that week's 3 videos at warungs; post one per day with the draft caption |
| Fri | Post the area list in the groups |
| Weekend | Send the WhatsApp text to 10 people |

Week 1 only: add the 40 real places before launch, invite 10–20 friends to add their spots. Week 2: QR stickers.

## The two site tests

Both are off until week 2 and read **once**, when each version has seen its size. Reading earlier and stopping on a
lucky gap gives false wins; the readout prints `wait` until the size is reached.

| Test | Switch (env var on Vercel, then redeploy) | Versions | Measures | Size |
|---|---|---|---|---|
| Home page on phones | `EXPERIMENT_HOME_VIEW=on` | map first (current) or list first | visits that open a place, 25% vs 31% | 876 phone visits per version |
| Place page | `EXPERIMENT_SHARE_BUTTON=on` | share icon (current) or labelled WhatsApp button | share taps per place visit, 2% vs 5% | 586 place visits per version |

The sizes come from `sampleSizePerArm` (95% confidence, 80% power). **Risk:** with no ads, 876 phone visits per
version (about 1,750 phone visits in total) may not arrive in weeks 2–6. If the readout still says `wait` at the end
of week 6, report that as "not enough visitors to tell", do not call a winner, and switch the test off.
Known: visitors sharing an address and browser model share a version, so the split can drift from half and half.

## Weekly readout

PostHog records `?utm_source=` on every pageview as `$utm_source`; split the week's visits by it to see which channel
brought them. Only `share` and `qr` also change `place_opened`'s source.

1. In PostHog, for the week, read the five numbers above, and for each test the visitors and hits per version
   (`$feature/home-view`, `$feature/share-button` on the events).
2. Put the running totals in `growth-weeks.json` (kept out of git; format in `scripts/growth-readout.ts`).
3. Run `bun scripts/growth-readout.ts growth-weeks.json`; paste the table in the week's section below, with the
   captain's video numbers and one line on what to change next week.

## Case study (week 7)

Write it in this README's style from the six readouts: the number, what moved it, what did not, the two test results
or the "not enough visitors" outcome. The portfolio entry belongs in the portfolio project, not here.
