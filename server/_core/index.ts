import { installDreamCarzAgreement } from "../dreamCarzAgreement";
import { checkGoogleAdminInvites } from "../googleAdminInvites";
import { startRentToOwnInsuranceWorker } from "../rentToOwnInsuranceBilling";
import { startFleetTicketWorker } from "../fleetTickets";
import "dotenv/config";
import crypto from "node:crypto";
import express from "express";
import { registerDealerMarketing } from "../dealerMarketing";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { registerStorageProxy } from "./storageProxy";
import { appRouter, getDreamcarzSmsCampaignRecipients } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { registerStripeWebhook } from "../stripeWebhook";
import { registerCoCardWebhook } from "../cocardWebhook";
import { registerGoogleOAuthRoutes } from "../googleOAuth";
import { registerDreamCarzZoomRoute } from "../zoomOpportunity";
import { registerMetaLeadAdsWebhook } from "../metaLeadAdsWebhook";
import { registerMetaLeadAdsRetryRoute } from "../metaLeadAdsRetry";
import { registerZapierMetaLeadWebhook } from "../zapierMetaLeadWebhook";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
    startFleetTicketWorker();
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  registerDealerMarketing(app);
  registerStripeWebhook(app);
  registerCoCardWebhook(app);
  registerMetaLeadAdsWebhook(app);
  registerZapierMetaLeadWebhook(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  registerOAuthRoutes(app);
  registerGoogleOAuthRoutes(app);
  registerDreamCarzZoomRoute(app);
  registerMetaLeadAdsRetryRoute(app);

  app.get("/api/integrations/dreamcarz-sms/recipients", async (req, res) => {
    const expected = process.env.DREAMCARZ_SMS_RELAY_SECRET?.trim() ?? "";
    const received = /^Bearer\s+(.+)$/i.exec(req.header("authorization") ?? "")?.[1] ?? "";
    const expectedBytes = Buffer.from(expected);
    const receivedBytes = Buffer.from(received);
    const authorized = expectedBytes.length > 0
      && expectedBytes.length === receivedBytes.length
      && crypto.timingSafeEqual(expectedBytes, receivedBytes);
    if (!authorized) return res.status(401).json({ ok: false });
    try {
      const recipients = await getDreamcarzSmsCampaignRecipients();
      return res.json({ ok: true, count: recipients.length, recipients });
    } catch {
      console.error("[DreamCarz SMS Relay] Unable to load recipients");
      return res.status(503).json({ ok: false });
    }
  });

  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    // During local development, Vite does not serve the production asset bundle.
    // Keep the Manus proxy available for any legacy managed-storage references.
    registerStorageProxy(app);
    await setupVite(app, server);
  } else {
    // Production serves the versioned images checked into client/public/manus-storage.
    // Registering the proxy here would intercept those files before express.static
    // and fail in external hosts such as Railway where Forge credentials are absent.
    serveStatic(app);
  }

  if (process.env.NODE_ENV === "production") {
    await installDreamCarzAgreement().catch(() => console.error("[Rental] Failed to initialize the agreement template"));
  }
  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    if (process.env.NODE_ENV === "production") void checkGoogleAdminInvites();
    startFleetTicketWorker();
    startRentToOwnInsuranceWorker();
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
