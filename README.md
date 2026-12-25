# Complaint Signals

**Complaints about money stuck in a mobile wallet rose 52 percent in a year. Take out one company and the rise is 2 percent.**

**[Open the live demo](https://rbbtz.github.io/complaint-signals/)**

![A large coral wedge rising 52 percent with a thin dark wedge of 2 percent under it, beside every other problem](docs/screenshot.png)

The data is real. It comes from the [CFPB Consumer Complaint Database](https://www.consumerfinance.gov/data-research/consumer-complaints/).

---

## The problem

Product teams use complaints to decide what to fix. A chart that goes up looks like a trend, but a total cannot say whether customers everywhere have a new problem or one company had a bad season.

The difference changes the decision. A shared rise is a reason to act on your own product. A rise from one company is news about that company.

## What the data shows

Mobile wallets, for September through November 2026 against the same months in 2025:

| Problem | Complaints | Change | Without the top company | Ended with money back |
|---|---|---|---|---|
| Unauthorized or wrong transactions | 2,361 | +89% | +45% | 14% |
| Fraud or scam | 1,396 | +34% | +16% | 8% |
| Cannot get to the money in a wallet | 1,264 | +52% | +2% | 4% |
| Managing, opening or closing an account | 1,016 | +120% | +73% | 2% |

**What I would do with this.** A wallet team should look first at account closures and unauthorized transactions. Both grew at many companies. Account closures also grew fastest and rarely ended with money back.

## Who it is for

**Primary user:** a product manager or analyst at a payments company.

**Job to be done:** when I plan the next quarter, show me which customer problems are growing across the market, so I can check whether we have them too.

## What it does

| Feature | Why it is there |
|---|---|
| Repeats every comparison without the biggest mover | Tests whether a rise is shared |
| Compares with the same months last year | Avoids mistaking a season for a trend |
| Hides problems with fewer than 50 earlier complaints | Going from 3 to 9 is 200 percent and means little |
| Shows how cases ended | A problem that ends without a fix is worse than its count suggests |
| Goes back two years | In January 2025 about 42,000 complaints arrived in one category, so you can see what a flood does to the numbers |

## Run it on your own tickets

A support queue has the same problem. One noisy account can look like a trend, and a real trend can hide behind it.

Choose a CSV with a date, a topic and a customer on each row. Six months is enough. The page runs the same test on your customers and says when a change is small enough to be chance.

For a weekly alert that stays quiet unless something is rising across many customers:

```
node bin/complaint-signals.js tickets.csv --alert
```

## How it works

1. [`sql/1_load.sql`](sql/1_load.sql) reads the full public file and keeps money transfers, wallets and virtual currency. That leaves 140,549 complaints.
2. [`sql/2_signals.sql`](sql/2_signals.sql) builds two three-month windows for every month and finds the company that moved each total most.
3. [`scripts/build.py`](scripts/build.py) runs both in DuckDB and saves a small file for the page.
4. [`src/signals.js`](src/signals.js) turns the figures into a plain verdict.

A rise counts as shared when at least half of the growth rate survives without the top company. It counts as one company when a fifth or less survives. Those cutoffs are my choice.

## Decisions and tradeoffs

- **The page does not name or rank companies.** A bigger company gets more complaints, and the file has no customer counts to correct for that. A ranking would look like evidence and mislead.
- **Removing the top company always lowers a rise.** I picked it because it moved most. The question is how much is left, not whether it drops.
- **One company is removed, not two.** When two firms move together, the verdict can still say the rise is shared.

## Why it looks this way

The page is printed like a newspaper with two inks. Coral is the change across every company. Green is the change without the company that moved most. Where they overlap they turn dark, so coral standing alone is the part of the rise that belongs to one company. A button takes that company out and the wedge falls.

The colors come from one set in _A Dictionary of Color Combinations_, which Sanzo Wada began in the 1930s. Every project of mine uses the same set.

## Limits

- Complaints are what people chose to report. The CFPB does not verify them and they are not a sample of all customers.
- The newest weeks fill in later, because complaints are published after a company responds or after 15 days.
- The chance test treats each ticket as separate. One customer who writes ten times makes a change look more certain than it is, which is why it sits beside the test without that customer.
- The database's categories are broad. "Other transaction problem" is one of the largest.

## How I would measure it

These are proposed measures. The project has not been tested with users yet.

- **Outcome:** share of roadmap items based on complaints that still hold up a quarter later
- **Leading signal:** how often a verdict changes what a team chooses to investigate
- **Guardrail:** real problems dismissed as one company's trouble

## Run it

Download the folder and open `index.html`. There is nothing to install.

To rebuild the data, download the complaint file from the CFPB. It is about 6 GB once unzipped.

```
pip install duckdb
python3 scripts/build.py path/to/complaints.csv
```

Run the tests with Node 20 or later:

```
npm test
```

## About

I'm [Rob Betz](https://github.com/rbbtz), a product manager in Brooklyn. This is an independent project and is not connected to the CFPB.

MIT License.
