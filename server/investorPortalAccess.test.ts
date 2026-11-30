import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const read = (relativePath: string) => fs.readFileSync(path.resolve(process.cwd(), relativePath), "utf8");

describe("investor portal access boundaries", () => {
  it("requires the investor role and leaves payments outside the portal", () => {
    const router = read("server/routers.ts");
    const page = read("client/src/pages/InvestorPortal.tsx");
    const accessPage = read("client/src/pages/InvestorAccess.tsx");
    const marketMap = read("client/src/components/HoustonInvestorMap.tsx");
    expect(router).toContain("requireInvestorWorkspaceAccess");
    expect(router).toContain('eq(userRoleAssignments.role, "investor")');
    expect(router).toContain("savePlanningAmount");
    expect(page).toContain("No card, bank, wire, wallet, or payment information");
    expect(page).toContain("not an investment, payment, reservation, or ownership allocation");
    expect(accessPage).toContain("HoustonInvestorMap");
    expect(marketMap).toContain("Houston, Texas");
  });
  it("opens the fleet pilot through investor access with planning controls only", () => {
    const app = read("client/src/App.tsx");
    const page = read("client/src/pages/InvestorPortal.tsx");
    expect(app).toContain('<Route path="/investor/fleet-pilot" component={InvestorPortal} />');
    expect(page).toContain('if (!isAuthenticated || !overview.isSuccess) return null;');
    expect(page.indexOf('if (!isAuthenticated || !overview.isSuccess)')).toBeLessThan(
      page.indexOf('if (isFleetPilot) return <InvestorFleetPilot />'),
    );
    expect(page).toContain('<FundingPlanner key={selected.id} investorPlanning vehiclePrice={');
    expect(page).not.toContain('trpc.fleetPilot.record');
  });
});
