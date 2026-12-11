/**
 * Frontend mocks for the public catalog. Generated from the local demo seed
 * (supabase/seed.sql) via the real API routines, so shapes match production.
 * Fictional data only. Regenerate after seed or contract changes.
 */
import type { Availability, ReviewsPage, ServicesResponse, WorkerPublic, WorkersPage } from "@/lib/types/catalog";

export const mockServices: ServicesResponse = {
  "cities": [
    {
      "id": "c5e6a333-6995-4632-8ba1-c94da2455dff",
      "name": "Chattogram",
      "slug": "chattogram"
    },
    {
      "id": "d117586d-a261-4e52-8cca-4f6a0f3b6765",
      "name": "Dhaka",
      "slug": "dhaka"
    },
    {
      "id": "3f67b7f9-5fb4-4b5d-87db-214c28f7fe58",
      "name": "Rajshahi",
      "slug": "rajshahi"
    },
    {
      "id": "de2d2b25-5cfd-4554-8e5b-c0ade91131cc",
      "name": "Sylhet",
      "slug": "sylhet"
    }
  ],
  "categories": [
    {
      "id": "9617ca2f-df42-4691-8284-66beaeeb1bad",
      "name": "Bridal makeup",
      "slug": "makeup"
    },
    {
      "id": "e1e53237-ac6c-46c5-8e9d-4e1fc45cfb1c",
      "name": "Catering",
      "slug": "catering"
    },
    {
      "id": "b8039588-acfb-4354-879f-fc34359c9bce",
      "name": "Decoration",
      "slug": "decoration"
    },
    {
      "id": "3698d188-b50b-4638-8142-18779842d6f8",
      "name": "Mehendi",
      "slug": "mehendi"
    },
    {
      "id": "450db35c-ba95-4f72-8c71-5fcdc719502a",
      "name": "Photography",
      "slug": "photography"
    },
    {
      "id": "1c5f1c41-5ed7-4587-8d86-d5574d1caeb6",
      "name": "Videography",
      "slug": "videography"
    }
  ]
};

export const mockWorkersPage: WorkersPage = {
  "items": [
    {
      "id": "fdf350b5-d3ca-4131-80b2-0a6a5037934a",
      "city": {
        "id": "d117586d-a261-4e52-8cca-4f6a0f3b6765",
        "name": "Dhaka",
        "slug": "dhaka"
      },
      "slug": "ayaan-photography-1",
      "image": null,
      "isDemo": true,
      "offers": [
        {
          "id": "bd58b09d-fddf-4614-8d5d-8a246011dc3d",
          "title": "Basic package",
          "active": true,
          "version": 1,
          "capacity": null,
          "currency": "BDT",
          "workerId": "fdf350b5-d3ca-4131-80b2-0a6a5037934a",
          "categoryId": "450db35c-ba95-4f72-8c71-5fcdc719502a",
          "exclusions": [
            "Travel outside the city"
          ],
          "inclusions": [
            "Single session"
          ],
          "priceMinor": "850000",
          "description": "Demo basic service for a single event session.",
          "durationText": "4 hours",
          "estimatedAdvanceMinor": "255000"
        },
        {
          "id": "2a46c9ac-f6c4-448b-808c-10b25ff83c69",
          "title": "Full day package",
          "active": true,
          "version": 1,
          "capacity": null,
          "currency": "BDT",
          "workerId": "fdf350b5-d3ca-4131-80b2-0a6a5037934a",
          "categoryId": "450db35c-ba95-4f72-8c71-5fcdc719502a",
          "exclusions": [
            "Travel outside the city"
          ],
          "inclusions": [
            "Full day",
            "Second event session"
          ],
          "priceMinor": "1700000",
          "description": "Demo full-day service covering the main ceremony and reception.",
          "durationText": "10 hours",
          "estimatedAdvanceMinor": "510000"
        }
      ],
      "rating": null,
      "skills": [
        {
          "id": "450db35c-ba95-4f72-8c71-5fcdc719502a",
          "name": "Photography",
          "slug": "photography"
        }
      ],
      "displayName": "Ayaan Demo",
      "reviewCount": 0
    },
    {
      "id": "46d644ef-b5f1-414a-8980-d9dee712c67d",
      "city": {
        "id": "c5e6a333-6995-4632-8ba1-c94da2455dff",
        "name": "Chattogram",
        "slug": "chattogram"
      },
      "slug": "nusrat-videography-2",
      "image": null,
      "isDemo": true,
      "offers": [
        {
          "id": "510a4b65-7adb-43d0-88c6-744cbfcdc5ab",
          "title": "Basic package",
          "active": true,
          "version": 1,
          "capacity": null,
          "currency": "BDT",
          "workerId": "46d644ef-b5f1-414a-8980-d9dee712c67d",
          "categoryId": "1c5f1c41-5ed7-4587-8d86-d5574d1caeb6",
          "exclusions": [
            "Travel outside the city"
          ],
          "inclusions": [
            "Single session"
          ],
          "priceMinor": "900000",
          "description": "Demo basic service for a single event session.",
          "durationText": "4 hours",
          "estimatedAdvanceMinor": "270000"
        },
        {
          "id": "72e74e97-ae5e-4e4e-82cb-4c5304b186a1",
          "title": "Full day package",
          "active": true,
          "version": 1,
          "capacity": null,
          "currency": "BDT",
          "workerId": "46d644ef-b5f1-414a-8980-d9dee712c67d",
          "categoryId": "1c5f1c41-5ed7-4587-8d86-d5574d1caeb6",
          "exclusions": [
            "Travel outside the city"
          ],
          "inclusions": [
            "Full day",
            "Second event session"
          ],
          "priceMinor": "1800000",
          "description": "Demo full-day service covering the main ceremony and reception.",
          "durationText": "10 hours",
          "estimatedAdvanceMinor": "540000"
        }
      ],
      "rating": null,
      "skills": [
        {
          "id": "1c5f1c41-5ed7-4587-8d86-d5574d1caeb6",
          "name": "Videography",
          "slug": "videography"
        }
      ],
      "displayName": "Nusrat Sample",
      "reviewCount": 0
    },
    {
      "id": "ccf36cd9-9e16-4abe-8f65-5fb80826359e",
      "city": {
        "id": "de2d2b25-5cfd-4554-8e5b-c0ade91131cc",
        "name": "Sylhet",
        "slug": "sylhet"
      },
      "slug": "rafiq-makeup-3",
      "image": null,
      "isDemo": true,
      "offers": [
        {
          "id": "c89dfac7-32ef-49f0-8991-933084c48c91",
          "title": "Basic package",
          "active": true,
          "version": 1,
          "capacity": null,
          "currency": "BDT",
          "workerId": "ccf36cd9-9e16-4abe-8f65-5fb80826359e",
          "categoryId": "9617ca2f-df42-4691-8284-66beaeeb1bad",
          "exclusions": [
            "Travel outside the city"
          ],
          "inclusions": [
            "Single session"
          ],
          "priceMinor": "950000",
          "description": "Demo basic service for a single event session.",
          "durationText": "4 hours",
          "estimatedAdvanceMinor": "285000"
        },
        {
          "id": "3c1a4dbd-5ff0-42f7-86cb-f7ca39f2735e",
          "title": "Full day package",
          "active": true,
          "version": 1,
          "capacity": null,
          "currency": "BDT",
          "workerId": "ccf36cd9-9e16-4abe-8f65-5fb80826359e",
          "categoryId": "9617ca2f-df42-4691-8284-66beaeeb1bad",
          "exclusions": [
            "Travel outside the city"
          ],
          "inclusions": [
            "Full day",
            "Second event session"
          ],
          "priceMinor": "1900000",
          "description": "Demo full-day service covering the main ceremony and reception.",
          "durationText": "10 hours",
          "estimatedAdvanceMinor": "570000"
        }
      ],
      "rating": null,
      "skills": [
        {
          "id": "9617ca2f-df42-4691-8284-66beaeeb1bad",
          "name": "Bridal makeup",
          "slug": "makeup"
        }
      ],
      "displayName": "Rafiq Example",
      "reviewCount": 0
    }
  ],
  "nextCursor": null
};

export const mockWorkerDetail: WorkerPublic = {
  "id": "fdf350b5-d3ca-4131-80b2-0a6a5037934a",
  "bio": "Fictional demo photographer for WeddingBook BD. Not a real person; profile exists only to test the catalog.",
  "city": {
    "id": "d117586d-a261-4e52-8cca-4f6a0f3b6765",
    "name": "Dhaka",
    "slug": "dhaka"
  },
  "slug": "ayaan-photography-1",
  "image": null,
  "media": [],
  "isDemo": true,
  "offers": [
    {
      "id": "bd58b09d-fddf-4614-8d5d-8a246011dc3d",
      "title": "Basic package",
      "active": true,
      "version": 1,
      "capacity": null,
      "currency": "BDT",
      "workerId": "fdf350b5-d3ca-4131-80b2-0a6a5037934a",
      "categoryId": "450db35c-ba95-4f72-8c71-5fcdc719502a",
      "exclusions": [
        "Travel outside the city"
      ],
      "inclusions": [
        "Single session"
      ],
      "priceMinor": "850000",
      "description": "Demo basic service for a single event session.",
      "durationText": "4 hours",
      "estimatedAdvanceMinor": "255000"
    },
    {
      "id": "2a46c9ac-f6c4-448b-808c-10b25ff83c69",
      "title": "Full day package",
      "active": true,
      "version": 1,
      "capacity": null,
      "currency": "BDT",
      "workerId": "fdf350b5-d3ca-4131-80b2-0a6a5037934a",
      "categoryId": "450db35c-ba95-4f72-8c71-5fcdc719502a",
      "exclusions": [
        "Travel outside the city"
      ],
      "inclusions": [
        "Full day",
        "Second event session"
      ],
      "priceMinor": "1700000",
      "description": "Demo full-day service covering the main ceremony and reception.",
      "durationText": "10 hours",
      "estimatedAdvanceMinor": "510000"
    }
  ],
  "rating": null,
  "skills": [
    {
      "id": "450db35c-ba95-4f72-8c71-5fcdc719502a",
      "name": "Photography",
      "slug": "photography"
    }
  ],
  "displayName": "Ayaan Demo",
  "reviewCount": 0
};

export const mockAvailability: Availability = {
  "dates": [
    {
      "date": "2027-01-15",
      "available": true
    },
    {
      "date": "2027-01-16",
      "available": false
    },
    {
      "date": "2027-01-17",
      "available": true
    },
    {
      "date": "2027-01-18",
      "available": true
    }
  ]
};

export const mockReviewsPage: ReviewsPage = {
  "items": [],
  "nextCursor": null
};
