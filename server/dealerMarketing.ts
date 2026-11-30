import express, { type Express } from "express";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { marketingLeadActivities, marketingLeads } from "../drizzle/schema";
import { getDb } from "./db";

const inquiry = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(100),
  dealership: z.string().trim().min(1).max(150),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().max(40),
  market: z.string().trim().min(1).max(120),
  ad_budget: z.enum(["Under $1,000", "$1,000–$2,499", "$2,500–$4,999", "$5,000+", "Still deciding"]),
  website: z.literal(""),
  source: z.string().trim().max(120),
  campaign: z.string().trim().max(120),
});

export function registerDealerMarketing(app: Express) {
  app.get("/dealer-marketing", (_request, response) => response.redirect(302, "/dealer-marketing.html"));
  app.post("/api/dealer-marketing", express.json({ limit: "8kb" }), async (request, response) => {
    const origin = request.get("origin");
    if (origin && !["https://dreamcarz.io", "https://www.dreamcarz.io", `${request.protocol}://${request.get("host")}`].includes(origin)) {
      return response.sendStatus(403);
    }

    const result = inquiry.safeParse(request.body);
    if (!result.success) return response.sendStatus(400);
    const lead = result.data;

    try {
      const db = await getDb();
      if (!db) return response.sendStatus(503);
      await db.transaction(async (transaction) => {
        const [received] = await transaction.select({ id: marketingLeadActivities.id })
          .from(marketingLeadActivities)
          .where(and(eq(marketingLeadActivities.sourceRecordType, "dealer_marketing"), eq(marketingLeadActivities.sourceRecordId, lead.id)))
          .limit(1);
        if (received) return;

        const [saved] = await transaction.insert(marketingLeads).values({
          contactName: lead.name,
          contactEmail: lead.email,
          normalizedEmail: lead.email.toLowerCase(),
          contactPhone: lead.phone || null,
          contactConsentStatus: "website_granted",
          interest: `Dealer marketing | ${lead.dealership}`.slice(0, 160),
        }).$returningId();
        await transaction.insert(marketingLeadActivities).values({
          marketingLeadId: saved.id,
          eventType: "website_lead_received",
          sourceRecordType: "dealer_marketing",
          sourceRecordId: lead.id,
          summary: "Dealer marketing strategy call requested.",
          metadata: JSON.stringify({
            dealership: lead.dealership, market: lead.market, adBudget: lead.ad_budget,
            utmSource: lead.source, utmCampaign: lead.campaign,
          }),
        });
      });
      return response.sendStatus(204);
    } catch {
      console.error("Dealer marketing inquiry could not be saved");
      return response.sendStatus(503);
    }
  });
}
