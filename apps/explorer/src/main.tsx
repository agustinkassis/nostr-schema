import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { NostrSchemaExplorer } from "@nostr-schema/react";
import "@nostr-schema/react/styles.css";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <NostrSchemaExplorer />
  </StrictMode>,
);
