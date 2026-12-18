#!/usr/bin/env python3
"""
BHUVAN data build pipeline.

Reads the raw files in pipeline/raw, validates them, and produces:
  - src/data/bhuvan.json (typed application dataset)
  - public/geo/india-states.geojson
  - public/geo/india-districts.geojson

Official series:
  * RBI House Price Index (base 2022-23 and 2010-11) via RBI DBIE open data
  * NHB RESIDEX HPI @ Assessment Prices (base 2024-25 and 2017-18)
  * NHB RESIDEX assessment price per sq ft (carpet area)
  * Reserve Bank of India Q1/Q2 FY 2026-27 press releases
  * BIS residential property price index for India (long-run nominal)

Supplementary series:
  * Magicbricks Research Rental Index, Jan-Mar 2026 (listings-based)

Demonstration sample (always tagged "demo", never presented as official):
  * locality asking prices / rents, market activity fundamentals,
    guidance-value benchmarks and household-income assumptions.
"""
from __future__ import annotations

import csv
import datetime as dt
import json
import math
import os
import random
import re
import sys
import urllib.request
from pathlib import Path

sys.setrecursionlimit(200000)

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "pipeline" / "raw"
GEO = ROOT / "public" / "geo"
OUT = ROOT / "src" / "data" / "bhuvan.json"
GEO.mkdir(parents=True, exist_ok=True)
OUT.parent.mkdir(parents=True, exist_ok=True)

BUILD_DATE = "2026-12-17"
PERIODS = [
    {"value": "2026-04-01", "label": "Q1 FY 2026-27", "short": "Apr–Jun 2026", "latest": True},
    {"value": "2026-01-01", "label": "Q4 FY 2025-26", "short": "Jan–Mar 2026"},
    {"value": "2025-10-01", "label": "Q3 FY 2025-26", "short": "Oct–Dec 2025"},
    {"value": "2025-07-01", "label": "Q2 FY 2025-26", "short": "Jul–Sep 2025"},
    {"value": "2025-04-01", "label": "Q1 FY 2025-26", "short": "Apr–Jun 2025"},
]
PERIOD_VALUES = [p["value"] for p in PERIODS]
DEFAULT_PERIOD = PERIOD_VALUES[0]

RENTAL_PERIOD = "Jan–Mar 2026"
RENTAL_LABEL = "Q1 CY 2026 (Jan–Mar 2026)"


def slugify(text: str) -> str:
    text = text.lower().replace("&", " and ")
    text = re.sub(r"[^a-z0-9]+", "-", text).strip("-")
    return text


def round_or_none(value, digits=2):
    if value is None:
        return None
    return round(float(value), digits)


def quarter_label(date_str: str) -> str:
    d = dt.date.fromisoformat(date_str)
    fy_start = d.year if d.month >= 4 else d.year - 1
    if d.month in (4, 5, 6):
        q = 1
    elif d.month in (7, 8, 9):
        q = 2
    elif d.month in (10, 11, 12):
        q = 3
    else:
        q = 4
    return f"Q{q} FY {fy_start}-{str(fy_start + 1)[-2:]}"


# ---------------------------------------------------------------------------
# Sources
# ---------------------------------------------------------------------------
SOURCES = [
    {
        "id": "rbi-hpi",
        "name": "Reserve Bank of India — House Price Index",
        "shortName": "RBI HPI",
        "organisation": "Reserve Bank of India",
        "tier": 1,
        "tag": "official",
        "dataset": "All-India and city-wise House Price Index (base 2022-23 = 100; base 2010-11 = 100)",
        "url": "https://data.rbi.org.in/DBIE/",
        "landingUrl": "https://www.rbi.org.in/",
        "methodology": "Compiled quarterly from transaction-level data received from state registration authorities. All-India index is a population-weighted average of city indices. Chennai includes commercial properties. Each base year is a separate series and is never joined in BHUVAN.",
        "coverage": "18 cities on base 2022-23; 10 cities on base 2010-11",
        "reliability": "Tier 1 · official · registered transaction data",
    },
    {
        "id": "rbi-hpi-release-q2",
        "name": "RBI press release — All-India House Price Index, Q2:2026-27",
        "shortName": "RBI release (Q2 FY27)",
        "organisation": "Reserve Bank of India",
        "tier": 1,
        "tag": "official",
        "dataset": "All-India House Price Index for Q2:2026-27 (base 2022-23 = 100)",
        "url": "https://www.rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx?prid=64079",
        "methodology": "Official release dated 30 November 2026. All-India HPI 120.50; +1.9% quarter-on-quarter; +5.5% year-on-year.",
        "coverage": "All-India composite; reference to 18-city coverage",
        "reliability": "Tier 1 · official · press release",
    },
    {
        "id": "rbi-hpi-release-q1",
        "name": "RBI press release — All-India House Price Index, Q1:2026-27",
        "shortName": "RBI release (Q1 FY27)",
        "organisation": "Reserve Bank of India",
        "tier": 1,
        "tag": "official",
        "dataset": "All-India House Price Index for Q1:2026-27 (base 2022-23 = 100)",
        "url": "https://www.rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx?prid=63436",
        "methodology": "Official release dated 24 August 2026. Annual HPI growth of 3.6% used as the previous-quarter comparison for annual growth.",
        "coverage": "All-India composite",
        "reliability": "Tier 1 · official · press release",
    },
    {
        "id": "nhb-residex",
        "name": "NHB RESIDEX — Housing Price Index at Assessment Prices",
        "shortName": "NHB RESIDEX",
        "organisation": "National Housing Bank",
        "tier": 1,
        "tag": "official",
        "dataset": "NHB RESIDEX HPI @ Assessment Prices (base 2024-25 = 100; base 2017-18 = 100)",
        "url": "https://residex.nhbonline.org.in/",
        "landingUrl": "https://www.nhb.org.in/",
        "methodology": "Based on valuation prices of residential units collected from primary lending institutions (banks and housing finance companies). A 50-city composite is weighted by city population. This is a lender valuation measure, not a registered transaction price. New base 2024-25 applies from quarter ended March 2026.",
        "coverage": "50 cities on base 2024-25; 50 cities on base 2017-18 (historical)",
        "reliability": "Tier 1 · official · bank assessment valuations",
    },
    {
        "id": "nhb-residex-prices",
        "name": "NHB RESIDEX — Assessment price per square foot",
        "shortName": "NHB prices (₹/sq ft)",
        "organisation": "National Housing Bank",
        "tier": 1,
        "tag": "official",
        "dataset": "NHB RESIDEX assessment prices, ₹ per sq ft of carpet area, all home sizes (four-quarter moving average), base 2017-18 series",
        "url": "https://residex.nhbonline.org.in/",
        "methodology": "Valuation-based price per square foot of carpet area, all sizes, four-quarter moving average. Latest available quarter is Oct–Dec 2025 (published with the 2017-18-base dashboard). Not a transaction price and not an asking price.",
        "coverage": "50 cities; Apr 2018 – Oct 2025",
        "reliability": "Tier 1 · official · bank assessment valuations",
    },
    {
        "id": "mb-rental",
        "name": "Magicbricks Research — Rental Index, Jan–Mar 2026",
        "shortName": "Magicbricks Rental Index",
        "organisation": "Magicbricks Research (private)",
        "tier": 2,
        "tag": "supplementary",
        "dataset": "Rental Index report, Jan–Mar 2026 (JFM'26): city rent change, gross rental yield, demand and supply indicators",
        "url": "https://property.magicbricks.com/microsite/research-insights/src/pdf/Rental-Index-Report-JFM26-Updated.pdf",
        "methodology": "Listing-platform research. Rents are advertised asking rents and yields are gross rental yields computed by Magicbricks from its listing sample. Not registered lease data, not an official index, and not directly comparable with transaction-price indices.",
        "coverage": "13 cities + all-India; Jan–Mar 2026",
        "reliability": "Tier 2 · non-governmental · listings-based asking rents",
    },
    {
        "id": "bis-property",
        "name": "BIS residential property prices for India",
        "shortName": "BIS property prices",
        "organisation": "Bank for International Settlements (relaying RBI data)",
        "tier": 2,
        "tag": "supplementary",
        "dataset": "Residential property prices, nominal and real, index 2010 = 100 (quarterly)",
        "url": "https://measure.thisindianlife.today/data/bis-property.csv",
        "landingUrl": "https://www.bis.org/statistics/pp.htm",
        "methodology": "BIS selected residential property price series for India, derived from the RBI house price index and linked across RBI base years by the BIS. BHUVAN uses this series only for the long-run national trend; it is not joined with RBI base-year city series.",
        "coverage": "India; Q1 2009 – Q1 2026",
        "reliability": "Tier 2 · international institution · linked series",
    },
    {
        "id": "measure-india",
        "name": "Measure of India open data files",
        "shortName": "Measure of India (processing)",
        "organisation": "Measure of India",
        "tier": 2,
        "tag": "supplementary",
        "dataset": "Machine-readable CSV compilations of RBI DBIE and NHB RESIDEX releases",
        "url": "https://measure.thisindianlife.today/guides/housing/",
        "methodology": "Used as the transport layer to obtain the RBI DBIE and NHB RESIDEX series in CSV form. Values are as published by RBI and NHB; missing values are left empty. Base years are never joined by BHUVAN.",
        "coverage": "RBI 2022-23 and 2010-11 series; NHB 2024-25 and 2017-18 series",
        "reliability": "Tier 2 · data transport and documentation",
    },
    {
        "id": "demo-market",
        "name": "BHUVAN demonstration sample — market fundamentals",
        "shortName": "Demo fundamentals",
        "organisation": "BHUVAN (synthetic)",
        "tier": 3,
        "tag": "demo",
        "dataset": "DEMO-MARKET: housing registrations, new launches, construction activity, supply months, guidance-value benchmarks and household income assumptions",
        "url": "",
        "methodology": "A fixed synthetic sample generated once for demonstration. It is not observed, estimated or published by any authority. Every value is labelled DEMO and the series must be replaced by a sourced ingestion before use in analysis.",
        "coverage": "18 RBI-covered cities; 5 quarters (selected fields also shown in city and state profiles)",
        "reliability": "Tier 3 · demonstration only · synthetic",
    },
    {
        "id": "demo-locality",
        "name": "BHUVAN demonstration sample — localities",
        "shortName": "Demo localities",
        "organisation": "BHUVAN (synthetic)",
        "tier": 3,
        "tag": "demo",
        "dataset": "DEMO-LOCALITY: locality asking price, guidance value, monthly rent and yield illustrations",
        "url": "",
        "methodology": "A fixed synthetic sample for 14 focus cities. Asking prices, rents, guidance values and yields are illustrative only and are anchored loosely to the city's official NHB assessment price level. They are not listings, registered transactions or government circle rates.",
        "coverage": "14 focus cities; 56 localities",
        "reliability": "Tier 3 · demonstration only · synthetic",
    },
    {
        "id": "demo-affordability",
        "name": "BHUVAN demonstration sample — household income",
        "shortName": "Demo income assumptions",
        "organisation": "BHUVAN (synthetic)",
        "tier": 3,
        "tag": "demo",
        "dataset": "DEMO-AFFORDABILITY: illustrative annual household income assumptions",
        "url": "",
        "methodology": "Annual household income assumptions used only to illustrate price-to-income and historical affordability charts. They are not survey observations or official estimates. The EMI calculator does not depend on them.",
        "coverage": "18 RBI-covered cities",
        "reliability": "Tier 3 · demonstration only · synthetic",
    },
    {
        "id": "boundaries",
        "name": "India administrative boundaries",
        "shortName": "Boundary files",
        "organisation": "udit-001/india-maps-data (Census 2011/2016 district files); india-in-data (state outline)",
        "tier": 2,
        "tag": "supplementary",
        "dataset": "State and district boundary GeoJSON",
        "url": "https://github.com/udit-001/india-maps-data",
        "landingUrl": "https://github.com/india-in-data/india-states-2019",
        "methodology": "State outlines derive from india-in-data/india-states-2019 and are dissolved to 36 states and union territories, with Dadra and Nagar Haveli and Daman and Diu combined. District outlines derive from udit-001/india-maps-data (Census 2011/2016 vintage). Geometry is simplified for web rendering. Boundaries are for analytical display only and are not a legal survey.",
        "coverage": "36 states and union territories; district boundaries",
        "reliability": "Tier 2 · open geospatial reference · simplified",
    },
]

MONITORED_SOURCES = [
    {"name": "National Government Services / NGDRS", "url": "https://ngdrs.gov.in/", "use": "State registration information, registration statistics and links to state registration portals.", "status": "Not yet ingested"},
    {"name": "MoSPI", "url": "https://mospi.gov.in/", "use": "Household consumption, income and economic context; official statistical publications.", "status": "Not yet ingested"},
    {"name": "Ministry of Housing and Urban Affairs", "url": "https://mohua.gov.in/", "use": "Urban housing, PMAY-Urban and urban development statistics.", "status": "Not yet ingested"},
    {"name": "Census of India", "url": "https://censusindia.gov.in/", "use": "Population, urbanisation, household characteristics and housing stock.", "status": "Not yet ingested"},
    {"name": "Maharashtra IGR", "url": "https://igrmaharashtra.gov.in/", "use": "Annual Statement of Rates and registration information.", "status": "Portal linked; dataset not yet ingested"},
    {"name": "Karnataka Kaveri", "url": "https://kaveri.karnataka.gov.in/", "use": "Property registration and guidance value information.", "status": "Portal linked; dataset not yet ingested"},
    {"name": "Telangana Registration and Stamps", "url": "https://registration.telangana.gov.in/", "use": "Registration statistics and market value guidelines.", "status": "Portal linked; dataset not yet ingested"},
    {"name": "Tamil Nadu Registration Department", "url": "https://www.tnreginet.gov.in/", "use": "Registration information and guideline values.", "status": "Portal linked; dataset not yet ingested"},
    {"name": "Delhi Revenue Department", "url": "https://revenue.delhi.gov.in/", "use": "Circle rates and stamp duty information.", "status": "Portal linked; dataset not yet ingested"},
    {"name": "Uttar Pradesh Stamp and Registration Department", "url": "https://igrsup.gov.in/", "use": "Stamp duty, circle rates and registration information.", "status": "Portal linked; dataset not yet ingested"},
    {"name": "NHB Housing Rental Index (HRI)", "url": "https://residex.nhbonline.org.in/", "use": "Official housing rental index, part of the wider NHB RESIDEX family.", "status": "No machine-readable city series ingested yet"},
]

# ---------------------------------------------------------------------------
# States and cities
# ---------------------------------------------------------------------------
# code, name, type, region, capital
STATE_INFO = [
    ("AP", "Andhra Pradesh", "State", "South", "Amaravati"),
    ("AR", "Arunachal Pradesh", "State", "North-East", "Itanagar"),
    ("AS", "Assam", "State", "North-East", "Dispur"),
    ("BR", "Bihar", "State", "East", "Patna"),
    ("CG", "Chhattisgarh", "State", "Central", "Raipur"),
    ("GA", "Goa", "State", "West", "Panaji"),
    ("GJ", "Gujarat", "State", "West", "Gandhinagar"),
    ("HR", "Haryana", "State", "North", "Chandigarh"),
    ("HP", "Himachal Pradesh", "State", "North", "Shimla"),
    ("JH", "Jharkhand", "State", "East", "Ranchi"),
    ("KA", "Karnataka", "State", "South", "Bengaluru"),
    ("KL", "Kerala", "State", "South", "Thiruvananthapuram"),
    ("MP", "Madhya Pradesh", "State", "Central", "Bhopal"),
    ("MH", "Maharashtra", "State", "West", "Mumbai"),
    ("MN", "Manipur", "State", "North-East", "Imphal"),
    ("ML", "Meghalaya", "State", "North-East", "Shillong"),
    ("MZ", "Mizoram", "State", "North-East", "Aizawl"),
    ("NL", "Nagaland", "State", "North-East", "Kohima"),
    ("OR", "Odisha", "State", "East", "Bhubaneswar"),
    ("PB", "Punjab", "State", "North", "Chandigarh"),
    ("RJ", "Rajasthan", "State", "North", "Jaipur"),
    ("SK", "Sikkim", "State", "North-East", "Gangtok"),
    ("TN", "Tamil Nadu", "State", "South", "Chennai"),
    ("TS", "Telangana", "State", "South", "Hyderabad"),
    ("TR", "Tripura", "State", "North-East", "Agartala"),
    ("UP", "Uttar Pradesh", "State", "North", "Lucknow"),
    ("UT", "Uttarakhand", "State", "North", "Dehradun"),
    ("WB", "West Bengal", "State", "East", "Kolkata"),
    ("AN", "Andaman and Nicobar Islands", "Union Territory", "East", "Port Blair"),
    ("CH", "Chandigarh", "Union Territory", "North", "Chandigarh"),
    ("DH", "Dadra and Nagar Haveli and Daman and Diu", "Union Territory", "West", "Daman"),
    ("DL", "Delhi", "Union Territory", "North", "New Delhi"),
    ("JK", "Jammu and Kashmir", "Union Territory", "North", "Srinagar & Jammu"),
    ("LA", "Ladakh", "Union Territory", "North", "Leh"),
    ("LD", "Lakshadweep", "Union Territory", "South", "Kavaratti"),
    ("PY", "Puducherry", "Union Territory", "South", "Puducherry"),
]
STATE_BY_NAME = {s[1]: s for s in STATE_INFO}
STATE_BY_CODE = {s[0]: s for s in STATE_INFO}

GEO_STATE_MAP = {
    "Andaman & Nicobar Island": "AN",
    "Andhra Pradesh": "AP",
    "Arunachal Pradesh": "AR",
    "Assam": "AS",
    "Bihar": "BR",
    "Chandigarh": "CH",
    "Chhattisgarh": "CG",
    "Dadara & Nagar Havelli": "DH",
    "Daman & Diu": "DH",
    "Goa": "GA",
    "Gujarat": "GJ",
    "Haryana": "HR",
    "Himachal Pradesh": "HP",
    "Jammu & Kashmir": "JK",
    "Jharkhand": "JH",
    "Karnataka": "KA",
    "Kerala": "KL",
    "Ladakh": "LA",
    "Lakshadweep": "LD",
    "Madhya Pradesh": "MP",
    "Maharashtra": "MH",
    "Manipur": "MN",
    "Meghalaya": "ML",
    "Mizoram": "MZ",
    "NCT of Delhi": "DL",
    "Nagaland": "NL",
    "Odisha": "OR",
    "Puducherry": "PY",
    "Punjab": "PB",
    "Rajasthan": "RJ",
    "Sikkim": "SK",
    "Tamil Nadu": "TN",
    "Telangana": "TS",
    "Tripura": "TR",
    "Uttar Pradesh": "UP",
    "Uttarakhand": "UT",
    "West Bengal": "WB",
}

DISTRICT_FILES = {
    "AN": "andaman-and-nicobar-islands", "AP": "andhra-pradesh", "AR": "arunachal-pradesh",
    "AS": "assam", "BR": "bihar", "CH": "chandigarh", "CG": "chhattisgarh", "DH": "dnh-and-dd",
    "DL": "delhi", "GA": "goa", "GJ": "gujarat", "HR": "haryana", "HP": "himachal-pradesh",
    "JK": "jammu-and-kashmir", "JH": "jharkhand", "KA": "karnataka", "KL": "kerala",
    "LA": "ladakh", "LD": "lakshadweep", "MP": "madhya-pradesh", "MH": "maharashtra",
    "MN": "manipur", "ML": "meghalaya", "MZ": "mizoram", "NL": "nagaland", "OR": "odisha",
    "PY": "puducherry", "PB": "punjab", "RJ": "rajasthan", "SK": "sikkim", "TN": "tamil-nadu",
    "TS": "telangana", "TR": "tripura", "UP": "uttar-pradesh", "UT": "uttarakhand", "WB": "west-bengal",
}

# NHB city name, display name, state code, lat, lon, rbi source name, rental name, focus, aliases
CITY_ROWS = [
    ("Ahmedabad", "Ahmedabad", "GJ", 23.0225, 72.5714, "Ahmedabad", "Ahmedabad", True, ["Amdavad"]),
    ("Bengaluru", "Bengaluru", "KA", 12.9716, 77.5946, "Bangalore", "Bengaluru", True, ["Bangalore"]),
    ("Bhiwadi", "Bhiwadi", "RJ", 28.2100, 76.8600, None, None, False, []),
    ("Bhopal", "Bhopal", "MP", 23.2599, 77.4126, None, None, False, []),
    ("Bhubaneswar", "Bhubaneswar", "OR", 20.2961, 85.8245, None, None, False, []),
    ("Bidhan Nagar (Excluding Rajarhat)", "Bidhan Nagar", "WB", 22.5867, 88.4170, None, None, False, ["Bidhannagar"]),
    ("Chakan", "Chakan", "MH", 18.7606, 73.8630, None, None, False, []),
    ("Chandigarh (Tricity)", "Chandigarh", "CH", 30.7333, 76.7794, "Chandigarh", None, True, ["Tricity"]),
    ("Chennai", "Chennai", "TN", 13.0827, 80.2707, "Chennai", "Chennai", True, ["Madras"]),
    ("Coimbatore", "Coimbatore", "TN", 11.0168, 76.9558, None, None, False, ["Kovai"]),
    ("Dehradun", "Dehradun", "UT", 30.3165, 78.0322, None, None, False, []),
    ("Delhi", "Delhi", "DL", 28.6139, 77.2090, "Delhi", "Delhi", True, ["New Delhi", "NCT of Delhi"]),
    ("Faridabad", "Faridabad", "HR", 28.4089, 77.3178, None, None, False, []),
    ("Gandhinagar", "Gandhinagar", "GJ", 23.2156, 72.6369, None, None, False, []),
    ("Ghaziabad", "Ghaziabad", "UP", 28.6692, 77.4538, "Ghaziabad", None, False, []),
    ("Greater Noida", "Greater Noida", "UP", 28.4744, 77.5040, None, "Greater Noida", True, []),
    ("Gurugram", "Gurugram", "HR", 28.4595, 77.0266, None, "Gurugram", False, ["Gurgaon"]),
    ("Guwahati", "Guwahati", "AS", 26.1445, 91.7362, None, None, False, []),
    ("Howrah", "Howrah", "WB", 22.5958, 88.2636, None, None, False, []),
    ("Hyderabad", "Hyderabad", "TS", 17.3850, 78.4867, "Hyderabad", "Hyderabad", True, []),
    ("Indore", "Indore", "MP", 22.7196, 75.8577, None, None, False, []),
    ("Jaipur", "Jaipur", "RJ", 26.9124, 75.7873, "Jaipur", None, True, []),
    ("Kalyan Dombivali", "Kalyan-Dombivli", "MH", 19.2437, 73.1355, None, None, False, ["Kalyan Dombivali"]),
    ("Kanpur", "Kanpur", "UP", 26.4499, 80.3319, "Kanpur", None, False, []),
    ("Kochi", "Kochi", "KL", 9.9312, 76.2673, "Kochi", None, True, ["Cochin"]),
    ("Kolkata", "Kolkata", "WB", 22.5726, 88.3639, "Kolkata", "Kolkata", True, ["Calcutta"]),
    ("Lucknow", "Lucknow", "UP", 26.8467, 80.9462, "Lucknow", None, True, []),
    ("Ludhiana", "Ludhiana", "PB", 30.9010, 75.8573, None, None, False, []),
    ("Meerut", "Meerut", "UP", 28.9845, 77.7064, None, None, False, []),
    ("Mira Bhayander", "Mira-Bhayandar", "MH", 19.2813, 72.8682, None, None, False, ["Mira Bhayander"]),
    ("Mumbai", "Mumbai", "MH", 19.0760, 72.8777, "Mumbai", "Mumbai", True, ["Bombay"]),
    ("Nagpur", "Nagpur", "MH", 21.1458, 79.0882, "Nagpur", None, True, []),
    ("Nashik", "Nashik", "MH", 19.9975, 73.7898, None, None, False, ["Nasik"]),
    ("Navi Mumbai", "Navi Mumbai", "MH", 19.0330, 73.0297, None, "Navi Mumbai", True, []),
    ("New Town Kolkata", "New Town Kolkata", "WB", 22.5850, 88.4600, None, None, False, ["Rajarhat"]),
    ("Noida", "Noida", "UP", 28.5355, 77.3910, None, "Noida", False, []),
    ("Panvel", "Panvel", "MH", 18.9894, 73.1175, None, None, False, []),
    ("Patna", "Patna", "BR", 25.5941, 85.1376, None, None, False, []),
    ("Pimpri Chinchwad", "Pimpri-Chinchwad", "MH", 18.6298, 73.7997, None, None, False, ["PCMC"]),
    ("Pune", "Pune", "MH", 18.5204, 73.8567, "Pune", "Pune", True, ["Poona"]),
    ("Raipur", "Raipur", "CG", 21.2514, 81.6296, None, None, False, []),
    ("Rajkot", "Rajkot", "GJ", 22.3039, 70.8022, None, None, False, []),
    ("Ranchi", "Ranchi", "JH", 23.3441, 85.3096, None, None, False, []),
    ("Surat", "Surat", "GJ", 21.1702, 72.8311, None, None, False, []),
    ("Thane", "Thane", "MH", 19.2183, 72.9781, "Thane", "Thane", True, []),
    ("Thiruvananthapuram", "Thiruvananthapuram", "KL", 8.5241, 76.9366, "Thiruvananthapuram", None, False, ["Trivandrum"]),
    ("Vadodara", "Vadodara", "GJ", 22.3072, 73.1812, None, None, False, ["Baroda"]),
    ("Vasai Virar", "Vasai-Virar", "MH", 19.3919, 72.8397, None, None, False, ["Vasai Virar"]),
    ("Vijayawada", "Vijayawada", "AP", 16.5062, 80.6480, None, None, False, []),
    ("Vizag", "Visakhapatnam", "AP", 17.6868, 83.2185, None, None, False, ["Vizag", "Vishakhapatnam"]),
]
# RBI city not in the NHB list
EXTRA_CITIES = [
    ("Gautam Buddha Nagar", "Gautam Buddha Nagar", "UP", 28.5355, 77.3910, "Gautam Buddha Nagar", None, False, ["GB Nagar"]),
]

RBI_2010_NAMES = {"Ahmedabad", "Bangalore", "Chennai", "Delhi", "Jaipur", "Kanpur", "Kochi", "Kolkata", "Lucknow", "Mumbai"}

DHUBRI = None  # sentinel placeholder


def clean_city_slug(name: str) -> str:
    return slugify(name)


# ---------------------------------------------------------------------------
# Raw series loading
# ---------------------------------------------------------------------------
def read_series_csv(path: Path, suffix: str, prefix_filter: str | None = None):
    """Return {source_city: [(date, value), ...]} for a wide CSV."""
    with path.open(newline="", encoding="utf-8-sig") as fh:
        rows = list(csv.reader(fh))
    header = rows[0]
    columns = {}
    for idx, col in enumerate(header[1:], start=1):
        if prefix_filter and not col.startswith(prefix_filter):
            continue
        city = col.split(",")[0].strip()
        columns[city] = idx
    out = {city: [] for city in columns}
    for row in rows[1:]:
        if not row:
            continue
        date = row[0].strip()
        for city, idx in columns.items():
            if idx >= len(row):
                continue
            raw = row[idx].strip()
            if raw == "":
                continue
            try:
                out[city].append((date, float(raw)))
            except ValueError:
                continue
    return out


def read_multi_series(path: Path, patterns: dict[str, str]):
    """Return {pattern_key: {city: [(date, value)]}} where patterns maps key -> column suffix."""
    with path.open(newline="", encoding="utf-8-sig") as fh:
        rows = list(csv.reader(fh))
    header = rows[0]
    out = {key: {} for key in patterns}
    for idx, col in enumerate(header[1:], start=1):
        for key, suffix in patterns.items():
            if col.endswith(suffix):
                city = col.split(",")[0].strip()
                series = []
                for row in rows[1:]:
                    if idx < len(row) and row[idx].strip() != "":
                        try:
                            series.append((row[0].strip(), float(row[idx])))
                        except ValueError:
                            pass
                out[key][city] = series
                break
    return out


print("Reading raw files...")
rbi2022 = read_series_csv(RAW / "housing-rbi-2022.csv", "base 2022-23 = 100")
rbi2010 = read_series_csv(RAW / "housing-rbi-2010.csv", "base 2010-11 = 100")
nhb2025 = read_series_csv(RAW / "housing-residex-2025.csv", "HPI at assessment prices (current quarter)")
nhb2018 = read_series_csv(RAW / "housing-residex-2018.csv", "HPI at assessment prices (current quarter)")
nhb_prices = read_series_csv(RAW / "housing-residex-prices-2018.csv", "₹ per sq ft, all sizes (four-quarter moving average)")

with (RAW / "bis-property.csv").open(newline="", encoding="utf-8-sig") as fh:
    bis_rows = list(csv.reader(fh))
bis_trend = []
for row in bis_rows[1:]:
    if not row or not row[0]:
        continue
    bis_trend.append({
        "date": row[0],
        "value": float(row[1]) if row[1] else None,
        "real": float(row[2]) if len(row) > 2 and row[2] else None,
        "yoy": float(row[3]) if len(row) > 3 and row[3] else None,
        "realYoy": float(row[4]) if len(row) > 4 and row[4] else None,
    })

# ---------------------------------------------------------------------------
# Rental data (extracted from Magicbricks Rental Index JFM'26, pages 6-7)
# ---------------------------------------------------------------------------
RENTAL_ROWS = [
    # name, rentQoQ, rentYoy, demandQoQ, supplyQoQ, demandYoy, supplyYoy, grossYield
    ("Ahmedabad", 1.0, 3.2, 0.1, 10.0, -2.3, 17.0, 4.03),
    ("Bengaluru", 8.6, 12.5, 5.2, 9.5, 2.4, 16.0, 4.19),
    ("Chennai", 7.2, 10.5, -3.9, 10.1, -7.0, 13.0, 4.87),
    ("Delhi", 1.9, 6.4, 0.1, 5.6, 0.1, 7.0, 2.71),
    ("Greater Noida", -9.7, -0.4, 0.2, 10.4, -9.9, 11.0, 2.27),
    ("Gurugram", -1.1, -2.5, 0.9, 10.4, -4.6, 16.0, 2.45),
    ("Hyderabad", 1.5, 15.0, 2.0, 8.0, 2.8, 10.0, 4.06),
    ("Kolkata", 6.5, 13.3, -6.5, 7.2, -3.7, 7.0, 4.81),
    ("Mumbai", 1.9, 10.3, -1.8, 11.0, -2.2, 22.0, 3.44),
    ("Navi Mumbai", 4.3, 9.8, -1.9, 10.5, -6.5, 6.0, 3.39),
    ("Noida", 0.1, 5.6, -0.2, 6.5, -6.7, 7.0, 2.14),
    ("Pune", 4.9, 6.6, 0.9, 10.4, -8.2, 7.0, 3.13),
    ("Thane", 2.8, 11.1, 1.2, 9.9, -8.2, 18.0, 3.23),
]
RENTAL_INDIA = {"rentQoQ": 2.0, "rentYoy": 14.0, "demandQoQ": 0.6, "demandYoy": -2.1, "supplyQoQ": 9.0, "supplyYoy": 12.0, "yield": 4.24}
RENTAL_BY_NAME = {r[0]: r for r in RENTAL_ROWS}

# ---------------------------------------------------------------------------
# Locality demonstration sample
# ---------------------------------------------------------------------------
LOCALITY_ROWS = {
    "Pune": [
        ("Baner", 18.5590, 73.7868, 0.92), ("Kharadi", 18.5515, 73.9400, 0.95),
        ("Wakad", 18.5975, 73.7620, 0.82), ("Hinjewadi", 18.5913, 73.7389, 0.78),
        ("Hadapsar", 18.5089, 73.9260, 0.74), ("Viman Nagar", 18.5679, 73.9143, 0.98),
        ("Kothrud", 18.5074, 73.8077, 0.96), ("Magarpatta", 18.5150, 73.9280, 0.88),
    ],
    "Bengaluru": [
        ("Whitefield", 12.9698, 77.7500, 0.95), ("Indiranagar", 12.9784, 77.6408, 1.18),
        ("Koramangala", 12.9352, 77.6245, 1.15), ("Electronic City", 12.8399, 77.6770, 0.72),
        ("Hebbal", 13.0358, 77.5970, 0.90),
    ],
    "Mumbai": [
        ("Bandra West", 19.0596, 72.8295, 1.25), ("Andheri West", 19.1364, 72.8296, 0.95),
        ("Powai", 19.1176, 72.9060, 1.00), ("Lower Parel", 18.9977, 72.8257, 1.15),
        ("Borivali", 19.2307, 72.8567, 0.80),
    ],
    "Hyderabad": [
        ("Gachibowli", 17.4401, 78.3489, 0.95), ("HITEC City", 17.4435, 78.3772, 0.98),
        ("Banjara Hills", 17.4126, 78.4394, 1.20), ("Kondapur", 17.4615, 78.3640, 0.88),
    ],
    "Delhi": [
        ("Saket", 28.5245, 77.2066, 0.95), ("Dwarka", 28.5921, 77.0460, 0.78),
        ("Rohini", 28.7495, 77.0565, 0.72), ("Greater Kailash", 28.5494, 77.2422, 1.05),
    ],
    "Chennai": [
        ("Velachery", 12.9750, 80.2210, 0.80), ("OMR–Thoraipakkam", 12.9390, 80.2360, 0.82),
        ("Adyar", 13.0012, 80.2565, 1.15), ("Anna Nagar", 13.0850, 80.2101, 1.00),
    ],
    "Kolkata": [
        ("Salt Lake", 22.5800, 88.4300, 0.90), ("New Town", 22.5900, 88.4700, 0.82),
        ("Ballygunge", 22.5250, 88.3650, 1.20), ("Behala", 22.4980, 88.3200, 0.68),
    ],
    "Ahmedabad": [
        ("Satellite", 23.0300, 72.5100, 0.95), ("Prahlad Nagar", 23.0100, 72.5100, 0.98),
        ("Bopal", 23.0300, 72.4700, 0.78), ("Maninagar", 22.9960, 72.6020, 0.72),
    ],
    "Jaipur": [
        ("Malviya Nagar", 26.8500, 75.8100, 0.95), ("Vaishali Nagar", 26.9100, 75.7400, 0.88),
        ("Mansarovar", 26.8500, 75.7700, 0.78), ("C-Scheme", 26.9100, 75.8000, 1.10),
    ],
    "Lucknow": [
        ("Gomti Nagar", 26.8500, 81.0000, 0.95), ("Hazratganj", 26.8500, 80.9400, 1.05),
        ("Alambagh", 26.8100, 80.9100, 0.75),
    ],
    "Kochi": [
        ("Kakkanad", 10.0000, 76.3300, 0.90), ("Marine Drive", 9.9750, 76.2750, 1.15),
        ("Edappally", 10.0250, 76.3050, 0.88),
    ],
    "Nagpur": [
        ("Dharampeth", 21.1400, 79.0700, 1.05), ("Wardha Road", 21.1000, 79.0500, 0.85),
        ("MIHAN", 21.0500, 79.0500, 0.72),
    ],
    "Chandigarh": [
        ("Sector 17", 30.7410, 76.7820, 1.05), ("Sector 35", 30.7250, 76.7650, 0.92),
        ("Sector 43", 30.7100, 76.7800, 0.86),
    ],
    "Navi Mumbai": [
        ("Kharghar", 19.0470, 73.0700, 0.92), ("Panvel", 18.9894, 73.1175, 0.85),
        ("Vashi", 19.0771, 72.9986, 1.00), ("Airoli", 19.1550, 72.9990, 0.88),
    ],
    "Thane": [
        ("Majiwada", 19.2300, 72.9800, 0.95), ("Ghodbunder Road", 19.2500, 72.9700, 0.88),
        ("Kolshet", 19.2350, 72.9550, 0.82), ("Wagle Estate", 19.1970, 72.9500, 0.85),
    ],
}

# Annual household income assumptions (INR / year) — demonstration only
DEMO_INCOME = {
    "mumbai": 1440000, "delhi": 1520000, "bengaluru": 1680000, "hyderabad": 1390000,
    "pune": 1420000, "chennai": 1260000, "kolkata": 1080000, "ahmedabad": 960000,
    "jaipur": 920000, "lucknow": 840000, "kanpur": 760000, "kochi": 1010000,
    "thiruvananthapuram": 980000, "chandigarh": 1180000, "nagpur": 890000,
    "thane": 1280000, "ghaziabad": 1020000, "gautam-buddha-nagar": 1120000,
}
DEMO_REG_BASE = {
    "mumbai": 14500, "delhi": 12800, "bengaluru": 16200, "hyderabad": 11900, "pune": 13800,
    "chennai": 9700, "kolkata": 8800, "ahmedabad": 9200, "jaipur": 7600, "lucknow": 6900,
    "kanpur": 5200, "kochi": 5700, "thiruvananthapuram": 4300, "chandigarh": 3900,
    "nagpur": 5100, "thane": 8400, "ghaziabad": 6200, "gautam-buddha-nagar": 6800,
}

# ---------------------------------------------------------------------------
# Build city series
# ---------------------------------------------------------------------------
all_city_rows = CITY_ROWS + EXTRA_CITIES
cities = []
city_by_nhb = {}
city_by_rbi = {}
city_by_rental = {}
city_by_id = {}

for (nhb_name, display, st_code, lat, lon, rbi_name, rental_name, focus, aliases) in all_city_rows:
    st = STATE_BY_CODE[st_code]
    cid = clean_city_slug(display)
    rbi_series = []
    if rbi_name and rbi_name in rbi2022:
        rbi_series = [{"date": d, "value": round(v, 2)} for d, v in rbi2022[rbi_name]]
    rbi_series_2010 = []
    if rbi_name and rbi_name in rbi2010:
        rbi_series_2010 = [{"date": d, "value": round(v, 2)} for d, v in rbi2010[rbi_name]]
    nhb_series_2025 = [{"date": d, "value": round(v, 2)} for d, v in nhb2025.get(nhb_name, [])]
    nhb_series_2018 = [{"date": d, "value": round(v, 2)} for d, v in nhb2018.get(nhb_name, [])]
    price_series = [{"date": d, "value": round(v, 0)} for d, v in nhb_prices.get(nhb_name, [])]
    rental = None
    if rental_name and rental_name in RENTAL_BY_NAME:
        r = RENTAL_BY_NAME[rental_name]
        rental = {
            "period": RENTAL_PERIOD, "label": RENTAL_LABEL, "sourceId": "mb-rental", "tag": "supplementary",
            "rentQoQ": r[1], "rentYoy": r[2], "demandQoQ": r[3], "supplyQoQ": r[4],
            "demandYoy": r[5], "supplyYoy": r[6], "grossYield": r[7],
            "indiaYield": RENTAL_INDIA["yield"], "yieldYear": 2026,
            "measure": "Asking rents and gross rental yield from listing-platform research; not registered leases.",
        }
    city = {
        "id": cid, "slug": cid, "name": display, "stateId": st[0], "stateName": st[1],
        "stateSlug": slugify(st[1]), "region": st[3], "lat": lat, "lon": lon,
        "nhbName": nhb_name, "rbiName": rbi_name, "rentalName": rental_name,
        "aliases": aliases, "isFocus": focus, "hasLocalities": display in LOCALITY_ROWS,
        "coverage": {
            "rbi": bool(rbi_series), "nhb": bool(nhb_series_2025), "prices": bool(price_series),
            "rental": rental is not None, "demo": cid in DEMO_INCOME, "localities": display in LOCALITY_ROWS,
        },
        "rbiSeries": rbi_series, "rbi2010Series": rbi_series_2010,
        "nhb2025Series": nhb_series_2025, "nhb2018Series": nhb_series_2018, "priceSeries": price_series,
        "rental": rental, "snapshots": {},
        "sourceNotes": {
            "rbi": "RBI HPI, base 2022-23 = 100. Transaction-registration data. Chennai includes commercial properties.",
            "nhb": "NHB RESIDEX HPI at assessment prices, base 2024-25 = 100. Lender valuation data.",
            "prices": "NHB RESIDEX assessment price, ₹ per sq ft of carpet area, all sizes, four-quarter moving average (2017-18-base series, latest Oct–Dec 2025).",
            "rental": "Magicbricks Research Rental Index, Jan–Mar 2026. Listing-based asking rents; gross rental yield as published.",
        },
    }
    cities.append(city)
    city_by_id[cid] = city
    city_by_nhb[nhb_name] = city
    if rbi_name:
        city_by_rbi[rbi_name] = city
    if rental_name:
        city_by_rental[rental_name] = city

# Ensure RBI names are fully mapped
for name in rbi2022:
    if name not in city_by_rbi:
        raise SystemExit(f"Unmapped RBI city: {name}")


def value_at(series, date):
    for row in series:
        if row["date"] == date:
            return row["value"]
    return None


def series_index(series):
    return {row["date"]: row["value"] for row in series}


def date_shift(date: str, quarters: int) -> str:
    y, m, _ = (int(x) for x in date.split("-"))
    total = y * 12 + (m - 1) + quarters * 3
    ny, nm = divmod(total, 12)
    return f"{ny:04d}-{nm + 1:02d}-01"


# Attach quick lookup indexes used below (removed before writing JSON? small overhead is fine, but strip)
for c in cities:
    c["_rbi"] = series_index(c["rbiSeries"])
    c["_nhb"] = series_index(c["nhb2025Series"])
    c["_psf"] = series_index(c["priceSeries"])


def latest_psf_at(city, date):
    """NHB price per sq ft for the 2025-base snapshot date. Uses the 2017-18-base series
    only as a demonstration bridge for 2026 quarters (the latest official price is Oct-Dec 2025)."""
    if not city["priceSeries"]:
        return None
    if date in city["_psf"]:
        return city["_psf"][date]
    return city["priceSeries"][-1]["value"]


# ---------------------------------------------------------------------------
# Demo fundamentals
# ---------------------------------------------------------------------------
def demo_fundamentals(city):
    """Deterministic synthetic sample for 18 RBI cities. Clearly tagged demo."""
    if city["id"] not in DEMO_INCOME:
        return None
    rng = random.Random(f"BHUVAN-DEMO-{city['id']}")
    # hidden prior year (4 quarters) + five visible quarters = 9 quarters
    dates = [date_shift(PERIOD_VALUES[-1], i) for i in range(-4, 5)]
    base = DEMO_REG_BASE[city["id"]]
    trend = rng.uniform(-0.015, 0.035)
    regs = []
    for i, d in enumerate(dates):
        seasonal = 1.0 + 0.06 * math.sin((i % 4) * math.pi / 2 + rng.uniform(-0.3, 0.3))
        vol = base * (1 + trend) ** i * seasonal * rng.uniform(0.93, 1.07)
        regs.append({"date": d, "volume": int(round(vol))})
    reg_by_date = {r["date"]: r["volume"] for r in regs}
    income = DEMO_INCOME[city["id"]]
    psf_latest = city["priceSeries"][-1]["value"] if city["priceSeries"] else None
    guidance = round((psf_latest * 0.62) / 50) * 50 if psf_latest else None
    out = {}
    reg_trend = rng.uniform(-0.04, 0.07)
    launch_trend = rng.uniform(-0.05, 0.10)
    for idx, date in enumerate(PERIOD_VALUES):
        i = idx + 4
        volume = reg_by_date[date]
        prev_year_volume = reg_by_date[dates[i - 4]]
        reg_yoy = (volume / prev_year_volume - 1) * 100
        launches = int(round(volume * rng.uniform(0.115, 0.19) * (1 + launch_trend) ** idx))
        prior_launches = max(1, int(round(launches / (1 + rng.uniform(-0.10, 0.18)))))
        launch_yoy = (launches / prior_launches - 1) * 100
        construction_yoy = round(rng.uniform(-6.5, 14.5), 1)
        supply_months = round(rng.uniform(8.5, 21.0), 1)
        psf = latest_psf_at(city, date)
        pti = round((psf * 646) / income, 1) if psf else None
        out[date] = {
            "tag": "demo", "sourceId": "demo-market",
            "registrations": volume, "registrationYoy": round(reg_yoy, 1),
            "newLaunches": launches, "newLaunchYoy": round(launch_yoy, 1),
            "constructionYoy": construction_yoy, "supplyMonths": supply_months,
            "householdIncome": income, "incomeBasis": "BHUVAN demonstration assumption (synthetic)",
            "pricePsfUsed": psf, "priceToIncome": pti,
            "guidancePsf": guidance, "guidanceDate": "2026-04-01",
            "guidanceNote": "Demonstration benchmark only. Not an official circle rate or guidance value.",
            "ptiNote": "Price-to-income illustration: NHB 646 sq ft benchmark flat value divided by a demonstration annual household income.",
        }
    # Historical demo affordability series: NHB price per sq ft (official) / assumed income growing 6% p.a.
    hist = []
    if city["priceSeries"]:
        for row in city["priceSeries"]:
            d = dt.date.fromisoformat(row["date"])
            years_from_2026 = (2026 + 3 / 12) - (d.year + (d.month - 1) / 12)
            assumed_income = income / ((1.06) ** max(0.0, years_from_2026))
            hist.append({
                "date": row["date"],
                "pricePsf": row["value"],
                "assumedIncome": int(round(assumed_income / 1000) * 1000),
                "priceToIncome": round((row["value"] * 646) / assumed_income, 1),
            })
        # append four 2025-26 / 2026 quarters by holding the latest observed price flat
        for date in PERIOD_VALUES:
            if date > city["priceSeries"][-1]["date"]:
                psf = city["priceSeries"][-1]["value"]
                d = dt.date.fromisoformat(date)
                years_from_2026 = (2026 + 3 / 12) - (d.year + (d.month - 1) / 12)
                assumed_income = income / ((1.06) ** max(0.0, years_from_2026))
                hist.append({
                    "date": date, "pricePsf": psf, "assumedIncome": int(round(assumed_income / 1000) * 1000),
                    "priceToIncome": round((psf * 646) / assumed_income, 1),
                })
    return {"snapshots": out, "affordabilitySeries": hist}


for c in cities:
    demo = demo_fundamentals(c)
    c["_demo"] = demo


# ---------------------------------------------------------------------------
# Snapshots (period-by-period)
# ---------------------------------------------------------------------------
def compute_metrics(series_idx, date, allow_prev_year=True):
    value = series_idx.get(date)
    if value is None:
        return {"value": None, "yoy": None, "qoq": None, "prevQuarter": None, "prevYear": None}
    prev_q = series_idx.get(date_shift(date, -1))
    prev_y = series_idx.get(date_shift(date, -4))
    qoq = round((value / prev_q - 1) * 100, 2) if prev_q else None
    yoy = round((value / prev_y - 1) * 100, 2) if (prev_y and allow_prev_year) else None
    return {"value": round(value, 2), "yoy": yoy, "qoq": qoq, "prevQuarter": prev_q, "prevYear": prev_y}


for c in cities:
    for date in PERIOD_VALUES:
        rbi_metrics = compute_metrics(c["_rbi"], date) if c["coverage"]["rbi"] else None
        nhb_metrics = compute_metrics(c["_nhb"], date) if c["coverage"]["nhb"] else None
        demo = c["_demo"]["snapshots"][date] if c["_demo"] else None
        psf = latest_psf_at(c, date) if c["priceSeries"] else None
        c["snapshots"][date] = {
            "period": date, "periodLabel": quarter_label(date),
            "rbi": rbi_metrics, "nhb": nhb_metrics,
            "pricePsf": {"value": psf, "date": c["priceSeries"][-1]["date"] if c["priceSeries"] and date > c["priceSeries"][-1]["date"] else (date if c["priceSeries"] else None), "tag": "official", "sourceId": "nhb-residex-prices"},
            "demo": demo,
        }

# ---------------------------------------------------------------------------
# Localities
# ---------------------------------------------------------------------------
localities = []
for city_name, rows in LOCALITY_ROWS.items():
    city = city_by_nhb.get(city_name)
    if not city:
        continue
    base_psf = city["priceSeries"][-1]["value"] if city["priceSeries"] else 8000
    loc_ids = []
    for (name, lat, lon, anchor) in rows:
        lid = f"{city['id']}--{slugify(name)}"
        loc_ids.append(lid)
    for (name, lat, lon, anchor) in rows:
        lid = f"{city['id']}--{slugify(name)}"
        rng = random.Random(f"BHUVAN-DEMO-LOCALITY-{lid}")
        price_psf = int(round((base_psf * anchor * rng.uniform(0.94, 1.06)) / 50) * 50)
        rent_psf = round(price_psf * rng.uniform(0.0026, 0.0037), 2)
        guidance_psf = int(round(price_psf * rng.uniform(0.52, 0.68) / 50) * 50)
        price_yoy = round(rng.uniform(-1.5, 15.5), 1)
        rent_yoy = round(rng.uniform(-3.0, 16.0), 1)
        gross_yield = round(rent_psf * 12 / price_psf * 100, 2)
        # 13-quarter synthetic history ending at the latest city period
        series = []
        n = 13
        for k in range(n):
            date = date_shift(DEFAULT_PERIOD, -(n - 1 - k))
            years_back = (n - 1 - k) / 4
            p = price_psf / ((1 + price_yoy / 100) ** years_back) * (1 + 0.012 * math.sin(k * 1.1 + rng.uniform(-0.5, 0.5)))
            r = rent_psf / ((1 + rent_yoy / 100) ** years_back) * (1 + 0.015 * math.sin(k * 0.9 + rng.uniform(-0.5, 0.5)))
            series.append({"date": date, "pricePsf": int(round(p / 10) * 10), "rentPsfMonth": round(r, 2)})
        nearby = [x for x in loc_ids if x != lid]
        localities.append({
            "id": lid, "slug": lid, "name": name, "cityId": city["id"], "citySlug": city["slug"],
            "cityName": city["name"], "stateName": city["stateName"], "lat": lat, "lon": lon,
            "tag": "demo", "sourceId": "demo-locality", "updated": "2026-04-01",
            "period": DEFAULT_PERIOD, "periodLabel": quarter_label(DEFAULT_PERIOD),
            "dataType": "Demonstration sample — synthetic asking-price and rent illustration, not observed listings or registered transactions.",
            "areaBasis": "Illustrative; assumes carpet-area pricing. Not a valuation.",
            "pricePsf": price_psf, "guidancePsf": guidance_psf, "rentPsfMonth": rent_psf,
            "grossYield": gross_yield, "priceYoy": price_yoy, "rentYoy": rent_yoy,
            "series": series, "nearby": nearby[:4],
            "coverage": "Demonstration sample only. No traceable locality-level transaction, listing or rental dataset is ingested for this locality yet.",
        })

for c in cities:
    c["localities"] = [l["id"] for l in localities if l["cityId"] == c["id"]]

# ---------------------------------------------------------------------------
# Aggregates
# ---------------------------------------------------------------------------
def percentile(values, p):
    vals = sorted(v for v in values if v is not None)
    if not vals:
        return None
    k = (len(vals) - 1) * p
    f = math.floor(k)
    c = math.ceil(k)
    if f == c:
        return vals[int(k)]
    return vals[f] + (vals[c] - vals[f]) * (k - f)


def median(values):
    vals = [v for v in values if v is not None]
    if not vals:
        return None
    return percentile(vals, 0.5)


# Build state objects
states = []
for code, name, typ, region, capital in STATE_INFO:
    slug = slugify(name)
    st_cities = [c for c in cities if c["stateId"] == code]
    rbi_city_ids = [c["id"] for c in st_cities if c["coverage"]["rbi"]]
    nhb_city_ids = [c["id"] for c in st_cities if c["coverage"]["nhb"]]
    rental_city_ids = [c["id"] for c in st_cities if c["coverage"]["rental"]]
    snapshots = {}
    for date in PERIOD_VALUES:
        snaps = [c["snapshots"][date] for c in st_cities]
        rbi_vals = [s["rbi"] for s in snaps if s["rbi"] and s["rbi"]["value"] is not None]
        nhb_vals = [s["nhb"] for s in snaps if s["nhb"] and s["nhb"]["value"] is not None]
        demo_vals = [s["demo"] for s in snaps if s["demo"]]
        psf_vals = [s["pricePsf"]["value"] for s in snaps if s["pricePsf"]["value"] is not None]
        rental_vals = [c["rental"] for c in st_cities if c["rental"]]
        snapshots[date] = {
            "rbi": {
                "index": round_or_none(median([m["value"] for m in rbi_vals])),
                "yoy": round_or_none(median([m["yoy"] for m in rbi_vals])),
                "qoq": round_or_none(median([m["qoq"] for m in rbi_vals])),
                "cityCount": len(rbi_vals), "cities": [c["id"] for c in st_cities if c["snapshots"][date]["rbi"] and c["snapshots"][date]["rbi"]["value"] is not None],
                "tag": "derived", "sourceId": "rbi-hpi",
                "label": "Median across RBI-covered cities in this state/UT. Not an official state index.",
            },
            "nhb": {
                "index": round_or_none(median([m["value"] for m in nhb_vals])),
                "yoy": round_or_none(median([m["yoy"] for m in nhb_vals])),
                "qoq": round_or_none(median([m["qoq"] for m in nhb_vals])),
                "cityCount": len(nhb_vals), "cities": [c["id"] for c in st_cities if c["snapshots"][date]["nhb"] and c["snapshots"][date]["nhb"]["value"] is not None],
                "tag": "derived", "sourceId": "nhb-residex",
                "label": "Median across NHB RESIDEX-covered cities in this state/UT. Not an official state index.",
            },
            "pricePsf": {
                "value": int(round(median(psf_vals))) if psf_vals else None,
                "cityCount": len(psf_vals), "tag": "derived", "sourceId": "nhb-residex-prices",
                "label": "Median NHB assessment price per sq ft (carpet area), latest available official price benchmark.",
            },
            "demo": {
                "priceToIncome": round_or_none(median([d["priceToIncome"] for d in demo_vals]), 1),
                "registrations": int(round(median([d["registrations"] for d in demo_vals]))) if demo_vals else None,
                "registrationYoy": round_or_none(median([d["registrationYoy"] for d in demo_vals]), 1),
                "newLaunches": int(round(median([d["newLaunches"] for d in demo_vals]))) if demo_vals else None,
                "newLaunchYoy": round_or_none(median([d["newLaunchYoy"] for d in demo_vals]), 1),
                "constructionYoy": round_or_none(median([d["constructionYoy"] for d in demo_vals]), 1),
                "supplyMonths": round_or_none(median([d["supplyMonths"] for d in demo_vals]), 1),
                "guidancePsf": int(round(median([d["guidancePsf"] for d in demo_vals]))) if demo_vals else None,
                "cityCount": len(demo_vals), "tag": "demo", "sourceId": "demo-market",
                "label": "Median across demonstration-sample cities in this state/UT.",
            },
            "rental": {
                "rentYoy": round_or_none(median([r["rentYoy"] for r in rental_vals]), 1),
                "rentQoQ": round_or_none(median([r["rentQoQ"] for r in rental_vals]), 1),
                "grossYield": round_or_none(median([r["grossYield"] for r in rental_vals]), 2),
                "cityCount": len(rental_vals), "period": RENTAL_PERIOD,
                "periodLabel": RENTAL_LABEL, "tag": "derived", "sourceId": "mb-rental",
                "label": "Median across Magicbricks-covered cities. Asking rents; not an official index.",
            } if rental_vals else None,
        }
    states.append({
        "id": code, "slug": slug, "name": name, "type": typ, "region": region, "capital": capital,
        "cities": [c["id"] for c in st_cities], "rbiCityIds": rbi_city_ids, "nhbCityIds": nhb_city_ids,
        "rentalCityIds": rental_city_ids,
        "cityCount": len(st_cities), "officialPriceCityCount": len(set(rbi_city_ids + nhb_city_ids)),
        "snapshots": snapshots,
        "latest": snapshots[DEFAULT_PERIOD],
    })

state_by_id = {s["id"]: s for s in states}

# attach stateName/slug and derived caches to cities for convenient front-end use
for c in cities:
    for key in ("_rbi", "_nhb", "_psf", "_demo"):
        c.pop(key, None)
    c["state"] = {"id": c["stateId"], "name": c["stateName"], "slug": c["stateSlug"]}

# ---------------------------------------------------------------------------
# National indicators
# ---------------------------------------------------------------------------
# Official national releases, Q2 FY 2026-27 (RBI, 30 Nov 2026) and Q1 FY 2026-27 (RBI, 24 Aug 2026)
NATIONAL_RBI_LATEST = {
    "index": 120.50, "qoq": 1.9, "yoy": 5.5, "period": "Q2 FY 2026-27", "periodShort": "Jul–Sep 2026",
    "prevQuarter": "Q1 FY 2026-27", "prevYoy": 3.6, "prevQoQ": 0.2,
    "sourceId": "rbi-hpi-release-q2", "prevSourceId": "rbi-hpi-release-q1",
    "baseYear": "2022-23 = 100", "coverage": "18 cities, population-weighted",
}
NHB_NATIONAL_LATEST = {
    "index": 113.09, "yoy": 9.6, "qoq": 3.1, "period": "Q2 FY 2026-27", "periodShort": "Jul–Sep 2026",
    "sourceId": "nhb-residex", "baseYear": "2024-25 = 100", "coverage": "50 cities, population-weighted",
    "note": "The 9.6% annual and 3.1% quarterly changes are as reported in NHB's 11 December 2026 release. The index level is the published 50-city current-quarter assessment-price index.",
}

# Asia: region summary based on state aggregates at a period is computed client-side, but also precompute latest.
REGIONS = ["North", "South", "East", "West", "Central", "North-East"]
regional = []
for region in REGIONS:
    reg_states = [s for s in states if s["region"] == region]
    rbi_yoy = [s["latest"]["rbi"]["yoy"] for s in reg_states if s["latest"]["rbi"]["yoy"] is not None]
    rbi_count = sum(s["latest"]["rbi"]["cityCount"] for s in reg_states)
    regional.append({
        "region": region, "stateCount": len(reg_states), "rbiCityCount": rbi_count,
        "statesWithRbi": sum(1 for s in reg_states if s["latest"]["rbi"]["cityCount"] > 0),
        "medianYoy": round_or_none(median(rbi_yoy)),
        "stateSlugs": [s["slug"] for s in reg_states],
    })

# Ingestion log
rbi_rows = sum(len(v) for v in rbi2022.values()) + sum(len(v) for v in rbi2010.values())
nhb_rows = sum(len(v) for v in nhb2025.values()) + sum(len(v) for v in nhb2018.values())
price_rows = sum(len(v) for v in nhb_prices.values())
INGEST_LOG = [
    {"sourceId": "rbi-hpi", "source": "RBI House Price Index", "lastSuccess": BUILD_DATE, "records": rbi_rows, "coverage": "18 cities × 17 quarters (2022-23 base); 10 cities × 60 quarters (2010-11 base)", "status": "success", "errors": 0, "notes": "Validated against RBI press releases; latest city quarter is Q1 FY 2026-27."},
    {"sourceId": "rbi-hpi-release-q2", "source": "RBI HPI release, Q2 FY 2026-27", "lastSuccess": "2026-12-17", "records": 3, "coverage": "All-India composite (Q2 FY 2026-27)", "status": "success", "errors": 0, "notes": "Index 120.50; +1.9% QoQ; +5.5% YoY."},
    {"sourceId": "rbi-hpi-release-q1", "source": "RBI HPI release, Q1 FY 2026-27", "lastSuccess": "2026-12-17", "records": 1, "coverage": "All-India annual growth comparison", "status": "success", "errors": 0, "notes": "Annual growth 3.6% used as the previous-quarter comparison."},
    {"sourceId": "nhb-residex", "source": "NHB RESIDEX HPI @ Assessment Prices", "lastSuccess": BUILD_DATE, "records": nhb_rows, "coverage": "50 cities × 5 quarters (2024-25 base); 50 cities × 31 quarters (2017-18 base)", "status": "success", "errors": 0, "notes": "Q1 FY 2026-27 is the latest city quarter in the machine-readable series. NHB's 11 Dec 2026 release reports Q2 FY 2026-27 all-India change."},
    {"sourceId": "nhb-residex-prices", "source": "NHB RESIDEX ₹ per sq ft (carpet area)", "lastSuccess": BUILD_DATE, "records": price_rows, "coverage": "50 cities × 31 quarters; latest Oct–Dec 2025", "status": "success", "errors": 0, "notes": "Four-quarter moving average of assessment prices per sq ft, all sizes."},
    {"sourceId": "bis-property", "source": "BIS residential property prices (India)", "lastSuccess": BUILD_DATE, "records": len(bis_trend), "coverage": "India, quarterly, 2009–Q1 2026", "status": "success", "errors": 0, "notes": "Used for long-run national trend only."},
    {"sourceId": "mb-rental", "source": "Magicbricks Rental Index, JFM'26", "lastSuccess": BUILD_DATE, "records": 13, "coverage": "13 cities + all-India; Jan–Mar 2026", "status": "success", "errors": 0, "notes": "Published summary values transcribed from pages 6–7 of the report. Non-governmental, listing-based."},
    {"sourceId": "nhb-hri", "source": "NHB Housing Rental Index (HRI)", "lastSuccess": None, "records": 0, "coverage": "Not ingested", "status": "not_ingested", "errors": 0, "notes": "No machine-readable city-level rental index series located yet. Rental dashboard uses supplementary Magicbricks data and labels this gap."},
    {"sourceId": "ngdrs", "source": "NGDRS and state registration portals", "lastSuccess": None, "records": 0, "coverage": "Not ingested", "status": "not_ingested", "errors": 0, "notes": "Portal links documented; no machine-readable registration dataset is ingested yet. Registration chart uses the demonstration sample."},
    {"sourceId": "demo-market", "source": "BHUVAN demonstration fundamentals", "lastSuccess": BUILD_DATE, "records": 18 * 5, "coverage": "18 cities × 5 quarters (synthetic)", "status": "demo", "errors": 0, "notes": "Fixed synthetic sample. Never presented as official data."},
    {"sourceId": "demo-locality", "source": "BHUVAN demonstration localities", "lastSuccess": BUILD_DATE, "records": len(localities), "coverage": f"{len(LOCALITY_ROWS)} focus cities; synthetic", "status": "demo", "errors": 0, "notes": "Fixed synthetic sample. Not listings, transactions or official guidance values."},
    {"sourceId": "demo-affordability", "source": "BHUVAN demonstration household income", "lastSuccess": BUILD_DATE, "records": len(DEMO_INCOME), "coverage": "18 RBI cities; synthetic", "status": "demo", "errors": 0, "notes": "Fixed income assumptions for affordability illustrations only."},
    {"sourceId": "boundaries", "source": "India state and district boundaries", "lastSuccess": BUILD_DATE, "records": None, "coverage": "36 states/UTs; Census 2011/2016 district files", "status": "success", "errors": 0, "notes": "Simplified for web display. Not a legal survey."},
]

# ---------------------------------------------------------------------------
# GeoJSON helpers
# ---------------------------------------------------------------------------
def simplify_ring(ring, tol):
    """Douglas-Peucker simplification for a closed ring of [lon, lat]."""
    pts = [[float(p[0]), float(p[1])] for p in ring]
    if len(pts) > 1 and pts[0] == pts[-1]:
        pts = pts[:-1]
    if len(pts) <= 4:
        return [[round(p[0], 4), round(p[1], 4)] for p in pts + [pts[0]]] if pts else []

    def perp(p, a, b):
        dx, dy = b[0] - a[0], b[1] - a[1]
        if dx == 0 and dy == 0:
            return math.hypot(p[0] - a[0], p[1] - a[1])
        t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)
        t = max(0.0, min(1.0, t))
        return math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy))

    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        s, e = stack.pop()
        if e <= s + 1:
            continue
        maxd, idx = 0.0, -1
        for i in range(s + 1, e):
            d = perp(pts[i], pts[s], pts[e])
            if d > maxd:
                maxd, idx = d, i
        if maxd > tol and idx != -1:
            keep[idx] = True
            stack.append((s, idx))
            stack.append((idx, e))
    out = [pts[i] for i in range(len(pts)) if keep[i]]
    if len(out) < 3:
        # keep the three most distant-ish vertices for tiny islands
        out = pts[:3]
    out.append(out[0])
    return [[round(p[0], 4), round(p[1], 4)] for p in out]


def simplify_geometry(geom, tol):
    if not geom:
        return None
    t = geom["type"]
    coords = geom["coordinates"]
    if t == "Polygon":
        rings = [simplify_ring(r, tol) for r in coords]
        rings = [r for r in rings if len(r) >= 4]
        return {"type": "Polygon", "coordinates": rings} if rings else None
    if t == "MultiPolygon":
        polys = []
        for poly in coords:
            rings = [simplify_ring(r, tol) for r in poly]
            rings = [r for r in rings if len(r) >= 4]
            if rings:
                polys.append(rings)
        return {"type": "MultiPolygon", "coordinates": polys} if polys else None
    return None


def polygon_parts(geom):
    if geom["type"] == "Polygon":
        return [geom["coordinates"]]
    return [p for p in geom["coordinates"]]


print("Building state boundaries...")
with (RAW / "india-states-2019.geojson").open(encoding="utf-8") as fh:
    raw_states = json.load(fh)

state_polys = {code: [] for code in STATE_BY_CODE}
for feat in raw_states["features"]:
    st_name = feat["properties"].get("ST_NM")
    code = GEO_STATE_MAP.get(st_name)
    if not code:
        print("  skipping unmapped geometry:", st_name)
        continue
    geom = feat.get("geometry")
    if not geom:
        continue
    for poly in polygon_parts(geom):
        state_polys[code].append(poly)

state_features = []
for code, name, typ, region, capital in STATE_INFO:
    polys = []
    for poly in state_polys[code]:
        rings = [simplify_ring(r, 0.01) for r in poly]
        rings = [r for r in rings if len(r) >= 4]
        if rings:
            polys.append(rings)
    if not polys:
        print("  WARNING: no geometry for", code, name)
        continue
    state_features.append({
        "type": "Feature",
        "properties": {"id": code, "name": name, "slug": slugify(name), "type": typ, "region": region},
        "geometry": {"type": "MultiPolygon", "coordinates": polys},
    })

with (GEO / "india-states.geojson").open("w", encoding="utf-8") as fh:
    json.dump({"type": "FeatureCollection", "features": state_features}, fh, separators=(",", ":"))
print(f"  states: {len(state_features)} features, {(GEO / 'india-states.geojson').stat().st_size / 1024:.0f} KB")

# Districts
print("Loading district boundaries...")
dist_dir = RAW / "districts"
dist_dir.mkdir(exist_ok=True)
for code, fname in DISTRICT_FILES.items():
    dest = dist_dir / f"{code}.geojson"
    if dest.exists() and dest.stat().st_size > 200:
        continue
    url = f"https://raw.githubusercontent.com/udit-001/india-maps-data/main/geojson/states/{fname}.geojson"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            dest.write_bytes(resp.read())
    except Exception as exc:  # pragma: no cover
        print("  district download failed", code, exc)

district_features = []
for code, fname in DISTRICT_FILES.items():
    src = dist_dir / f"{code}.geojson"
    if not src.exists():
        continue
    try:
        d = json.loads(src.read_text(encoding="utf-8"))
    except Exception as exc:
        print("  bad district file", code, exc)
        continue
    st = STATE_BY_CODE[code]
    for i, feat in enumerate(d.get("features", [])):
        geom = simplify_geometry(feat.get("geometry"), 0.012)
        if not geom:
            continue
        props = feat.get("properties", {})
        dname = props.get("district") or props.get("DISTRICT") or props.get("NAME_2") or f"District {i + 1}"
        dcode = props.get("dt_code") or f"{code}-{i + 1}"
        district_features.append({
            "type": "Feature",
            "properties": {
                "id": f"{code}-{dcode}", "name": str(dname).strip().title(), "stateId": code,
                "stateName": st[1], "stateSlug": slugify(st[1]), "censusYear": props.get("year", ""),
            },
            "geometry": geom,
        })

with (GEO / "india-districts.geojson").open("w", encoding="utf-8") as fh:
    json.dump({"type": "FeatureCollection", "features": district_features}, fh, separators=(",", ":"))
print(f"  districts: {len(district_features)} features, {(GEO / 'india-districts.geojson').stat().st_size / 1024:.0f} KB")

# Update boundary ingest log with counts
for row in INGEST_LOG:
    if row["sourceId"] == "boundaries":
        row["records"] = len(state_features) + len(district_features)

# ---------------------------------------------------------------------------
# Assemble dataset
# ---------------------------------------------------------------------------
all_rbi_cities = [c for c in cities if c["coverage"]["rbi"]]
all_nhb_cities = [c for c in cities if c["coverage"]["nhb"]]

kpis = [
    {
        "id": "hpi", "label": "All-India House Price Index", "value": NATIONAL_RBI_LATEST["index"],
        "display": "120.50", "unit": "index", "baseYear": "2022-23 = 100",
        "change": NATIONAL_RBI_LATEST["yoy"], "changeLabel": "YoY", "changeUnit": "%",
        "secondary": "+1.9% QoQ", "secondaryValue": NATIONAL_RBI_LATEST["qoq"],
        "period": NATIONAL_RBI_LATEST["period"], "periodShort": NATIONAL_RBI_LATEST["periodShort"],
        "previous": {"label": "Previous quarter", "value": "Q1 FY 2026-27", "note": "+3.6% annual growth in Q1 FY27; +0.2% QoQ in Q4 FY26"},
        "sourceId": "rbi-hpi-release-q2", "tag": "official", "coverage": "18 cities, population-weighted",
        "meaning": "RBI's transaction-based index of residential house prices across 18 cities, rebased to 2022-23 = 100. It measures price change, not the rupee price of a home.",
        "tooltip": "An index of 120.50 means prices are about 20.5% above the 2022-23 average. A higher index does not mean a city is more expensive than another city.",
    },
    {
        "id": "annual-growth", "label": "Annual price growth", "value": NATIONAL_RBI_LATEST["yoy"],
        "display": "5.5%", "unit": "%", "change": 1.9, "changeLabel": "vs Q1 FY27", "changeUnit": "pp",
        "secondary": "Year earlier: 3.5%", "period": NATIONAL_RBI_LATEST["period"],
        "periodShort": NATIONAL_RBI_LATEST["periodShort"],
        "previous": {"label": "Previous quarter", "value": "3.6%", "note": "RBI Q1 FY 2026-27 release"},
        "sourceId": "rbi-hpi-release-q2", "prevSourceId": "rbi-hpi-release-q1", "tag": "official",
        "coverage": "All-India, 18-city composite",
        "meaning": "Change in the All-India House Price Index compared with the same quarter a year earlier.",
        "tooltip": "Annual growth compares the index with its level four quarters earlier. It smooths some of the volatility in a single quarter's registrations.",
    },
    {
        "id": "quarterly-growth", "label": "Quarterly price growth", "value": NATIONAL_RBI_LATEST["qoq"],
        "display": "1.9%", "unit": "%", "change": 1.7, "changeLabel": "vs Q4 FY26", "changeUnit": "pp",
        "secondary": "Q4 FY26: +0.2%", "period": NATIONAL_RBI_LATEST["period"],
        "periodShort": NATIONAL_RBI_LATEST["periodShort"],
        "previous": {"label": "Previous quarter", "value": "+0.2%", "note": "Q4 FY 2025-26, as reported"},
        "sourceId": "rbi-hpi-release-q2", "tag": "official", "coverage": "All-India, 18-city composite",
        "meaning": "Change in the All-India House Price Index compared with the immediately preceding quarter.",
        "tooltip": "Quarterly growth is more sensitive to the mix of homes registered in a quarter. Use it alongside annual growth, not instead of it.",
    },
    {
        "id": "coverage", "label": "Cities with price coverage", "value": len(cities),
        "display": str(len(cities)), "unit": "cities", "change": None, "changeLabel": "", "changeUnit": "",
        "secondary": "36 states & UTs mapped · 18 RBI cities · 50 NHB cities",
        "period": "As built", "periodShort": BUILD_DATE,
        "previous": {"label": "Geography", "value": "36 states & UTs", "note": f"{len(district_features)} district boundaries displayed"},
        "sourceId": "rbi-hpi", "tag": "official", "coverage": "51 city profiles; 18 RBI + 50 NHB city series (18 overlap)",
        "meaning": "BHUVAN publishes a profile for every city in the RBI or NHB city indices. Coverage of official price data differs by city and is shown on every profile.",
        "tooltip": "51 city profiles: 18 cities are in RBI's transaction index, 50 are in NHB RESIDEX, and 17 appear in both. One RBI city (Gautam Buddha Nagar) is not in the NHB list.",
    },
    {
        "id": "period", "label": "Latest available period", "value": NATIONAL_RBI_LATEST["period"],
        "display": "Q2 FY27", "unit": "period", "change": None, "changeLabel": "", "changeUnit": "",
        "secondary": "City HPI & RESIDEX: Q1 FY27 · Rental index: Q1 CY 2026",
        "period": "Q2 FY 2026-27", "periodShort": "Jul–Sep 2026",
        "previous": {"label": "City series", "value": "Q1 FY 2026-27", "note": "Apr–Jun 2026 is the latest quarter available across city indices"},
        "sourceId": "rbi-hpi-release-q2", "tag": "official", "coverage": "Different releases arrive on different dates",
        "meaning": "The most recent observation available for each dataset. BHUVAN never brings a lagging series forward and calls it current.",
        "tooltip": "The All-India HPI and NHB's composite reading were released for Q2 FY 2026-27. City-level RBI and NHB series currently run to Q1 FY 2026-27. The rental index is for Jan–Mar 2026.",
    },
    {
        "id": "rental", "label": "Rental market indicator", "value": RENTAL_INDIA["rentYoy"],
        "display": "+14.0%", "unit": "%", "change": RENTAL_INDIA["rentQoQ"], "changeLabel": "QoQ", "changeUnit": "%",
        "secondary": "Rent YoY, India · gross yield 4.24%",
        "period": RENTAL_LABEL, "periodShort": "Jan–Mar 2026",
        "previous": {"label": "Quarter-on-quarter", "value": "+2.0%", "note": "Magicbricks Rental Index, JFM'26"},
        "sourceId": "mb-rental", "tag": "supplementary", "coverage": "13 cities + all-India; listing-based",
        "meaning": "Magicbricks' all-India rental index change, based on advertised rents on its platform. This is a non-governmental asking-rent measure, not an official rent index or registered lease data.",
        "tooltip": "Read this as a directional signal on advertised rents. It is not comparable to the RBI or NHB house-price indices, and BHUVAN does not combine them into a single score.",
    },
]

national = {
    "kpis": kpis,
    "rbiLatest": NATIONAL_RBI_LATEST,
    "nhbLatest": NHB_NATIONAL_LATEST,
    "longTrend": bis_trend,
    "regional": regional,
}

data = {
    "meta": {
        "name": "BHUVAN",
        "title": "India's Residential Property Intelligence Platform",
        "builtAt": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
        "asOf": "17 December 2026",
        "dataMode": "hybrid",
        "demo": True,
        "demoNotice": "BHUVAN combines official RBI and NHB series with a clearly labelled demonstration sample for locality prices, rents, guidance values, market activity and household income. Look for the DEMO badge before using any number.",
        "periods": PERIODS,
        "defaultPeriod": DEFAULT_PERIOD,
        "latest": {
            "national": "2026-09-30", "rbiCitySeries": DEFAULT_PERIOD, "nhbCitySeries": DEFAULT_PERIOD,
            "nhbPrices": "2025-10-01", "rental": RENTAL_PERIOD, "bis": "2026-01-01",
        },
        "stats": {
            "states": len(states), "districts": len(district_features), "cities": len(cities),
            "rbiCities": len(all_rbi_cities), "nhbCities": len(all_nhb_cities), "rentalCities": len(RENTAL_ROWS),
            "localities": len(localities), "officialObservations": rbi_rows + nhb_rows + price_rows,
            "focusLocalities": len(LOCALITY_ROWS),
        },
        "regions": REGIONS,
        "sources": SOURCES,
        "monitoredSources": MONITORED_SOURCES,
        "ingestLog": INGEST_LOG,
        "glossary": [
            {"term": "House Price Index (HPI)", "definition": "An index that tracks the change in residential prices over time relative to a base period. It is not a rupee price and an index cannot be used to say one city is costlier than another.", "sourceId": "rbi-hpi"},
            {"term": "Registered transaction price", "definition": "The price recorded in a property sale deed at the sub-registrar. It can differ from the market price and may be affected by stamp-duty valuation rules.", "sourceId": "rbi-hpi"},
            {"term": "Assessment price", "definition": "The value a bank or housing finance company places on a home when lending against it. NHB RESIDEX uses these valuations.", "sourceId": "nhb-residex"},
            {"term": "Guidance value / circle rate", "definition": "An official minimum valuation published by a state government for stamp duty. It is a benchmark, not necessarily the price at which a home was sold. The guidance values shown on BHUVAN are DEMO sample values unless stated otherwise.", "sourceId": "demo-market"},
            {"term": "Asking price / asking rent", "definition": "The price or rent advertised by owners, brokers or platforms. It is not a completed transaction. Magicbricks rental data and BHUVAN's demonstration localities fall in this family.", "sourceId": "mb-rental"},
            {"term": "Gross rental yield", "definition": "Annual rent divided by property value, before maintenance, taxes, vacancy and other costs. BHUVAN reports yields only as published by Magicbricks; it does not compute them from mismatched periods.", "sourceId": "mb-rental"},
            {"term": "Price-to-income ratio", "definition": "The value of a representative home divided by annual household income. On BHUVAN this uses an official NHB price benchmark and a DEMO income assumption, so it is an illustration only.", "sourceId": "demo-affordability"},
            {"term": "Demonstration sample", "definition": "A fixed synthetic dataset used to show how a feature works before a traceable dataset is ingested. Every demonstration value carries a DEMO badge and is excluded from official rankings and national statements.", "sourceId": "demo-market"},
        ],
        "boundaryNote": "Maps use open boundary files derived from Census 2011/2016 district data and a 2019 state outline. They are simplified for web display, are not a legal survey, and do not settle any boundary question.",
    },
    "national": national,
    "states": states,
    "cities": cities,
    "localities": localities,
    "rental": {
        "period": RENTAL_PERIOD, "periodLabel": RENTAL_LABEL, "sourceId": "mb-rental", "tag": "supplementary",
        "india": RENTAL_INDIA, "cities": [c for c in cities if c["rental"]],
        "officialStatus": {
            "available": False, "sourceId": "nhb-hri",
            "note": "No official city-level rental index series is ingested yet. The NHB Housing Rental Index is part of the wider RESIDEX programme; BHUVAN monitors it but does not substitute another series for it.",
        },
        "measureNote": "Magicbricks rents are advertised asking rents from its listing platform. They are not registered lease rents and not an official index. Gross yields are as published by Magicbricks for Jan–Mar 2026. BHUVAN does not compute yields from mismatched periods.",
    },
}

with OUT.open("w", encoding="utf-8") as fh:
    json.dump(data, fh, ensure_ascii=False, separators=(",", ":"))

print("Wrote", OUT, f"{OUT.stat().st_size / 1024:.0f} KB")
print("Summary:", json.dumps(data["meta"]["stats"], indent=2))
print("States with RBI coverage:", sum(1 for s in states if s["rbiCityIds"]))
print("States with NHB coverage:", sum(1 for s in states if s["nhbCityIds"]))
print("Rental cities:", len(RENTAL_ROWS), "| localities:", len(localities))
