// Rounded Kelley Blue Book private-party benchmarks by model year, reviewed Nov 30, 2026.
export const confirmedInventory = [
  { id: "2024-chevrolet-malibu-gray", estimatedCashValueCents: 1_600_000, year: 2024, make: "Chevrolet", model: "Malibu", color: "Gray", type: "Sedan", access: "mid-range", availability: "confirmed" as const, image: "/fleet/2024-chevrolet-malibu-gray.webp" },
  { id: "2022-chevrolet-traverse-white", estimatedCashValueCents: 1_760_000, year: 2022, make: "Chevrolet", model: "Traverse", color: "White", type: "SUV", access: "elite", availability: "confirmed" as const, image: "/fleet/2022-chevrolet-traverse-white.webp" },
  { id: "2024-ford-fusion-gray", estimatedCashValueCents: null, year: 2024, make: "Ford", model: "Fusion", color: "Gray", type: "Sedan", access: "mid-range", availability: "confirmed" as const, image: "/fleet/2024-ford-fusion-gray.webp" },
  { id: "2020-chevrolet-traverse-gray", estimatedCashValueCents: 1_590_000, year: 2020, make: "Chevrolet", model: "Traverse", color: "Gray", type: "SUV", access: "mid-range", availability: "confirmed" as const, image: "/fleet/2020-chevrolet-traverse-gray.webp" },
  { id: "2019-chevrolet-malibu-black", estimatedCashValueCents: 1_020_000, year: 2019, make: "Chevrolet", model: "Malibu", color: "Black", type: "Sedan", access: "entry", availability: "confirmed" as const, image: "/fleet/2019-chevrolet-malibu-black.webp" },
  { id: "2015-ford-taurus-gray", estimatedCashValueCents: 630_000, year: 2015, make: "Ford", model: "Taurus", color: "Gray", type: "Sedan", access: "entry", availability: "confirmed" as const, image: "/fleet/2015-ford-taurus-gray.webp" },
  { id: "2020-chevrolet-equinox-gray", estimatedCashValueCents: 1_110_000, year: 2020, make: "Chevrolet", model: "Equinox", color: "Gray", type: "SUV", access: "entry", availability: "confirmed" as const, image: "/fleet/2020-chevrolet-equinox-gray.webp" },
  { id: "2020-chevrolet-equinox-black", estimatedCashValueCents: 1_110_000, year: 2020, make: "Chevrolet", model: "Equinox", color: "Black", type: "SUV", access: "entry", availability: "confirmed" as const, image: "/fleet/2020-chevrolet-equinox-black.webp" },
  { id: "2022-chevrolet-traverse-white-unit-2", estimatedCashValueCents: 1_760_000, year: 2022, make: "Chevrolet", model: "Traverse", color: "White", type: "SUV", access: "elite", availability: "confirmed" as const, image: "/fleet/2022-chevrolet-traverse-white-unit-2.webp" },
  { id: "2017-ford-fusion-silver", estimatedCashValueCents: 760_000, year: 2017, make: "Ford", model: "Fusion", color: "Silver", type: "Sedan", access: "entry", availability: "confirmed" as const, image: "/fleet/2017-ford-fusion-silver.webp" },
  { id: "2020-chevrolet-traverse-silver-unit-2", estimatedCashValueCents: 1_590_000, year: 2020, make: "Chevrolet", model: "Traverse", color: "Silver", type: "SUV", access: "mid-range", availability: "confirmed" as const, image: "/fleet/2020-chevrolet-traverse-silver-unit-2.webp" },
  { id: "2017-buick-lacrosse-white", estimatedCashValueCents: 1_090_000, year: 2017, make: "Buick", model: "LaCrosse", color: "White", type: "Sedan", access: "entry", availability: "confirmed" as const, image: "/fleet/2017-buick-lacrosse-white.webp" },
  { id: "2021-nissan-rogue-white", estimatedCashValueCents: 1_590_000, year: 2021, make: "Nissan", model: "Rogue", color: "White", type: "SUV", access: "mid-range", availability: "confirmed" as const, image: "/fleet/2021-nissan-rogue-white.webp" },
  { id: "2017-gmc-acadia-silver", estimatedCashValueCents: 1_020_000, year: 2017, make: "GMC", model: "Acadia", color: "Silver", type: "SUV", access: "mid-range", availability: "confirmed" as const, image: "/fleet/2017-gmc-acadia-silver.webp" },
  { id: "2020-buick-enclave-black", estimatedCashValueCents: 1_390_000, year: 2020, make: "Buick", model: "Enclave", color: "Black", type: "SUV", access: "elite", availability: "confirmed" as const, image: "/fleet/2020-buick-enclave-black.webp" },
  { id: "2017-chevrolet-tahoe-gray", estimatedCashValueCents: 1_840_000, year: 2017, make: "Chevrolet", model: "Tahoe", color: "Gray", type: "SUV", access: "elite", availability: "confirmed" as const, image: "/fleet/2017-chevrolet-tahoe-gray.webp" },
  { id: "2019-chevrolet-impala-silver", estimatedCashValueCents: 1_130_000, year: 2019, make: "Chevrolet", model: "Impala", color: "Silver", type: "Sedan", access: "entry", availability: "confirmed" as const, image: "/fleet/2019-chevrolet-impala-silver.webp" },
  { id: "2018-volkswagen-jetta-gray", estimatedCashValueCents: null, year: 2018, make: "Volkswagen", model: "Jetta", color: "Gray", type: "Sedan", access: "entry", availability: "confirmed" as const, image: "/fleet/2018-volkswagen-jetta-gray.webp", representativeImage: true },
] as const;

// Confirmed pilot acquisition costs keyed by the exact catalog vehicle ID.
export const pilotAcquisitionCosts: Partial<Record<(typeof confirmedInventory)[number]["id"], number>> = {};

// Original manufacturer sticker prices in cents, verified for the specific vehicle and trim.
export const pilotVehicleMsrp: Partial<Record<(typeof confirmedInventory)[number]["id"], number>> = {};
