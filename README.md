# BHUVAN

**India's Residential Property Intelligence Platform**

BHUVAN is a Next.js web app for exploring residential property prices across India. It combines official price indices, supplementary market data and a clearly labelled demonstration sample. It covers 36 states and union territories, 737 districts and 51 city profiles.

Every number has a label: `official`, `supplementary`, `demo` or `derived`. BHUVAN does not mix synthetic values into official statistics.

> BHUVAN is an independent project. It is not affiliated with the RBI, NHB, BIS, Magicbricks or any government body.

## What is in the app

- **Overview**: national indicators, RBI and NHB readings, the BIS long-run trend, a regional summary and source-tagged insights.
- **Explore**: an interactive MapLibre map with state, district and city layers.
- **States and Cities**: profiles for 36 states and union territories and 51 cities, with price series, coverage labels and locality views.
- **Price Trends**: charts and comparisons across cities.
- **Rental**: asking-rent growth, gross rental yield and city comparison from Magicbricks.
- **Affordability**: price-to-income illustrations and an EMI calculator.
- **Research**: reports that can be exported as CSV or Excel, or printed to PDF.
- **Methodology**: the source register, ingestion log, glossary and data limits.
- **Search**: site-wide search through `/api/search`.

## Tech stack

- Next.js 15 (App Router), React 19 and TypeScript
- Tailwind CSS
- Recharts for charts and MapLibre GL JS for maps
- Python 3 standard library for the data pipeline

## Requirements

- Node.js 18.18 or newer and npm (Node.js 20 LTS or newer is recommended)
- Python 3.10 or newer for the pipeline (standard library only, no pip packages)
- An internet connection for map tiles and for the first pipeline run

BHUVAN needs no environment variables or API keys.

## Install and run

Run these commands from the repository root.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

For a production build:

```bash
npm run build
npm run start
```

The production server uses port 3000 by default. Set `PORT` to use another port.

## Run the data pipeline

The app reads a checked-in dataset. It does not run the pipeline at build time or at request time.

```bash
npm run pipeline
```

The same command is available as `python3 pipeline/build.py`.

The pipeline:

1. Reads the raw CSV files and the state outline GeoJSON in `pipeline/raw/`.
2. Validates and reshapes the series. Base years are kept as separate series and are never joined.
3. Downloads district boundary files into `pipeline/raw/districts/` when they are missing. This folder is ignored by git, so the first run needs network access.
4. Builds derived measures such as state medians, year-on-year changes and price-to-income illustrations.
5. Writes the app outputs:

   - `src/data/bhuvan.json` — the typed application dataset
   - `public/geo/india-states.geojson` — simplified state and UT boundaries
   - `public/geo/india-districts.geojson` — simplified district boundaries

Restart the dev server, or rebuild for production, to use the new dataset.

The script pins the build date, period list, latest release values and demonstration samples in `pipeline/build.py`. Update these when a new release arrives. The demonstration samples use fixed seeds, so they produce the same values on every run.

## Data labels

| Label | Meaning |
| --- | --- |
| `official` | Published by a public authority: the RBI or NHB. Shown as published. |
| `supplementary` | Public data that is not an official statistic, or a reference layer. |
| `demo` | A synthetic sample made by BHUVAN to show a feature. No authority observed or published it. |
| `derived` | A BHUVAN calculation from underlying data, such as a state median or a year-on-year change. |

### Official data

- **RBI House Price Index (HPI)** — all-India and city-wise indices. Base 2022-23 = 100 for 18 cities and base 2010-11 = 100 for 10 cities. The index uses transaction-level data from state registration authorities. Each base year is a separate series and is never joined in BHUVAN.
- **RBI HPI press releases** — all-India readings for Q1 and Q2 FY 2026-27. The Q2 FY 2026-27 release is the latest national reading.
- **NHB RESIDEX HPI at Assessment Prices** — a 50-city index on base 2024-25 = 100, plus the older base 2017-18 = 100 series. It uses valuations from lending institutions, not registered transaction prices.
- **NHB RESIDEX assessment price per square foot** — valuation-based price per sq ft of carpet area, all home sizes, four-quarter moving average, 2017-18 series. The latest available quarter is Oct–Dec 2025.

### Supplementary data

- **Magicbricks Research Rental Index, Jan–Mar 2026** — rent change, gross rental yield and demand and supply indicators for 13 cities and all India. Rents are advertised asking rents from listings. This is not registered lease data and not an official index.
- **BIS residential property prices for India** — a long-run nominal and real series (2010 = 100) for India, from the Bank for International Settlements. The BIS derives it from RBI data and links the RBI base years. BHUVAN uses it only for the national long-run trend.
- **Measure of India open data files** — the transport layer for the RBI and NHB CSV series. Values are as published by RBI and NHB.
- **Administrative boundaries** — state outlines from india-in-data/india-states-2019 and district outlines from udit-001/india-maps-data. The files are simplified for web display for analytical use only. They are not a legal survey.

### Demonstration data

- **Market fundamentals** — housing registrations, new launches, construction activity, supply months, guidance-value benchmarks and household income assumptions for 18 RBI-covered cities across five quarters.
- **Localities** — illustrative asking price, guidance value, monthly rent, gross yield and a short price and rent history for selected localities in 14 cities.
- **Household income assumptions** — illustrative annual income for 18 RBI-covered cities. These are used only for price-to-income ratios and historical affordability charts. The EMI calculator uses values you enter.

Every demonstration value carries a `demo` tag and the DEMO badge in the app. Demonstration values do not feed official rankings, national statements or derived official measures.

## Coverage in the checked-in dataset

The checked-in dataset was built on 17 December 2026. Its latest periods differ by source:

| Series | Latest period |
| --- | --- |
| RBI all-India HPI and NHB all-India reading | Q2 FY 2026-27 (Jul–Sep 2026) |
| RBI and NHB city indices | Q1 FY 2026-27 (Apr–Jun 2026) |
| NHB assessment price per sq ft | Oct–Dec 2025 |
| Magicbricks Rental Index | Jan–Mar 2026 |
| BIS residential property prices | Q1 2026 |

Coverage: 36 states and union territories, 737 districts, 51 city profiles (18 RBI cities and 50 NHB cities), 13 cities with rental data and 59 demonstration localities in 14 cities.

BHUVAN does not carry a lagging series forward and call it current. Dates are shown with each value.

## Important limits

- An index measures price change, not the rupee price of a home. Index levels cannot show that one city is more expensive than another.
- NHB prices are bank assessment values. They are not transaction prices or asking prices.
- Magicbricks rents are asking rents, not registered lease rents. Gross yields are as published by Magicbricks.
- Guidance values and circle rates shown in BHUVAN are demonstration data. Official circle rates, registration statistics and the NHB Housing Rental Index are not yet ingested. The Methodology page lists these as monitored sources.
- Demonstration data is synthetic. Replace it with a traceable dataset before using it for real analysis or decisions.

## Project structure

```text
pipeline/
  build.py                 data pipeline
  raw/                     checked-in raw CSVs and state outline
public/geo/                generated state and district boundaries
src/
  app/                     pages, layout and API route
  components/              shell, charts, map and UI parts
  data/bhuvan.json         generated application dataset
  lib/                     types, data access, search, formatting and insights
```

More detail on sources, definitions and the ingestion log is on the `/methodology` page in the app.
