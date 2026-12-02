export const COMING_SOON_VEHICLE_CATEGORIES = [
  "Sedan",
  "SUV",
  "EV",
  "Truck",
  "Luxury",
  "Performance",
  "Family",
  "Utility",
] as const;

export type ComingSoonVehicleCategory = (typeof COMING_SOON_VEHICLE_CATEGORIES)[number];
export type ComingSoonAccess = "entry" | "mid-range" | "elite";

export type ComingSoonVehicle = {
  id: string;
  year: number;
  make: string;
  model: string;
  color: string;
  type: ComingSoonVehicleCategory;
  access: ComingSoonAccess;
  availability: "coming-soon";
  image: string;
};

export const COMING_SOON_CATEGORY_VISUALS: Record<ComingSoonVehicleCategory, string> = {
  Sedan: "/manus-storage/car-card-1_8dfc0a4a.png",
  SUV: "/manus-storage/car-card-2_d8411d99.png",
  EV: "/manus-storage/car-card-3_23f3c0ab.png",
  Truck: "/manus-storage/car-card-4_6af95632.png",
  Luxury: "/manus-storage/car-card-5_bd8a563d.png",
  Performance: "/manus-storage/car-card-6_4972fbf1.png",
  Family: "/manus-storage/car-budget-7_1b4d2b9c.png",
  Utility: "/manus-storage/car-budget-8_9abf3a26.png",
};

const eliteVehicleVisuals: Record<string, string> = {
  "coming-soon-2024-tesla-model-3": "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/oRmuWEECYLJaltsi.jpg",
  "coming-soon-2023-mercedes-benz-e-class": "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/itvFPMbAHuRyEAGH.jpg",
  "coming-soon-2025-bmw-3-series": "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/HFFczqgaGtqayGyG.jpg",
  "coming-soon-2025-lexus-es": "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/tbEteLzzkWzcmygt.jpg",
  "coming-soon-2025-chevrolet-tahoe": "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/MsCLfKRrEMOWLgZt.jpg",
  "coming-soon-2025-ford-expedition": "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/AEZXcXPzqVpjEDBI.jpg",
  "coming-soon-2025-bmw-x5": "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/lYJKqWyTYmvCofYp.jpg",
  "coming-soon-2025-mercedes-benz-gle": "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/EkOoyquynZCYngWv.jpg",
  "coming-soon-2025-cadillac-escalade": "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/eHgvyIrCjoSGjELl.jpg",
  "coming-soon-2025-volvo-ex30": "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/BOgVcZsqYxyuiclu.jpg",
  "coming-soon-2025-rivian-r1s": "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/dyldHEpeRlWjsJmO.jpg",
  "coming-soon-2025-gmc-sierra-1500": "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/HnuGtDmtwdYpqyJF.jpg",
  "coming-soon-2025-rivian-r1t": "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/xTGGyKOFuWDWelfR.jpg",
  "coming-soon-2025-mercedes-benz-s-class": "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/mGyEqHWvbXkGUcya.jpg",
  "coming-soon-2025-bmw-7-series": "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/RZZSrnkgRLcSwEpx.jpg",
  "coming-soon-2025-audi-a8": "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/UceuRchitHfPoJrP.jpg",
  "coming-soon-2025-lexus-ls": "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/xWlXCHvMPxZoCnfG.jpg",
  "coming-soon-2025-genesis-g90": "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/GnamDGwmewdYcpuR.jpg",
  "coming-soon-2025-cadillac-ct5": "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/HSihTrJIuzyQNZLV.jpg",
  "coming-soon-2025-chevrolet-corvette": "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/faKDxkiMisdITZZK.jpg",
  "coming-soon-2025-bmw-m4": "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/pfOUEbweQSeNSqOq.jpg",
  "coming-soon-2025-mercedes-benz-amg-gt": "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/ipZJeCzyOwtyhKfX.jpg",
  "coming-soon-2025-porsche-911": "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/JhTqjeQjzUiSqYma.jpg",
  "coming-soon-2025-mercedes-benz-sprinter": "https://files.manuscdn.com/user_upload_by_module/session_file/310419663031545745/sJlJvrmTEnSZZVDN.jpg",
};

const modelIllustrations: Record<string, string> = {
  "coming-soon-2021-nissan-altima": "/coming-soon/2021-nissan-altima.webp",
  "coming-soon-2022-toyota-camry-xse": "/coming-soon/2022-toyota-camry-xse.webp",
  "coming-soon-2025-honda-accord": "/coming-soon/2025-honda-accord.webp",
  "coming-soon-2025-hyundai-sonata": "/coming-soon/2025-hyundai-sonata.webp",
  "coming-soon-2025-kia-k5": "/coming-soon/2025-kia-k5.webp",
  "coming-soon-2025-acura-integra": "/coming-soon/2025-acura-integra.webp",
  "coming-soon-2025-toyota-rav4": "/coming-soon/2025-toyota-rav4.webp",
  "coming-soon-2025-honda-cr-v": "/coming-soon/2025-honda-cr-v.webp",
  "coming-soon-2025-hyundai-tucson": "/coming-soon/2025-hyundai-tucson.webp",
  "coming-soon-2025-kia-sportage": "/coming-soon/2025-kia-sportage.webp",
  "coming-soon-2025-mazda-cx-5": "/coming-soon/2025-mazda-cx-5.webp",
  "coming-soon-2025-ford-explorer": "/coming-soon/2025-ford-explorer.webp",
  "coming-soon-2025-jeep-grand-cherokee": "/coming-soon/2025-jeep-grand-cherokee.webp",
  "coming-soon-2025-toyota-highlander": "/coming-soon/2025-toyota-highlander.webp",
  "coming-soon-2025-honda-pilot": "/coming-soon/2025-honda-pilot.webp",
  "coming-soon-2025-tesla-model-y": "/coming-soon/2025-tesla-model-y.webp",
  "coming-soon-2025-ford-mustang-mach-e": "/coming-soon/2025-ford-mustang-mach-e.webp",
  "coming-soon-2025-hyundai-ioniq-5": "/coming-soon/2025-hyundai-ioniq-5.webp",
  "coming-soon-2025-kia-ev6": "/coming-soon/2025-kia-ev6.webp",
  "coming-soon-2025-chevrolet-blazer-ev": "/coming-soon/2025-chevrolet-blazer-ev.webp",
  "coming-soon-2025-nissan-ariya": "/coming-soon/2025-nissan-ariya.webp",
  "coming-soon-2025-ford-f-150": "/coming-soon/2025-ford-f-150.webp",
  "coming-soon-2025-chevrolet-silverado-1500": "/coming-soon/2025-chevrolet-silverado-1500.webp",
  "coming-soon-2025-ram-1500": "/coming-soon/2025-ram-1500.webp",
  "coming-soon-2025-toyota-tacoma": "/coming-soon/2025-toyota-tacoma.webp",
  "coming-soon-2025-ford-maverick": "/coming-soon/2025-ford-maverick.webp",
  "coming-soon-2025-ford-mustang": "/coming-soon/2025-ford-mustang.webp",
  "coming-soon-2025-toyota-sienna": "/coming-soon/2025-toyota-sienna.webp",
  "coming-soon-2025-honda-odyssey": "/coming-soon/2025-honda-odyssey.webp",
  "coming-soon-2025-kia-carnival": "/coming-soon/2025-kia-carnival.webp",
  "coming-soon-2025-chrysler-pacifica": "/coming-soon/2025-chrysler-pacifica.webp",
  "coming-soon-2025-ford-transit": "/coming-soon/2025-ford-transit.webp",
  "coming-soon-2025-ram-promaster": "/coming-soon/2025-ram-promaster.webp",
  "coming-soon-2025-chevrolet-express": "/coming-soon/2025-chevrolet-express.webp",
};

function plannedVehicle(
  year: number,
  make: string,
  model: string,
  type: ComingSoonVehicleCategory,
  access: ComingSoonAccess,
): ComingSoonVehicle {
  const id = `coming-soon-${year}-${make}-${model}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  return {
    id,
    year,
    make,
    model,
    color: "To be confirmed",
    type,
    access,
    availability: "coming-soon",
    image: eliteVehicleVisuals[id] ?? modelIllustrations[id] ?? COMING_SOON_CATEGORY_VISUALS[type],
  };
}

/**
 * Planned-interest catalog only. These vehicles are not confirmed DreamCarz
 * inventory, do not carry a quoted rate, and must always enter the waitlist flow.
 */
export const comingSoonVehicleCatalog: readonly ComingSoonVehicle[] = [
  // Sedan — 10 options (including the existing Tesla Model 3 request path)
  plannedVehicle(2021, "Nissan", "Altima", "Sedan", "entry"),
  plannedVehicle(2022, "Toyota", "Camry XSE", "Sedan", "mid-range"),
  plannedVehicle(2024, "Tesla", "Model 3", "Sedan", "elite"),
  plannedVehicle(2023, "Mercedes-Benz", "E-Class", "Sedan", "elite"),
  plannedVehicle(2025, "Honda", "Accord", "Sedan", "entry"),
  plannedVehicle(2025, "Hyundai", "Sonata", "Sedan", "entry"),
  plannedVehicle(2025, "Kia", "K5", "Sedan", "mid-range"),
  plannedVehicle(2025, "Acura", "Integra", "Sedan", "mid-range"),
  plannedVehicle(2025, "BMW", "3 Series", "Sedan", "elite"),
  plannedVehicle(2025, "Lexus", "ES", "Sedan", "elite"),

  // SUV — 14 options
  plannedVehicle(2025, "Toyota", "RAV4", "SUV", "entry"),
  plannedVehicle(2025, "Honda", "CR-V", "SUV", "entry"),
  plannedVehicle(2025, "Hyundai", "Tucson", "SUV", "entry"),
  plannedVehicle(2025, "Kia", "Sportage", "SUV", "entry"),
  plannedVehicle(2025, "Mazda", "CX-5", "SUV", "mid-range"),
  plannedVehicle(2025, "Ford", "Explorer", "SUV", "mid-range"),
  plannedVehicle(2025, "Jeep", "Grand Cherokee", "SUV", "mid-range"),
  plannedVehicle(2025, "Toyota", "Highlander", "SUV", "mid-range"),
  plannedVehicle(2025, "Honda", "Pilot", "SUV", "mid-range"),
  plannedVehicle(2025, "Chevrolet", "Tahoe", "SUV", "elite"),
  plannedVehicle(2025, "Ford", "Expedition", "SUV", "elite"),
  plannedVehicle(2025, "BMW", "X5", "SUV", "elite"),
  plannedVehicle(2025, "Mercedes-Benz", "GLE", "SUV", "elite"),
  plannedVehicle(2025, "Cadillac", "Escalade", "SUV", "elite"),

  // Electric vehicles — 8 options
  plannedVehicle(2025, "Tesla", "Model Y", "EV", "mid-range"),
  plannedVehicle(2025, "Ford", "Mustang Mach-E", "EV", "mid-range"),
  plannedVehicle(2025, "Hyundai", "IONIQ 5", "EV", "mid-range"),
  plannedVehicle(2025, "Kia", "EV6", "EV", "mid-range"),
  plannedVehicle(2025, "Chevrolet", "Blazer EV", "EV", "mid-range"),
  plannedVehicle(2025, "Nissan", "Ariya", "EV", "mid-range"),
  plannedVehicle(2025, "Volvo", "EX30", "EV", "elite"),
  plannedVehicle(2025, "Rivian", "R1S", "EV", "elite"),

  // Trucks — 7 options
  plannedVehicle(2025, "Ford", "F-150", "Truck", "mid-range"),
  plannedVehicle(2025, "Chevrolet", "Silverado 1500", "Truck", "mid-range"),
  plannedVehicle(2025, "Ram", "1500", "Truck", "mid-range"),
  plannedVehicle(2025, "Toyota", "Tacoma", "Truck", "mid-range"),
  plannedVehicle(2025, "GMC", "Sierra 1500", "Truck", "elite"),
  plannedVehicle(2025, "Ford", "Maverick", "Truck", "entry"),
  plannedVehicle(2025, "Rivian", "R1T", "Truck", "elite"),

  // Luxury — 6 options
  plannedVehicle(2025, "Mercedes-Benz", "S-Class", "Luxury", "elite"),
  plannedVehicle(2025, "BMW", "7 Series", "Luxury", "elite"),
  plannedVehicle(2025, "Audi", "A8", "Luxury", "elite"),
  plannedVehicle(2025, "Lexus", "LS", "Luxury", "elite"),
  plannedVehicle(2025, "Genesis", "G90", "Luxury", "elite"),
  plannedVehicle(2025, "Cadillac", "CT5", "Luxury", "elite"),

  // Performance — 5 options
  plannedVehicle(2025, "Ford", "Mustang", "Performance", "mid-range"),
  plannedVehicle(2025, "Chevrolet", "Corvette", "Performance", "elite"),
  plannedVehicle(2025, "BMW", "M4", "Performance", "elite"),
  plannedVehicle(2025, "Mercedes-Benz", "AMG GT", "Performance", "elite"),
  plannedVehicle(2025, "Porsche", "911", "Performance", "elite"),

  // Family — 4 options
  plannedVehicle(2025, "Toyota", "Sienna", "Family", "mid-range"),
  plannedVehicle(2025, "Honda", "Odyssey", "Family", "mid-range"),
  plannedVehicle(2025, "Kia", "Carnival", "Family", "mid-range"),
  plannedVehicle(2025, "Chrysler", "Pacifica", "Family", "mid-range"),

  // Utility — 4 options
  plannedVehicle(2025, "Ford", "Transit", "Utility", "mid-range"),
  plannedVehicle(2025, "Mercedes-Benz", "Sprinter", "Utility", "elite"),
  plannedVehicle(2025, "Ram", "ProMaster", "Utility", "mid-range"),
  plannedVehicle(2025, "Chevrolet", "Express", "Utility", "mid-range"),
];

export function getComingSoonVehicle(vehicleId: string | null | undefined) {
  return comingSoonVehicleCatalog.find((vehicle) => vehicle.id === vehicleId) ?? null;
}

export function findComingSoonVehicle(question: string) {
  const normalizedQuestion = question.toLowerCase();
  return comingSoonVehicleCatalog.find((vehicle) => {
    const makeAndModel = `${vehicle.make} ${vehicle.model}`.toLowerCase();
    const model = vehicle.model.toLowerCase();
    return normalizedQuestion.includes(makeAndModel) || (model.length >= 4 && normalizedQuestion.includes(model));
  }) ?? null;
}
