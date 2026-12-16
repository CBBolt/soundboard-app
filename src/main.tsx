import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./lib/icons/register";
import App from "./App.tsx";
import TutorialOverlay from "./tutorial/TutorialOverlay.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
    <TutorialOverlay />
  </StrictMode>,
);
