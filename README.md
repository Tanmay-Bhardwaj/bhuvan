<div align="center">

# BHUVAN

### India's Residential Property Intelligence Platform

**Official price data. Supplementary market signals. Honest labels. One clear view of India's housing market.**

[![Live site](https://img.shields.io/badge/live-bhuvan--q03koh.freebuff.site-176b50.svg)](https://bhuvan-q03koh.freebuff.site)
[![MIT License](https://img.shields.io/badge/license-MIT-176b50.svg)](LICENSE)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-171917.svg)](https://nextjs.org/)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178c6.svg)](https://www.typescriptlang.org/)
[![Data labels](https://img.shields.io/badge/data-official%20%C2%B7%20supplementary%20%C2%B7%20demo-176b50.svg)](#data-labels-and-sources)

**Release 1.0 · December 2026**

**[Open BHUVAN live →](https://bhuvan-q03koh.freebuff.site)**

[The platform](#the-platform) · [Data labels](#data-labels-and-sources) · [Quick start](#quick-start) · [Pipeline](#data-pipeline) · [License](#license)

</div>

![BHUVAN overview dashboard with official RBI and NHB indicators, coverage counts and clear data labels](docs/media/bhuvan-overview.png)

## Introducing BHUVAN

BHUVAN brings India's residential property data into one carefully labelled workspace. It presents the Reserve Bank of India's House Price Index, the National Housing Bank's RESIDEX assessment series and the BIS long-run property price trend next to supplementary rental data and a transparent demonstration layer for localities and market activity.

The result is a fast, self-contained web application for analysts, journalists, students, home buyers and anyone who wants to understand the Indian housing market without guessing which numbers are official.

**One rule runs through the whole product:** every number carries a source and a label. `official`, `supplementary`, `demo` or `derived`.

> BHUVAN is an independent project. It is not affiliated with the RBI, NHB, BIS, Magicbricks or any government body.

### Release at a glance

| | |
| --- | --- |
| **Live site** | [bhuvan-q03koh.freebuff.site](https://bhuvan-q03koh.freebuff.site) |
| **Release** | 1.0.0 |
| **Data snapshot** | 17 December 2026 |
| **Coverage** | 36 states and union territories · 737 districts · 51 city profiles |
| **Official sources** | RBI HPI and press releases, NHB RESIDEX |
| **Supplementary sources** | Magicbricks Rental Index, BIS property prices, Measure of India, open boundaries |
| **Demonstration layer** | Synthetic values, tagged `demo`, never shown as official |
| **Stack** | Next.js 16 · React 19 · TypeScript · Tailwind CSS · Recharts · MapLibre GL JS |
| **License** | MIT |

### Release highlights

- **A national picture in one view** — RBI HPI and NHB RESIDEX readings, the BIS long-run trend, regional summary and source-tagged insights.
- **Deep local context** — profiles for 36 states and union territories and 51 cities, with official series, coverage notes and demonstration localities.
- **An interactive map of India** — state-level layers for RBI, NHB, price, rental and demo data.
- **Ten ways to read prices** — indexed comparisons, annual growth, quarterly change, city spread, momentum, distribution, correlation, regional view, long-run trend and coverage.
- **Rental intelligence** — asking-rent growth, demand and supply signals and gross rental yields from Magicbricks Research.
- **Affordability tools** — an EMI calculator and clearly labelled price-to-income illustrations.
- **Reports ready to share** — six report types with CSV, Excel and print-to-PDF export.
- **A methodology you can inspect** — full source register, ingestion log, glossary and known limits.
- **No keys, no database** — all application data is local to the repository. Start the app and explore.

## The platform

### 01 · Overview — the national picture

The Overview page is the front door to the Indian housing market. It shows the latest official readings first, explains what each indicator means and keeps demonstration values separate.

- Headline cards for the All-India House Price Index, annual growth, quarterly growth, city coverage and rental indicator.
- RBI All-India HPI and NHB RESIDEX (50 cities) summaries with base years and coverage.
- BIS nominal and real property price trend for the long run.
- Regional summary with median annual change across RBI-covered cities.
- Automatically generated observations, each tagged by data type and source.

### 02 · Explore — the map of India

Switch between five map layers: **RBI**, **NHB**, **PRICE**, **RENTAL** and **DEMO**. Pan and zoom across India, select a state and move into its profile. Simplified district boundaries are included in the data files, and city markers appear on city pages.

![BHUVAN Explore map with state-level RBI coverage layers across India](docs/media/bhuvan-explore.png)

*Explore: state-level layers for RBI, NHB, price, rental and demo data.*

### 03 · States and cities — from national to neighbourhood

Every state, union territory and city has its own profile. Start with 36 state and UT pages, then open any of the 51 city pages for the full local story.

**City profiles bring together:**

- Official snapshot cards for the RBI House Price Index, NHB RESIDEX index, NHB price per square foot and Magicbricks gross yield.
- RBI transaction price index and NHB assessment price index charts.
- Asking-rent intelligence with QoQ and YoY changes, demand and supply indicators and gross yield.
- Demonstration market activity for registrations, new launches, construction and supply months, clearly tagged `demo`.
- A demonstration locality explorer with asking price, rent, gross yield and guidance-value illustrations.
- Coverage notes and observations that explain what is available for that city.

![BHUVAN city profile for Pune showing official RBI and NHB indicators, price per square foot and gross yield](docs/media/bhuvan-city-profile.png)

*Cities: the Pune profile brings official indices, price benchmarks and rental signals into one place.*

### 04 · Price Trends — ten ways to read the market

The Price Trends workspace turns official price series into ten focused analytical views:

| View | What it shows |
| --- | --- |
| **Indexed prices** | Compare selected cities from a common starting quarter |
| **Annual growth** | Year-on-year change in the city indices |
| **Quarterly change** | Quarter-on-quarter movement |
| **City spread** | How annual growth is spread across cities |
| **Momentum** | Recent movement across cities |
| **Distribution** | The range of annual growth across RBI cities |
| **Correlation** | How city price movements relate to each other |
| **Regional** | Median annual growth by region |
| **Long run** | The BIS national property price trend |
| **Coverage** | Which cities have data for the selected period |

![BHUVAN Price Trends workspace showing city-level annual growth bars by state](docs/media/bhuvan-price-trends.png)

*Price Trends: switch between ten analytical views, each built from source-labelled series.*

### 05 · Rental Intelligence — asking rents and yields

Rental data is often the hardest part of the housing market to read. BHUVAN gives it a separate, honest home.

- All-India rent growth, demand and supply indicators and gross yield.
- City-level rent growth, gross yields and comparison tables.
- The full set of cities covered by the Magicbricks Research Rental Index.
- A clear `supplementary` label: these are listing-based asking rents, not registered lease data and not an official index.

![BHUVAN Rental Intelligence dashboard showing rent growth by city and gross yield indicators from Magicbricks](docs/media/bhuvan-rental.png)

*Rental Intelligence: asking rents, demand and supply signals and gross yields from Magicbricks Research, Jan–Mar 2026.*

### 06 · Affordability — scenarios and monthly payments

Test what a home purchase means for a household budget. Enter a property price, down payment, interest rate, tenure and monthly household income to see the monthly EMI, total interest, loan amount and EMI-to-income share.

Price-to-income illustrations and historical affordability charts are also available. These use official NHB price benchmarks with **demonstration** household income assumptions, and they are labelled `demo`. The EMI calculator uses only the values you enter.

![BHUVAN Affordability Intelligence page with an EMI calculator and monthly payment summary](docs/media/bhuvan-affordability.png)

*Affordability: run an EMI scenario and see clearly labelled price-to-income illustrations.*

### 07 · Research — reports ready to share

Build a report, preview it and take it with you. BHUVAN includes six report types:

- India Housing Market Report
- State Housing Market Report
- City Housing Market Report
- Locality Comparison Report
- Housing Affordability Report
- Rental Market Report

Export any report as **CSV** or **Excel**, or use **Print / PDF** to save a clean copy through your browser.

![BHUVAN Research page with report selection, city choice and CSV, Excel and Print PDF export actions](docs/media/bhuvan-research.png)

*Research: generate, preview and export market reports.*

### 08 · Methodology — see the working

Trust needs evidence. The Methodology page publishes the source register, ingestion log, definitions, boundary note, monitored sources and national indicator definitions. Each source shows its organisation, coverage, methodology, link and data label.

### 09 · Search and workspace controls

Find any city, state, indicator, report, definition or dataset from the global search bar, or press `⌘K`. The top bar also includes the quarter selector, which moves period-based views across the five available quarters. Search is served locally by `/api/search`.

## Data labels and sources

Every value in BHUVAN carries one of four labels.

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
- **Administrative boundaries** — state outlines from india-in-data/india-states-2019 and district outlines from udit-001/india-maps-data. The files are simplified for web display and analytical use only. They are not a legal survey.

### Demonstration data

- **Market fundamentals** — housing registrations, new launches, construction activity, supply months, guidance-value benchmarks and household income assumptions for 18 RBI-covered cities across five quarters.
- **Localities** — illustrative asking price, guidance value, monthly rent, gross yield and a short price and rent history for selected localities in 14 cities.
- **Household income assumptions** — illustrative annual income for 18 RBI-covered cities. These are used only for price-to-income ratios and historical affordability charts.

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

## Quick start

The hosted production site is at [bhuvan-q03koh.freebuff.site](https://bhuvan-q03koh.freebuff.site). To run BHUVAN on your own machine, follow the steps below.

### Requirements

- Node.js 20.9 or newer and npm
- Python 3.10 or newer for the data pipeline (standard library only, no pip packages)
- An internet connection for map tiles and for the first pipeline run

BHUVAN needs no environment variables or API keys.

### Install and run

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

## Data pipeline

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

## Architecture and project structure

BHUVAN is a static-data Next.js application. It has no database and no server-side user accounts. The dataset is validated by a plain Python pipeline and bundled into the app at build time. Charts use Recharts, maps use MapLibre GL JS with CARTO basemap tiles, and Excel export uses the `xlsx` package.

```text
pipeline/
  build.py                 data pipeline: reads raw inputs, writes app outputs
  raw/                     checked-in raw CSVs and state outline
public/geo/                generated state and district boundaries
docs/media/                product images used in this README
src/
  app/                     pages, layout, API route (/api/search)
  components/              shell, charts, map and UI parts
  data/bhuvan.json         generated application dataset
  lib/                     types, data access, search, formatting and insights
```

## Methodology and limits

- An index measures price change, not the rupee price of a home. Index levels cannot show that one city is more expensive than another.
- NHB prices are bank assessment values. They are not transaction prices or asking prices.
- Magicbricks rents are asking rents, not registered lease rents. Gross yields are as published by Magicbricks.
- Guidance values and circle rates shown in BHUVAN are demonstration data. Official circle rates, registration statistics and the NHB Housing Rental Index are not yet ingested. The Methodology page lists these as monitored sources.
- Administrative boundaries are simplified for display. They are not a legal survey and do not settle any boundary question.
- Demonstration data is synthetic. Replace it with a traceable dataset before using it for real analysis or decisions.

More detail on sources, definitions and the ingestion log is on the `/methodology` page in the app.

## License

BHUVAN is released under the [MIT License](LICENSE).

Copyright (c) 2026 Tanmay Bhardwaj.

The MIT License permits use, copy, modification, distribution and sale, provided the copyright and permission notice is included. Third-party data remains subject to the terms of its original publisher.

## Credits and source links

- Reserve Bank of India — [Database on Indian Economy](https://data.rbi.org.in/DBIE/) and RBI press releases
- National Housing Bank — [NHB RESIDEX](https://residex.nhbonline.org.in/)
- Bank for International Settlements — [Residential property prices](https://www.bis.org/statistics/pp.htm)
- Magicbricks Research — [Rental Index Report, Jan–Mar 2026](https://property.magicbricks.com/microsite/research-insights/src/pdf/Rental-Index-Report-JFM26-Updated.pdf)
- Measure of India — [Housing data guides](https://measure.thisindianlife.today/guides/housing/)
- [india-in-data/india-states-2019](https://github.com/india-in-data/india-states-2019) and [udit-001/india-maps-data](https://github.com/udit-001/india-maps-data) for boundary files

---

**BHUVAN 1.0** · Built for clear, honest reading of India's residential property market.
