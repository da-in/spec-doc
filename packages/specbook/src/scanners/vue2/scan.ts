import fs from "node:fs";
import path from "node:path";
import { SpecbookError } from "../../errors.js";
import type { ScanResult } from "../../types.js";
import {
  dedupeRoutes,
  formatScanResult,
  printScanSummary,
} from "../format.js";
import {
  loadNameConstants,
  parseRouterEntry,
} from "./parse-router-entry.js";
import { parseRouteModule } from "./parse-route-file.js";

export interface Vue2ScanOptions {
  projectRoot: string;
  routerEntry?: string;
}

function assertVueProject(projectRoot: string): void {
  const packageJsonPath = path.join(projectRoot, "package.json");
  if (!fs.existsSync(packageJsonPath)) {
    throw new SpecbookError(
      `package.json을 찾을 수 없습니다: ${packageJsonPath}`,
    );
  }

  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, "utf8")) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };

  const deps = {
    ...packageJson.dependencies,
    ...packageJson.devDependencies,
  };

  const hasVue =
    Object.keys(deps).some((name) => name === "vue" || name.startsWith("vue@")) ||
    Object.entries(deps).some(([name]) => name === "vue");
  const hasRouter = "vue-router" in deps;

  if (!hasVue || !hasRouter) {
    throw new SpecbookError(
      "Vue + vue-router 프로젝트가 아닙니다. package.json에 vue, vue-router 의존성이 필요합니다.",
    );
  }
}

export function scanVue2Project(options: Vue2ScanOptions): ScanResult {
  const projectRoot = path.resolve(options.projectRoot);
  const routerEntry = path.resolve(
    projectRoot,
    options.routerEntry ?? "src/router.js",
  );

  assertVueProject(projectRoot);

  if (!fs.existsSync(routerEntry)) {
    throw new SpecbookError(`라우터 진입 파일을 찾을 수 없습니다: ${routerEntry}`);
  }

  const constants = loadNameConstants(projectRoot);
  const modules = parseRouterEntry(routerEntry, projectRoot);
  const routes = modules.flatMap((moduleRef) =>
    parseRouteModule(
      moduleRef.filePath,
      moduleRef.exportName,
      moduleRef.parentPrefix,
      projectRoot,
      constants,
    ),
  );

  const uniqueRoutes = dedupeRoutes(routes);

  return {
    framework: "vue2",
    projectRoot,
    scannedAt: new Date().toISOString(),
    routeCount: uniqueRoutes.length,
    routes: uniqueRoutes.sort((a, b) => a.path.localeCompare(b.path)),
  };
}

export { formatScanResult, printScanSummary } from "../format.js";
