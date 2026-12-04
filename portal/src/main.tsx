import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig, LazyMotion, domMax } from "motion/react";
import "@fontsource/urbanist/400.css";
import "@fontsource/urbanist/500.css";
import "@fontsource/urbanist/600.css";
import "@fontsource/urbanist/700.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/600.css";
import { initThemeBeforeMount, useThemeState } from "@/lib/theme";
import { TooltipProvider } from "@/components/ui/tooltip";
import App from "./App";
import "./index.css";

// Synchronously initialize Option 06 Light/Dark/System theme & Calm-Motion state before React mounts.
// Preserves strictly 1 bare <script> tag in index.html (sync-docs.mjs contract).
initThemeBeforeMount();

// Signal canonical kernel that React now owns #root DOM updates (prevents imperative innerHTML collisions)
window.__WATCHDOG_REACT_MOUNTED__ = true;

function RootProviders() {
  const { calmMotion } = useThemeState();

  return (
    <MotionConfig reducedMotion={calmMotion ? "always" : "user"}>
      <LazyMotion features={domMax} strict>
        <TooltipProvider delayDuration={180}>
          <App />
        </TooltipProvider>
      </LazyMotion>
    </MotionConfig>
  );
}

const rootElement = document.getElementById("root");
if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <RootProviders />
    </StrictMode>
  );
}
