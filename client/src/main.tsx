import { resumeFireworks } from "@/lib/startFireworks";
import { trpc } from "@/lib/trpc";
import { UNAUTHED_ERR_MSG } from '@shared/const';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink, TRPCClientError } from "@trpc/client";
import { createRoot } from "react-dom/client";
import superjson from "superjson";
import App from "./App";
import "./index.css";
import "./brand.css";

import {listenForInstall} from "./components/InstallDreamCarz";

listenForInstall();
resumeFireworks();
// A tab left open across a deploy can request a retired route chunk.
// Recover once on navigation, never reload over unsaved form input.
let edited = false;
document.addEventListener("input", () => { edited = true; }, true);
window.addEventListener("vite:preloadError", event => {
  if (edited || !navigator.onLine) return;
  try {
    const key = "dc-route-recovery";
    if (Date.now() - Number(sessionStorage.getItem(key) || 0) < 60000) return;
    sessionStorage.setItem(key,String(Date.now()));
    event.preventDefault();
    location.reload();
  } catch { /* Keep the existing error boundary when storage is unavailable. */ }
});

const queryClient = new QueryClient();

const redirectToLoginIfUnauthorized = (error: unknown) => {
  if (!(error instanceof TRPCClientError)) return;
  if (typeof window === "undefined") return;

  const isUnauthorized = error.message === UNAUTHED_ERR_MSG;

  if (!isUnauthorized) return;

  if (window.location.pathname !== "/login") window.location.assign("/login");
};

queryClient.getQueryCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.query.state.error;
    redirectToLoginIfUnauthorized(error);
    console.error("[API Query Error]", error);
  }
});

queryClient.getMutationCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.mutation.state.error;
    redirectToLoginIfUnauthorized(error);
    console.error("[API Mutation Error]", error);
  }
});

const trpcClient = trpc.createClient({
  links: [
    httpBatchLink({
      url: "/api/trpc",
      transformer: superjson,
      fetch(input, init) {
        return globalThis.fetch(input, {
          ...(init ?? {}),
          credentials: "include",
        });
      },
    }),
  ],
});

createRoot(document.getElementById("root")!).render(
  <trpc.Provider client={trpcClient} queryClient={queryClient}>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </trpc.Provider>
);

// Let the document-level mobile watchdog know that React has taken over the shell.
(globalThis as typeof globalThis & { __dreamcarzBootReady?: boolean }).__dreamcarzBootReady = true;
