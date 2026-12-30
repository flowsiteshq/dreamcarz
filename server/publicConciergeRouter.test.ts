import { beforeEach, describe, expect, it, vi } from "vitest";

// This suite exercises guidance after intake. Do not create real lead records.
vi.mock("./intake", async importOriginal => ({
  ...await importOriginal<typeof import("./intake")>(),
  gatedGuide: (await import("./_core/trpc")).publicProcedure,
}));
vi.mock("./db", () => ({ getDb: vi.fn() }));
vi.mock("./storage", () => ({ storageGetSignedUrl: vi.fn(), storagePut: vi.fn() }));
vi.mock("./paymentProvider", () => ({ cocardPaymentSetupBlocker: vi.fn(), getPaymentProviderStatus: vi.fn(), verifyCoCardCheckoutReturn: vi.fn() }));
vi.mock("./rateLimit", () => ({ consumeRateLimit: vi.fn(() => ({ allowed: true })), rateLimitKey: vi.fn((_: unknown, scope: string, subject: string) => `${scope}:${subject}`) }));
vi.mock("./_core/llm", () => ({ listLLMModels: vi.fn(), invokeLLM: vi.fn() }));
vi.mock("./elevenLabsTranscription", () => ({ transcribeConciergeVoice: vi.fn() }));
vi.mock("./elevenLabsVoiceAgent", () => ({ createDreamCarzVoiceSession: vi.fn() }));
vi.mock("./masterProgramConfig", () => ({ getActiveMasterProgramConfiguration: vi.fn() }));
vi.mock("./subscriptionRateCards", () => ({ getActiveSubscriptionRateCard: vi.fn(), RATE_NOT_CONFIGURED: "RATE_NOT_CONFIGURED" }));

import { invokeLLM, listLLMModels } from "./_core/llm";
import { transcribeConciergeVoice } from "./elevenLabsTranscription";
import { createDreamCarzVoiceSession } from "./elevenLabsVoiceAgent";
import { getActiveMasterProgramConfiguration } from "./masterProgramConfig";
import { getActiveSubscriptionRateCard } from "./subscriptionRateCards";
import { consumeRateLimit } from "./rateLimit";
import { appRouter } from "./routers";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const guestContext = { req: { headers: {}, ip: "203.0.113.30" }, res: {} };
const conciergePageSource = readFileSync(resolve(process.cwd(), "client/src/pages/Concierge.tsx"), "utf8");
const fleetPageSource = readFileSync(resolve(process.cwd(), "client/src/pages/Fleet.tsx"), "utf8");
const vehicleDialogSource = readFileSync(resolve(process.cwd(), "client/src/components/VehicleExperienceDialog.tsx"), "utf8");

describe("public DreamCarz concierge", () => {
  beforeEach(() => {
    vi.mocked(invokeLLM).mockReset();
    vi.mocked(listLLMModels).mockReset();
    vi.mocked(transcribeConciergeVoice).mockReset();
    vi.mocked(createDreamCarzVoiceSession).mockReset();
    vi.mocked(getActiveMasterProgramConfiguration).mockReset();
    vi.mocked(getActiveSubscriptionRateCard).mockReset();
    vi.mocked(consumeRateLimit).mockReset();
    vi.mocked(consumeRateLimit).mockReturnValue({ allowed: true, remaining: 11, retryAfterMs: 0 });
  });

  it("returns only server-approved vehicle recommendations from a structured guidance response", async () => {
    vi.mocked(listLLMModels).mockResolvedValue({ data: [{ id: "gpt-5-mini" }] } as never);
    vi.mocked(invokeLLM).mockResolvedValue({ choices: [{ message: { content: JSON.stringify({ answer: "A sedan can be a good starting point.", intent: "rental", vehicleClass: "sedan", nextPrompt: "Which Malibu or Fusion would you like to explore?", recommendedVehicleIds: ["2024-chevrolet-malibu-gray", "2024-ford-fusion-gray"] }) } }] } as never);

    await expect(appRouter.createCaller(guestContext as never).concierge.publicGuide({ question: "I need a sedan this week" })).resolves.toMatchObject({ intent: "rental", vehicleClass: "sedan", recommendedVehicleIds: ["2024-chevrolet-malibu-gray", "2024-ford-fusion-gray"], source: "live_guidance" });
    expect(invokeLLM).toHaveBeenCalledWith(expect.objectContaining({ model: "gpt-5-mini" }));
    expect(invokeLLM).toHaveBeenCalledWith(expect.objectContaining({ messages: expect.arrayContaining([
      expect.objectContaining({ role: "system", content: expect.stringContaining("Never publish, infer, repeat, or calculate a deposit or down-payment amount or percentage") }),
    ]) }));
  });

  it.each(["How much down?", "What is the deposit?", "Is the down payment 25% for rent-to-own?", "Is there a 50% deposit for a rental?"])("answers deposit questions with the requirement and no advertised amount: %s", async question => {
    const result = await appRouter.createCaller(guestContext as never).concierge.publicGuide({ question });
    expect(result.source).toBe("deposit_policy_referral");
    expect(result.answer).toContain("Deposit required");
    expect(result.answer).toContain("confirm the final terms");
    expect(result.answer).not.toMatch(/\d|\$|%/);
    expect(invokeLLM).not.toHaveBeenCalled();
  });

  it.each([
    "How does rent-to-own program credit work?",
    "Does the 50% credit go toward a down payment?",
    "Can eligible rental payments earn credit?",
  ])("answers rental-credit questions before generic financing or rental routing: %s", async question => {
    const result = await appRouter.createCaller(guestContext as never).concierge.publicGuide({ question });
    expect(result).toMatchObject({ source: "rental_credit_program", intent: "rental", recommendedVehicleIds: [] });
    expect(result.answer).toContain("Eligible rental payments may earn up to 50%");
    expect(result.answer).toContain("when ready to lease");
    expect(result.answer).toContain("written agreement");
    expect(result.answer).toContain("not a promise to improve your personal credit score");
    expect(result.answer.length).toBeLessThanOrEqual(420);
    expect(result.answer).not.toContain("25%");
    expect(invokeLLM).not.toHaveBeenCalled();
  });

  it.each(["Do you run a credit check for a rental?", "Do you check my credit for a rental?", "Is there a rental credit check?", "Do I need good credit to rent?", "Is there a soft pull?", "Do you run my personal credit?"])("distinguishes a rental credit-check question from program credit: %s", async question => {
    const result = await appRouter.createCaller(guestContext as never).concierge.publicGuide({ question });
    expect(result.source).toBe("credit_policy_referral");
    expect(result.answer).toContain("No credit check is required to apply for rent-to-own.");
    expect(result.answer).not.toContain("50%");
    expect(invokeLLM).not.toHaveBeenCalled();
  });

  it("preserves the public payment-information guard before rental-credit routing", async () => {
    await expect(appRouter.createCaller(guestContext as never).concierge.publicGuide({ question: "Can I use a credit card?" })).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: expect.stringContaining("protected onboarding steps"),
    });
    expect(invokeLLM).not.toHaveBeenCalled();
  });

  it("answers direct inventory questions without falling back to a generic prompt or requiring the model", async () => {
    const result = await appRouter.createCaller(guestContext as never).concierge.publicGuide({ question: "What do you have in your inventory?" });

    expect(result.source).toBe("confirmed_inventory");
    expect(result.answer).toContain("We have sedans and SUVs");
    expect(result.answer).toContain("Rogue");
    expect(result.answer).toContain("Jetta");
    expect(result.recommendedVehicleIds).toHaveLength(18);
    expect(result.recommendedVehicleIds).toContain("2018-volkswagen-jetta-gray");
    expect(invokeLLM).not.toHaveBeenCalled();
  });

  it.each(["VW Jetta", "Jetta", "How much to rent the 2018 Volkswagen Jetta?"])("finds the Maryland rental for %s", async question => {
    const result = await appRouter.createCaller(guestContext as never).concierge.publicGuide({ question });
    expect(result).toMatchObject({ intent: "rental", vehicleClass: "sedan", recommendedVehicleIds: ["2018-volkswagen-jetta-gray"], marketEstimate: null });
    expect(result.answer).toContain("gray 2018 Volkswagen Jetta");
    expect(result.answer).toContain("Lanham, Maryland");
    expect(result.answer).toContain("$49.00 per day plus $0.49 per mile");
    expect(invokeLLM).not.toHaveBeenCalled();
  });

  it.each([
    ["What is the weekly rate?", "$49.00", "$343.00"],
    ["How much for 7 days with 100 miles a day?", "$59.00", "$413.00"],
    ["How much for 3 days with unlimited mileage?", "$69.00", "$297.00"],
    ["What would 4 days cost?", "$49.00", "4-day quote"],
  ])("uses the Jetta rental plan for a selected vehicle query, %s", async (question, daily, subtotal) => {
    const result = await appRouter.createCaller(guestContext as never).concierge.publicGuide({
      question,
      context: { customerIntent: "rental", selectedVehicleId: "2018-volkswagen-jetta-gray", vehicleType: "sedan", customerStatus: "guest", authenticationStatus: "guest", onboardingStage: "dates", reservationStatus: "in_progress" },
    });
    expect(result.marketEstimate).toBeNull();
    expect(result.answer).toContain(daily + " per day");
    expect(result.answer).toContain(subtotal);
    expect(result.answer).toContain("confirm availability");
    expect(invokeLLM).not.toHaveBeenCalled();
  });

  it("understands natural vehicle-type inventory questions", async () => {
    const result = await appRouter.createCaller(guestContext as never).concierge.publicGuide({ question: "What type of vehicles do you have?" });

    expect(result.source).toBe("confirmed_inventory");
    expect(result.answer).not.toContain("confirmed vehicle");
    expect(result.answer).not.toContain("What are you looking for?");
  });

  it("returns SUV-only options when a visitor types SUV as a follow-up", async () => {
    const result = await appRouter.createCaller(guestContext as never).concierge.publicGuide({ question: "SUV" });

    expect(result).toMatchObject({ source: "confirmed_inventory", vehicleClass: "suv" });
    expect(result.recommendedVehicleIds).toEqual(expect.arrayContaining(["2022-chevrolet-traverse-white", "2021-nissan-rogue-white", "2017-chevrolet-tahoe-gray"]));
    expect(result.recommendedVehicleIds).not.toContain("2024-chevrolet-malibu-gray");
  });

  it("passes a bounded temporary conversation context to continue guidance without storing it", async () => {
    vi.mocked(listLLMModels).mockResolvedValue({ data: [{ id: "claude-haiku-4-5" }] } as never);
    vi.mocked(invokeLLM).mockResolvedValue({ choices: [{ message: { content: JSON.stringify({ answer: "For a family trip, should I focus on space or a sedan?", intent: "rental", vehicleClass: "all", nextPrompt: "Tell me what matters most for the drive.", recommendedVehicleIds: ["2022-chevrolet-traverse-white"] }) } }] } as never);

    await expect(appRouter.createCaller(guestContext as never).concierge.publicGuide({
      question: "I need something for my family",
      conversation: [
        { role: "concierge", text: "Hi. I’m your DreamCarz concierge. What can I help you with today?" },
        { role: "member", text: "I want to rent a vehicle." },
      ],
      context: { customerIntent: "rental", selectedVehicleId: "2022-chevrolet-traverse-white", vehicleType: "suv", customerStatus: "guest", authenticationStatus: "guest", onboardingStage: null, reservationStatus: "none" },
    })).resolves.toMatchObject({ intent: "rental", source: "live_guidance" });

    expect(invokeLLM).toHaveBeenCalledWith(expect.objectContaining({
      model: "claude-haiku-4-5",
      messages: expect.arrayContaining([expect.objectContaining({ content: expect.stringContaining("JOURNEY_CONTEXT") })]),
    }));
  });

  it("calculates a selected vehicle’s documented seven-day BWI market estimate without invoking the model", async () => {
    const result = await appRouter.createCaller(guestContext as never).concierge.publicGuide({
      question: "How much will it cost total for 7 days?",
      context: { customerIntent: "rental", selectedVehicleId: "2024-ford-fusion-gray", vehicleType: "sedan", customerStatus: "guest", authenticationStatus: "guest", onboardingStage: "dates", reservationStatus: "in_progress" },
    });

    expect(result).toMatchObject({
      source: "bwi_market_estimate",
      intent: "rental",
      vehicleClass: "sedan",
      recommendedVehicleIds: ["2024-ford-fusion-gray"],
    });
    expect(result.answer).toContain("$62.33 per day");
    expect(result.answer).toContain("$436.31");
    expect(result.answer).toContain("before DreamCarz-specific charges or final availability");
    expect(result.marketEstimate).toMatchObject({
      days: 7,
      dailyLowCents: 6233,
      totalLowCents: 43631,
      isRange: false,
      pickupMarket: "BWI",
    });
    expect(invokeLLM).not.toHaveBeenCalled();
  });

  it("routes Tesla requests to the Tesla Model 3 coming-soon waiting list without presenting it as confirmed inventory", async () => {
    const result = await appRouter.createCaller(guestContext as never).concierge.publicGuide({ question: "Do you have a Tesla I can rent?" });

    expect(result).toMatchObject({
      source: "tesla_model_3_waitlist",
      intent: "rental",
      vehicleClass: "sedan",
      waitlistVehicleId: "coming-soon-2024-tesla-model-3",
      recommendedVehicleIds: [],
    });
    expect(result.answer).toContain("Tesla Model 3s are coming soon");
    expect(result.answer).toContain("not part of current confirmed DreamCarz inventory");
    expect(invokeLLM).not.toHaveBeenCalled();
    expect(conciergePageSource).toContain("getComingSoonVehicle(entry.waitlistVehicleId)");
    expect(conciergePageSource).toContain("Join waiting list");
    expect(fleetPageSource).toContain("requestedReserveVehicleId");
    expect(vehicleDialogSource).toContain("Join ${fullName} waiting list");
  });

  it("routes a non-Tesla planned vehicle to the catalog-backed waiting list without a current-inventory or pricing claim", async () => {
    const result = await appRouter.createCaller(guestContext as never).concierge.publicGuide({ question: "Can I get on the waitlist for a Cadillac Escalade?" });

    expect(result).toMatchObject({
      source: "coming_soon_waitlist",
      intent: "rental",
      vehicleClass: null,
      waitlistVehicleId: "coming-soon-2025-cadillac-escalade",
      recommendedVehicleIds: [],
      marketEstimate: null,
    });
    expect(result.answer).toContain("Coming Soon");
    expect(result.answer).toContain("not current DreamCarz inventory");
    expect(result.answer).not.toMatch(/\$|available now|confirmed inventory/i);
    expect(invokeLLM).not.toHaveBeenCalled();
  });

  it("starts an honest guided purchase discovery without inventing price, payment, mileage, or availability", async () => {
    const result = await appRouter.createCaller(guestContext as never).concierge.publicGuide({ question: "I want to buy a car" });

    expect(result).toMatchObject({
      intent: "purchase",
      source: "purchase_discovery",
      recommendedVehicleIds: [],
      marketEstimate: null,
    });
    expect(result.answer).toContain("Tell me what you need most");
    expect(result.answer).not.toMatch(/\$|monthly payment|available now/i);
    expect(invokeLLM).not.toHaveBeenCalled();
  });

  it("keeps a rental conversation on the rental path when the visitor chooses an SUV", async () => {
    const rentalStart = await appRouter.createCaller(guestContext as never).concierge.publicGuide({ question: "I would like to rent a vehicle" });
    const result = await appRouter.createCaller(guestContext as never).concierge.publicGuide({
      question: "I’m looking for a SUV",
      conversation: [
        { role: "member", text: "I would like to rent a vehicle" },
        { role: "concierge", text: rentalStart.answer },
      ],
      context: { customerIntent: "rental", selectedVehicleId: null, vehicleType: null, customerStatus: "guest", authenticationStatus: "guest", onboardingStage: null, reservationStatus: "none" },
    });

    expect(rentalStart).toMatchObject({ intent: "rental", source: "rental_discovery" });
    expect(result).toMatchObject({ intent: "rental", vehicleClass: "suv", source: "confirmed_inventory" });
    expect(result.recommendedVehicleIds).not.toContain("2024-chevrolet-malibu-gray");
    expect(result.answer).toContain("Here are a few to start with");
  });

  it("shows the full SUV list instead of repeating a previously selected vehicle", async () => {
    const result = await appRouter.createCaller(guestContext as never).concierge.publicGuide({
      question: "I would like to see all SUV vehicles",
      conversation: [{ role: "member", text: "I would like to rent a vehicle" }],
      context: { customerIntent: "rental", selectedVehicleId: "2020-chevrolet-traverse-gray", vehicleType: "suv", customerStatus: "guest", authenticationStatus: "guest", onboardingStage: null, reservationStatus: "none" },
    });

    expect(result).toMatchObject({ intent: "rental", vehicleClass: "suv", source: "confirmed_inventory" });
    expect(result.recommendedVehicleIds.length).toBeGreaterThan(2);
    expect(result.answer).toContain("all of our SUV rental options");
  });

  it.each(["Do you hav anymore?", "Do you have any more?", "More", "Show me more", "Anything else?", "What else do you have?", "Show me all"]) ("remembers SUV rental intent and lists all SUVs for: %s", async question => {
    const result = await appRouter.createCaller(guestContext as never).concierge.publicGuide({
      question,
      conversation: [
        { role: "member", text: "I need to rent a suv" },
        { role: "concierge", text: "Here are a few to start with." },
      ],
      context: { customerIntent: "rental", selectedVehicleId: null, vehicleType: "suv", customerStatus: "member", authenticationStatus: "authenticated", onboardingStage: "dates", reservationStatus: "in_progress" },
    });
    expect(result).toMatchObject({ intent: "rental", vehicleClass: "suv", source: "confirmed_inventory" });
    expect(result.answer).toContain("all of our SUV rental options");
    expect(result.recommendedVehicleIds).toHaveLength(10);
    expect(result.recommendedVehicleIds).not.toContain("2024-chevrolet-malibu-gray");
    expect(invokeLLM).not.toHaveBeenCalled();
  });

  it("recovers the class from previous customer messages, not a stale sedan-or-SUV assistant prompt", async () => {
    const result = await appRouter.createCaller(guestContext as never).concierge.publicGuide({
      question: "Do you hav anymore?",
      conversation: [
        { role: "member", text: "I need to rent a suv" },
        { role: "concierge", text: "Would you like a sedan or SUV?" },
      ],
      context: { customerIntent: "rental", selectedVehicleId: null, vehicleType: null, customerStatus: "guest", authenticationStatus: "guest", onboardingStage: null, reservationStatus: "none" },
    });
    expect(result.vehicleClass).toBe("suv");
    expect(result.recommendedVehicleIds).toHaveLength(10);
  });

  it("keeps the known SUV choice after okay instead of restarting rental intake", async () => {
    const result = await appRouter.createCaller(guestContext as never).concierge.publicGuide({
      question: "Okay",
      context: { customerIntent: "rental", selectedVehicleId: null, vehicleType: "suv", customerStatus: "guest", authenticationStatus: "guest", onboardingStage: null, reservationStatus: "none" },
    });
    expect(result).toMatchObject({ intent: "rental", vehicleClass: "suv", source: "confirmed_inventory" });
    expect(result.answer).not.toContain("SUV or a sedan");
  });

  it("does not swallow membership questions merely because the previous intent was rental", async () => {
    vi.mocked(getActiveMasterProgramConfiguration).mockResolvedValue(null);
    const result = await appRouter.createCaller(guestContext as never).concierge.publicGuide({
      question: "How does membership work?",
      context: { customerIntent: "rental", selectedVehicleId: null, vehicleType: "suv", customerStatus: "guest", authenticationStatus: "guest", onboardingStage: null, reservationStatus: "none" },
    });
    expect(result.source).toBe("membership_configuration_unavailable");
  });

  it("keeps rental and SUV preferences when the model is unavailable rather than restarting", async () => {
    vi.mocked(listLLMModels).mockRejectedValue(new Error("Provider unavailable"));
    const result = await appRouter.createCaller(guestContext as never).concierge.publicGuide({
      question: "Can you help with my trip?",
      context: { customerIntent: "rental", selectedVehicleId: null, vehicleType: "suv", customerStatus: "guest", authenticationStatus: "guest", onboardingStage: null, reservationStatus: "none" },
    });
    expect(result).toMatchObject({ intent: "rental", vehicleClass: "suv", source: "fallback" });
    expect(result.answer).toContain("keeping your SUV rental preference");
    expect(result.recommendedVehicleIds).toHaveLength(10);
  });

  it.each(["I need a vehicle", "I’m looking for an SUV", "Help me find a car"])("starts guided purchase discovery for a conversational request: %s", async question => {
    const result = await appRouter.createCaller(guestContext as never).concierge.publicGuide({ question });

    expect(result).toMatchObject({
      intent: "purchase",
      source: "purchase_discovery",
      recommendedVehicleIds: [],
      marketEstimate: null,
    });
    expect(result.answer).toContain("Tell me what you need most");
    expect(invokeLLM).not.toHaveBeenCalled();
  });

  it("keeps the active guided question in the chat instead of re-rendering a stale duplicate prompt", () => {
    expect(conciergePageSource).toContain("{history.map(entry => {");
    expect(conciergePageSource).not.toContain('aria-label="Current Concierge question"');
    expect(conciergePageSource).toContain("advancePurchaseConversation(value, currentProfile)");
    expect(conciergePageSource).toContain("nextBestPurchaseQuestion(shopperProfile)");
    expect(conciergePageSource).toContain("setPurchaseJourneyState(transition.journeyState)");
  });

  it("routes membership questions to existing account support without promoting plans", async () => {
    vi.mocked(getActiveMasterProgramConfiguration).mockResolvedValue({
      code: "DREAMCARZ_MASTER_2026_09_11",
      version: "1.3",
      effectiveStart: new Date("2026-09-11T00:00:00.000Z"),
      effectiveEnd: null,
      faceValueDcpPerDollar: 100,
      standardWalletEarnRatePerEligibleDollar: 10,
      membershipPlans: [{ code: "FREEDOM", name: "Freedom", enrollmentFeeCents: 24_900, monthlyFeeCents: 4_900, startingDcpr: 15_000, multiplier: 1, vehicleAccess: "$10K–$15K", asLowDailyRateCents: 4495, dcpPerDay: 500, walletCodes: ["DCPR"] }],
      walletDefinitions: [],
    });

    const result = await appRouter.createCaller(guestContext as never).concierge.publicGuide({ question: "What does Freedom membership cost?" });

    expect(result).toMatchObject({ source: "membership_configuration_unavailable", intent: "membership", recommendedVehicleIds: [] });
    expect(result.answer).toContain("Existing members");
    expect(result.answer).not.toContain("$49.00");
    expect(result.answer).toContain("rideshare, commuting, and everyday driving");
    expect(invokeLLM).not.toHaveBeenCalled();
  });

  it("returns RATE_NOT_CONFIGURED and manual review when selected vehicle subscription economics are not approved", async () => {
    vi.mocked(getActiveSubscriptionRateCard).mockResolvedValue(null);

    const result = await appRouter.createCaller(guestContext as never).concierge.publicGuide({
      question: "Can I subscribe to this vehicle monthly?",
      context: { customerIntent: "rental", selectedVehicleId: "2024-ford-fusion-gray", vehicleType: "sedan", customerStatus: "guest", authenticationStatus: "guest", onboardingStage: "dates", reservationStatus: "in_progress" },
    });

    expect(result).toMatchObject({ source: "RATE_NOT_CONFIGURED", intent: "rental", recommendedVehicleIds: ["2024-ford-fusion-gray"] });
    expect(result.answer).toContain("subscription rate is not configured");
    expect(result.answer).toContain("before issuing a quote");
    expect(invokeLLM).not.toHaveBeenCalled();
  });

  it("uses an approved vehicle-specific subscription reference without presenting it as a final quote", async () => {
    vi.mocked(getActiveSubscriptionRateCard).mockResolvedValue({
      vehicleId: "2024-ford-fusion-gray",
      membershipPlanCode: "PLUS",
      termMonths: 12,
      monthlyBaseCents: 69900,
      includedMilesPerMonth: 1200,
      includedDaysPerMonth: 30,
      monthlyDcpCap: 25000,
      depositCents: null,
      coverageConfiguration: "Approved coverage configuration",
      effectiveStart: new Date("2026-09-14T00:00:00.000Z"),
      effectiveEnd: null,
    });

    const result = await appRouter.createCaller(guestContext as never).concierge.publicGuide({
      question: "Can I subscribe to this vehicle monthly?",
      context: { customerIntent: "rental", selectedVehicleId: "2024-ford-fusion-gray", vehicleType: "sedan", customerStatus: "guest", authenticationStatus: "guest", onboardingStage: "dates", reservationStatus: "in_progress" },
    });

    expect(result).toMatchObject({ source: "subscription_rate_reference", intent: "rental", recommendedVehicleIds: ["2024-ford-fusion-gray"] });
    expect(result.answer).toContain("$699.00 monthly");
    expect(result.answer).toContain("not a final quote");
    expect(result.answer).toContain("protected review");
    expect(invokeLLM).not.toHaveBeenCalled();
  });

  it("renders the market estimate card with transparent included and pending charge labels", () => {
    expect(conciergePageSource).toContain('aria-label="Market estimate breakdown"');
    expect(conciergePageSource).toContain("Comparable taxes &amp; fees");
    expect(conciergePageSource).toContain("DreamCarz fees &amp; deposit");
    expect(conciergePageSource).toContain("Pending final quote");
  });

  it("rejects sensitive input before model invocation", async () => {
    await expect(appRouter.createCaller(guestContext as never).concierge.publicGuide({ question: "My card number is 4111 1111 1111 1111" })).rejects.toThrow("For your privacy");
    expect(invokeLLM).not.toHaveBeenCalled();
  });

  it("rejects sensitive temporary conversation context before model invocation", async () => {
    await expect(appRouter.createCaller(guestContext as never).concierge.publicGuide({
      question: "Show me an SUV",
      conversation: [{ role: "member", text: "My email is example@dreamcarz.test" }],
    })).rejects.toThrow("For your privacy");
    expect(invokeLLM).not.toHaveBeenCalled();
  });

  it("caps a model response at the concise 220-character public limit", async () => {
    const longAnswer = "A".repeat(260);
    vi.mocked(listLLMModels).mockResolvedValue({ data: [{ id: "claude-haiku-4-5" }] } as never);
    vi.mocked(invokeLLM).mockResolvedValue({ choices: [{ message: { content: JSON.stringify({ answer: longAnswer, intent: "explore", vehicleClass: "all", nextPrompt: "What matters most?", recommendedVehicleIds: [] }) } }] } as never);

    const result = await appRouter.createCaller(guestContext as never).concierge.publicGuide({ question: "Can you recommend a vehicle that fits my needs?" });

    expect(result.answer).toHaveLength(220);
    expect(result.answer).toBe(longAnswer.slice(0, 220));
  });

  it("blocks public guidance before model invocation when the request rate limit is reached", async () => {
    vi.mocked(consumeRateLimit).mockReturnValue({ allowed: false, remaining: 0, retryAfterMs: 60_000 });
    await expect(appRouter.createCaller(guestContext as never).concierge.publicGuide({ question: "Show me an SUV" })).rejects.toThrow("Please wait before asking DreamCarz Concierge");
    expect(invokeLLM).not.toHaveBeenCalled();
  });

  it("transcribes a bounded voice clip without retaining audio and rejects sensitive spoken content", async () => {
    vi.mocked(transcribeConciergeVoice).mockResolvedValue({ text: "Please show an SUV" });
    await expect(appRouter.createCaller(guestContext as never).concierge.transcribeVoice({ audioData: "data:audio/webm;base64,dm9pY2UtbWVzc2FnZQ==" })).resolves.toEqual({ text: "Please show an SUV" });

    vi.mocked(transcribeConciergeVoice).mockResolvedValue({ text: "My card number is 4111 1111 1111 1111" });
    await expect(appRouter.createCaller(guestContext as never).concierge.transcribeVoice({ audioData: "data:audio/webm;base64,dm9pY2UtbWVzc2FnZQ==" })).rejects.toThrow("For your privacy");
  });

  it("returns only a short-lived signed voice-session URL for the configured DreamCarz agent", async () => {
    vi.mocked(createDreamCarzVoiceSession).mockResolvedValue({ signedUrl: "wss://api.elevenlabs.io/v1/convai/conversation?token=short-lived" });

    await expect(appRouter.createCaller(guestContext as never).concierge.startVoiceAgentSession()).resolves.toEqual({ signedUrl: "wss://api.elevenlabs.io/v1/convai/conversation?token=short-lived" });
  });
});
