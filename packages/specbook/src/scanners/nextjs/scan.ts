import fs from "node:fs";
import path from "node:path";
import { SpecbookError } from "../../errors.js";
import type { ScanResult } from "../../types.js";
import { dedupeRoutes } from "../format.js";
import { resolveAppDirectory, scanAppRouter } from "./scan-app-router.js";

export interface NextjsScanOptions {
  projectRoot: string;
  appDir?: string;
}

function assertNextProject(projectRoot: string): void {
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

  if (!("next" in deps)) {
    throw new SpecbookError(
      "Next.js 프로젝트가 아닙니다. package.json에 next 의존성이 필요합니다.",
    );
  }
}

export function scanNextjsProject(options: NextjsScanOptions): ScanResult {
  const projectRoot = path.resolve(options.projectRoot);
  assertNextProject(projectRoot);

  let appDir: string;
  try {
    appDir = options.appDir
      ? path.resolve(projectRoot, options.appDir)
      : resolveAppDirectory(projectRoot);
  } catch (error) {
    throw new SpecbookError(
      error instanceof Error ? error.message : String(error),
    );
  }

  if (!fs.existsSync(appDir)) {
    throw new SpecbookError(`app 디렉터리를 찾을 수 없습니다: ${appDir}`);
  }

  const routes = dedupeRoutes(scanAppRouter(projectRoot, appDir));

  return {
    framework: "nextjs",
    projectRoot,
    scannedAt: new Date().toISOString(),
    routeCount: routes.length,
    routes,
  };
}
