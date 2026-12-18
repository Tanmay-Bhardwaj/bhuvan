export type Tag = "official" | "supplementary" | "demo" | "derived" | "unavailable";

export interface PeriodInfo {
  value: string;
  label: string;
  short: string;
  latest?: boolean;
}

export interface SourceInfo {
  id: string;
  name: string;
  shortName: string;
  organisation: string;
  tier: number;
  tag: Tag;
  dataset: string;
  url: string;
  landingUrl?: string;
  methodology: string;
  coverage: string;
  reliability: string;
}

export interface MonitoredSource {
  name: string;
  url: string;
  use: string;
  status: string;
}

export interface IngestRow {
  sourceId: string;
  source: string;
  lastSuccess: string | null;
  records: number | null;
  coverage: string;
  status: "success" | "partial" | "not_ingested" | "demo" | "error" | string;
  errors: number;
  notes: string;
}

export interface SeriesPoint {
  date: string;
  value: number;
}

export interface PriceSeriesPoint {
  date: string;
  value: number;
}

export interface MetricSet {
  value: number | null;
  yoy: number | null;
  qoq: number | null;
  prevQuarter: number | null;
  prevYear: number | null;
}

export interface DemoSnapshot {
  tag: "demo";
  sourceId: string;
  registrations: number;
  registrationYoy: number;
  newLaunches: number;
  newLaunchYoy: number;
  constructionYoy: number;
  supplyMonths: number;
  householdIncome: number;
  incomeBasis: string;
  pricePsfUsed: number | null;
  priceToIncome: number | null;
  guidancePsf: number | null;
  guidanceDate: string;
  guidanceNote: string;
  ptiNote: string;
}

export interface RentalCity {
  period: string;
  label: string;
  sourceId: string;
  tag: "supplementary";
  rentQoQ: number;
  rentYoy: number;
  demandQoQ: number;
  supplyQoQ: number;
  demandYoy: number;
  supplyYoy: number;
  grossYield: number;
  indiaYield: number;
  yieldYear: number;
  measure: string;
}

export interface CitySnapshot {
  period: string;
  periodLabel: string;
  rbi: MetricSet | null;
  nhb: MetricSet | null;
  pricePsf: { value: number | null; date: string | null; tag: Tag; sourceId: string };
  demo: DemoSnapshot | null;
}

export interface City {
  id: string;
  slug: string;
  name: string;
  stateId: string;
  stateName: string;
  stateSlug: string;
  region: string;
  lat: number;
  lon: number;
  nhbName: string;
  rbiName: string | null;
  rentalName: string | null;
  aliases: string[];
  isFocus: boolean;
  hasLocalities: boolean;
  coverage: {
    rbi: boolean;
    nhb: boolean;
    prices: boolean;
    rental: boolean;
    demo: boolean;
    localities: boolean;
  };
  rbiSeries: SeriesPoint[];
  rbi2010Series: SeriesPoint[];
  nhb2025Series: SeriesPoint[];
  nhb2018Series: SeriesPoint[];
  priceSeries: PriceSeriesPoint[];
  rental: RentalCity | null;
  snapshots: Record<string, CitySnapshot>;
  localities: string[];
  sourceNotes: Record<string, string>;
  state: { id: string; name: string; slug: string };
}

export interface StateAggregate<T> {
  index?: number | null;
  yoy?: number | null;
  qoq?: number | null;
  value?: number | null;
  cityCount: number;
  cities?: string[];
  tag: Tag;
  sourceId: string;
  label?: string;
}

export interface StateDemoAggregate {
  priceToIncome: number | null;
  registrations: number | null;
  registrationYoy: number | null;
  newLaunches: number | null;
  newLaunchYoy: number | null;
  constructionYoy: number | null;
  supplyMonths: number | null;
  guidancePsf: number | null;
  cityCount: number;
  tag: "demo";
  sourceId: string;
  label: string;
}

export interface StateRentalAggregate {
  rentYoy: number | null;
  rentQoQ: number | null;
  grossYield: number | null;
  cityCount: number;
  period: string;
  periodLabel: string;
  tag: Tag;
  sourceId: string;
  label: string;
}

export interface StateSnapshot {
  rbi: StateAggregate<number>;
  nhb: StateAggregate<number>;
  pricePsf: StateAggregate<number>;
  demo: StateDemoAggregate;
  rental: StateRentalAggregate | null;
}

export interface State {
  id: string;
  slug: string;
  name: string;
  type: "State" | "Union Territory";
  region: string;
  capital: string;
  cities: string[];
  rbiCityIds: string[];
  nhbCityIds: string[];
  rentalCityIds: string[];
  cityCount: number;
  officialPriceCityCount: number;
  snapshots: Record<string, StateSnapshot>;
  latest: StateSnapshot;
}

export interface LocalityPoint {
  date: string;
  pricePsf: number;
  rentPsfMonth: number;
}

export interface Locality {
  id: string;
  slug: string;
  name: string;
  cityId: string;
  citySlug: string;
  cityName: string;
  stateName: string;
  lat: number;
  lon: number;
  tag: "demo";
  sourceId: string;
  updated: string;
  period: string;
  periodLabel: string;
  dataType: string;
  areaBasis: string;
  pricePsf: number;
  guidancePsf: number;
  rentPsfMonth: number;
  grossYield: number;
  priceYoy: number;
  rentYoy: number;
  series: LocalityPoint[];
  nearby: string[];
  coverage: string;
}

export interface Kpi {
  id: string;
  label: string;
  value: number | string;
  display: string;
  unit: string;
  baseYear?: string;
  change: number | null;
  changeLabel: string;
  changeUnit: string;
  secondary: string;
  secondaryValue?: number;
  period: string;
  periodShort: string;
  previous: { label: string; value: string; note: string };
  sourceId: string;
  prevSourceId?: string;
  tag: Tag;
  coverage: string;
  meaning: string;
  tooltip: string;
}

export interface BisPoint {
  date: string;
  value: number | null;
  real: number | null;
  yoy: number | null;
  realYoy: number | null;
}

export interface RegionalSummary {
  region: string;
  stateCount: number;
  rbiCityCount: number;
  statesWithRbi: number;
  medianYoy: number | null;
  stateSlugs: string[];
}

export interface NationalRbiLatest {
  index: number;
  qoq: number;
  yoy: number;
  period: string;
  periodShort: string;
  prevQuarter: string;
  prevYoy: number;
  prevQoQ: number;
  sourceId: string;
  prevSourceId: string;
  baseYear: string;
  coverage: string;
}

export interface NationalNhbLatest {
  index: number;
  yoy: number;
  qoq: number;
  period: string;
  periodShort: string;
  sourceId: string;
  baseYear: string;
  coverage: string;
  note: string;
}

export interface RentalOverview {
  period: string;
  periodLabel: string;
  sourceId: string;
  tag: "supplementary";
  india: {
    rentQoQ: number;
    rentYoy: number;
    demandQoQ: number;
    demandYoy: number;
    supplyQoQ: number;
    supplyYoy: number;
    yield: number;
  };
  cities: City[];
  officialStatus: { available: boolean; sourceId: string; note: string };
  measureNote: string;
}

export interface GlossaryTerm {
  term: string;
  definition: string;
  sourceId: string;
}

export interface BhuvanData {
  meta: {
    name: string;
    title: string;
    builtAt: string;
    asOf: string;
    dataMode: string;
    demo: boolean;
    demoNotice: string;
    periods: PeriodInfo[];
    defaultPeriod: string;
    latest: {
      national: string;
      rbiCitySeries: string;
      nhbCitySeries: string;
      nhbPrices: string;
      rental: string;
      bis: string;
    };
    stats: {
      states: number;
      districts: number;
      cities: number;
      rbiCities: number;
      nhbCities: number;
      rentalCities: number;
      localities: number;
      officialObservations: number;
      focusLocalities: number;
    };
    regions: string[];
    sources: SourceInfo[];
    monitoredSources: MonitoredSource[];
    ingestLog: IngestRow[];
    glossary: GlossaryTerm[];
    boundaryNote: string;
  };
  national: {
    kpis: Kpi[];
    rbiLatest: NationalRbiLatest;
    nhbLatest: NationalNhbLatest;
    longTrend: BisPoint[];
    regional: RegionalSummary[];
  };
  states: State[];
  cities: City[];
  localities: Locality[];
  rental: RentalOverview;
}

export interface InsightEvidence {
  label: string;
  value: string;
}

export interface Insight {
  id: string;
  observation: string;
  detail: string;
  period: string;
  comparison: string;
  sourceIds: string[];
  tag: Tag;
  evidence: InsightEvidence[];
  scope: "national" | "state" | "city";
}
