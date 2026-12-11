export type LocalizedWorkerText = Readonly<{ en: string; bn: string }>;

/** Frontend presentation projection; not a database model or API replacement. */
export type WorkerTileData = Readonly<{
  id: string;
  slug: string;
  name: LocalizedWorkerText;
  city: LocalizedWorkerText;
  service: LocalizedWorkerText;
  priceMinor: string;
  rating: number | null;
  reviewCount: number;
  isDemo: boolean;
}>;
