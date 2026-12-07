import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { buildOptions } from "./catalog.ts";
import { Samples } from "./Samples.tsx";
import { defaults, productSources } from "./sources.ts";

/** 見本（samples.html）のエントリ */
const root = document.getElementById("root");
if (!root) {
  throw new Error("samples.html に #root が無い");
}
createRoot(root).render(
  <StrictMode>
    <Samples options={buildOptions(productSources, defaults)} />
  </StrictMode>,
);
