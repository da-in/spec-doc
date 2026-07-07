import type { ScanResult } from "../types.js";
import { toProjectRelativePath } from "../utils/path.js";

export function dedupeRoutes(
  routes: ScanResult["routes"],
): ScanResult["routes"] {
  const seen = new Map<string, ScanResult["routes"][number]>();

  for (const route of routes) {
    const key = `${route.path}::${route.name ?? ""}::${route.component ?? ""}::${route.routeType ?? "page"}`;
    if (!seen.has(key)) {
      seen.set(key, route);
    }
  }

  return [...seen.values()];
}

export function formatScanResult(result: ScanResult): string {
  return `${JSON.stringify(result, null, 2)}\n`;
}

export function printScanSummary(result: ScanResult): void {
  const relativeRoot = toProjectRelativePath(result.projectRoot, process.cwd());
  console.log(`framework: ${result.framework}`);
  console.log(`project: ${relativeRoot || result.projectRoot}`);
  console.log(`routes: ${result.routeCount}`);
  console.log(
    `dynamic: ${result.routes.filter((route) => route.dynamic).length}`,
  );
  const withStates = result.routes.filter(
    (route) => route.uiStates && route.uiStates.length > 0,
  ).length;
  if (withStates > 0) {
    console.log(`with ui states: ${withStates}`);
  }
}
