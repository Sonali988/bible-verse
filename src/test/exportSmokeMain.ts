import "../fonts";
import "../index.css";
import { runExportSmoke, type ExportSmokeResult } from "./runExportSmoke";

declare global {
  interface Window {
    __EXPORT_SMOKE_RESULT__?: ExportSmokeResult;
  }
}

async function main(): Promise<void> {
  const root = document.getElementById("root");
  if (root) {
    root.textContent = "Running export smoke tests…";
  }

  try {
    const result = await runExportSmoke();
    window.__EXPORT_SMOKE_RESULT__ = result;
    document.documentElement.dataset.exportSmoke = result.ok ? "pass" : "fail";
    if (root) {
      root.textContent = result.ok
        ? "Export smoke tests passed."
        : `Export smoke failed: ${result.cases
            .filter((c) => !c.ok)
            .map((c) => `${c.id}: ${c.error ?? "failed"}`)
            .join("; ")}`;
    }
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    window.__EXPORT_SMOKE_RESULT__ = { ok: false, cases: [] };
    document.documentElement.dataset.exportSmoke = "fail";
    if (root) root.textContent = `Export smoke crashed: ${message}`;
  }
}

void main();