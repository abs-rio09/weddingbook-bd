import { z } from "zod";

/**
 * Public catalog contracts (docs/data/openapi.v1.json: PublicLabel, PublicOffer,
 * PublicMedia, WorkerCard, WorkerPublic, PublicReview; API-01..04, API-63).
 * Shared by the server data layer and the frontend. Strict: unknown fields fail.
 */
const moneyMinor = z.string().regex(/^(0|[1-9][0-9]{0,18})$/);
const uuid = z.uuid();

export const publicLabelSchema = z.strictObject({
  id: uuid,
  slug: z.string().min(1).max(100),
  name: z.string().min(1).max(150),
});

export const publicMediaSchema = z.strictObject({
  id: uuid,
  url: z.url().max(2048),
  altText: z.string().min(1).max(300),
  sortOrder: z.int().min(0),
});

export const publicOfferSchema = z.strictObject({
  id: uuid,
  workerId: uuid,
  categoryId: uuid,
  title: z.string().min(1).max(150),
  description: z.string().min(1).max(3000),
  inclusions: z.array(z.string().min(1).max(500)).max(30),
  exclusions: z.array(z.string().min(1).max(500)).max(30),
  priceMinor: moneyMinor,
  currency: z.literal("BDT"),
  version: z.int().min(1),
  capacity: z.int().min(1).max(100000).nullable(),
  durationText: z.string().min(1).max(200).nullable(),
  active: z.boolean(),
  estimatedAdvanceMinor: moneyMinor,
});

export const workerCardSchema = z.strictObject({
  id: uuid,
  slug: z.string().min(1).max(120),
  displayName: z.string().min(1).max(150),
  city: publicLabelSchema,
  skills: z.array(publicLabelSchema).max(50),
  image: publicMediaSchema.nullable(),
  offers: z.array(publicOfferSchema).max(50),
  rating: z.number().min(1).max(5).nullable(),
  reviewCount: z.int().min(0),
  isDemo: z.boolean(),
});

export const workerPublicSchema = workerCardSchema.extend({
  bio: z.string().min(1).max(3000),
  media: z.array(publicMediaSchema).max(30),
});

export const publicReviewSchema = z.strictObject({
  id: uuid,
  rating: z.int().min(1).max(5),
  comment: z.string().min(1).max(2000).nullable(),
  createdAt: z.iso.datetime({ offset: true }),
});

export const servicesResponseSchema = z.strictObject({
  categories: z.array(publicLabelSchema).max(50),
  cities: z.array(publicLabelSchema).max(50),
});

const nextCursor = z.string().min(1).max(2048).nullable();

export const workersPageSchema = z.strictObject({
  items: z.array(workerCardSchema).max(50),
  nextCursor,
});

export const availabilitySchema = z.strictObject({
  dates: z.array(z.strictObject({ date: z.iso.date(), available: z.boolean() })).max(90),
});

export const reviewsPageSchema = z.strictObject({
  items: z.array(publicReviewSchema).max(50),
  nextCursor,
});

export const workerSortSchema = z.enum(["recommended", "price_asc", "price_desc", "rating_desc"]);

export type PublicLabel = z.infer<typeof publicLabelSchema>;
export type PublicMedia = z.infer<typeof publicMediaSchema>;
export type PublicOffer = z.infer<typeof publicOfferSchema>;
export type WorkerCard = z.infer<typeof workerCardSchema>;
export type WorkerPublic = z.infer<typeof workerPublicSchema>;
export type PublicReview = z.infer<typeof publicReviewSchema>;
export type ServicesResponse = z.infer<typeof servicesResponseSchema>;
export type WorkersPage = z.infer<typeof workersPageSchema>;
export type Availability = z.infer<typeof availabilitySchema>;
export type ReviewsPage = z.infer<typeof reviewsPageSchema>;
export type WorkerSort = z.infer<typeof workerSortSchema>;
