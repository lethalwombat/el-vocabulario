import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import "@fontsource-variable/figtree";
import "@fontsource-variable/literata";
import "./styles.css";
import "./motion.css";

// iOS only styles a pressed control if something listens for touches.
document.addEventListener("touchstart", () => {}, { passive: true });

// Every screen starts at the top, the back button included.
history.scrollRestoration = "manual";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
