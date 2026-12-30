import { saveFireworksBeforeReload } from "@/lib/startFireworks";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Redirect, Route, Switch, useLocation } from "wouter";
import { lazy, Suspense, useEffect } from "react";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";

const NotFound = lazy(() => import("@/pages/NotFound"));
const Home = lazy(() => import("./pages/Home"));
const CreditBuilder = lazy(() => import("./pages/CreditBuilder"));
const Concierge = lazy(() => import("./pages/Concierge"));
const RentToOwn = lazy(() => import("./pages/RentToOwn"));
const Pricing = lazy(() => import("./pages/Pricing"));
const Fleet = lazy(() => import("./pages/Fleet"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const HostProgram = lazy(() => import("./pages/HostProgram"));
const Agent = lazy(() => import("./pages/Agent"));
const Login = lazy(() => import("./pages/Login"));
const Contact = lazy(() => import("./pages/Contact"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const TermsConditions = lazy(() => import("./pages/TermsConditions"));
const CookiePolicy = lazy(() => import("./pages/CookiePolicy"));
const MyVehicles = lazy(() => import("./pages/dashboard/MyVehicles"));
const Reservations = lazy(() => import("./pages/dashboard/Reservations"));
const Appointments = lazy(() => import("./pages/dashboard/Appointments"));
const MembershipPage = lazy(() => import("./pages/dashboard/MembershipPage"));
const Payments = lazy(() => import("./pages/dashboard/Payments"));
const Rewards = lazy(() => import("./pages/dashboard/Rewards"));
const LocationsPage = lazy(() => import("./pages/dashboard/LocationsPage"));
const Support = lazy(() => import("./pages/dashboard/Support"));
const SettingsPage = lazy(() => import("./pages/dashboard/SettingsPage"));
const ReportIssue = lazy(() => import("./pages/dashboard/ReportIssue"));
const VehicleDetail = lazy(() => import("./pages/VehicleDetail"));
const DreamJourney = lazy(() => import("./pages/dashboard/DreamJourney"));
const Opportunity = lazy(() => import("./pages/Opportunity"));
const DriveNetwork = lazy(() => import("./pages/dashboard/DriveNetwork"));
const RentalOnboarding = lazy(() => import("./pages/dashboard/RentalOnboarding"));
const AdminOperations = lazy(() => import("@/pages/dashboard/AdminOperations"));
const AdminPortal = lazy(() => import("@/pages/AdminPortal"));
const TransactionOnboarding = lazy(() => import("./pages/dashboard/TransactionOnboarding"));
const DreamCarzId = lazy(() => import("./pages/dashboard/DreamCarzId"));
const IncidentCenter = lazy(() => import("./pages/dashboard/IncidentCenter"));
const FleetPartnerPortal = lazy(() => import("./pages/dashboard/FleetPartnerPortal"));
const AssociatePortal = lazy(() => import("./pages/dashboard/AssociatePortal"));
const Associates = lazy(() => import("./pages/Associates"));
const CommandCenter = lazy(() => import("./pages/dashboard/CommandCenter"));
const NotificationsCenter = lazy(() => import("./pages/dashboard/NotificationsCenter"));
const OpportunityZoomFlyer = lazy(() => import("./pages/OpportunityZoomFlyer"));
const GetStarted = lazy(() => import("./pages/GetStarted"));
const AssociateEnroll = lazy(() => import("./pages/AssociateEnroll"));
const InvestorAccess = lazy(() => import("./pages/InvestorAccess"));
const InvestorPortal = lazy(() => import("./pages/InvestorPortal"));

function PageLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--dc-midnight)] px-6 text-center text-[var(--dc-gold)]">
      <p role="status" className="text-sm">Loading DreamCarz…</p>
    </div>
  );
}

function ScrollToTop() {
  const [location] = useLocation();

  useEffect(() => {
    // Run inside Suspense so anchors can resolve on a lazily loaded page.
    const fragment = window.location.hash.slice(1);
    const target = fragment && document.getElementById(fragment);
    if (target) {
      target.scrollIntoView({ block: "start", behavior: "instant" });
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  }, [location]);

  return null;
}

function Router() {
  const [path] = useLocation();
  // A client-side transition from a public page would retain its ad scripts.
  // Enter private screens in a fresh document before mounting the form.
  const enterPrivatePage = /^\/(?:dashboard|admin|login|credit-builder)(?:\/|$)/i.test(path) &&
    Boolean((window as Window & { __adroll_loaded?: boolean }).__adroll_loaded);
  useEffect(() => {
    if (enterPrivatePage) {
      saveFireworksBeforeReload();
      window.location.reload();
    }
  }, [enterPrivatePage]);
  if (enterPrivatePage) return <PageLoading />;
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/credit-builder" component={CreditBuilder} />
      <Route path="/concierge" component={Concierge} />
      <Route path="/rent-to-own" component={RentToOwn} />
      <Route path="/membership"><Redirect to="/rent-to-own" /></Route>
      <Route path="/pricing" component={Pricing} />
      <Route path="/fleet" component={Fleet} />
      <Route path="/calculator"><Redirect to="/rent-to-own" /></Route>
      <Route path="/host" component={HostProgram} />
      <Route path="/fleet-partners" component={HostProgram} />
      <Route path="/fleet-partner" component={HostProgram} />
      <Route path="/how-it-works"><Redirect to="/rent-to-own" /></Route>
      <Route path="/agent" component={Agent} />
      <Route path="/login" component={Login} />
      <Route path="/contact" component={Contact} />
      <Route path="/appointments"><Appointments guest /></Route>
      <Route path="/privacy-policy" component={PrivacyPolicy} />
      <Route path="/terms" component={TermsConditions} />
      <Route path="/cookie-policy" component={CookiePolicy} />
      <Route path="/faq"><Redirect to="/rent-to-own#questions" /></Route>
      <Route path="/vehicle" component={VehicleDetail} />
      <Route path="/dashboard/dream-journey" component={DreamJourney} />
      <Route path="/dashboard/vehicles" component={MyVehicles} />
      <Route path="/dashboard/reservations" component={Reservations} />
      <Route path="/dashboard/appointments"><Appointments /></Route>
      <Route path="/dashboard/membership" component={MembershipPage} />
      <Route path="/dashboard/payments" component={Payments} />
      <Route path="/dashboard/rewards" component={Rewards} />
      <Route path="/dashboard/locations" component={LocationsPage} />
      <Route path="/dashboard/support" component={Support} />
      <Route path="/dashboard/settings" component={SettingsPage} />
      <Route path="/dashboard/report" component={ReportIssue} />
      <Route path="/dashboard/incidents" component={IncidentCenter} />
      <Route path="/dashboard/fleet-partner" component={FleetPartnerPortal} />
      <Route path="/dashboard/associate" component={AssociatePortal} />
      <Route path="/associates" component={Associates} />
      <Route path="/associate-enroll" component={AssociateEnroll} />
      <Route path="/opportunity" component={Opportunity} />
      <Route path="/opportunity-zoom" component={OpportunityZoomFlyer} />
      <Route path="/get-started" component={GetStarted} />
      <Route path="/investor-access" component={InvestorAccess} />
      <Route path="/investor/fleet-pilot" component={InvestorPortal} />
      <Route path="/investor" component={InvestorPortal} />
      <Route path="/dashboard/drive-network" component={DriveNetwork} />
      <Route path="/dashboard/rental-setup"><RentalOnboarding /></Route>
      <Route path="/dashboard/rent-to-own-application"><RentalOnboarding rentToOwn /></Route>
      <Route path="/dashboard/transactions" component={TransactionOnboarding} />
      <Route path="/dashboard/notifications" component={NotificationsCenter} />
      <Route path="/dashboard/dreamcarz-id" component={DreamCarzId} />
      <Route path="/dashboard/operations" component={AdminOperations} />
      <Route path="/dashboard/admin" component={AdminOperations} />
      <Route path="/dashboard/admin-operations" component={AdminOperations} />
      <Route path="/admin" component={AdminPortal} />
      <Route path="/dashboard/command-center" component={CommandCenter} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Suspense fallback={<PageLoading />}>
            <ScrollToTop />
            <Router />
          </Suspense>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
