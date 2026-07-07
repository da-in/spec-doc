import fs from "node:fs";
import path from "node:path";
import { SpecbookError } from "../errors.js";
import type { BuildSpecResult, ScanResult } from "../types.js";
import { transformScanToSpec } from "./transform.js";
import { writeSpecArtifacts } from "./write.js";

export interface BuildSpecOptions {
  input: string;
  outDir: string;
}

function readScanResult(inputPath: string): ScanResult {
  const resolved = path.resolve(inputPath);
  if (!fs.existsSync(resolved)) {
    throw new SpecbookError(`스캔 JSON 파일을 찾을 수 없습니다: ${resolved}`);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(resolved, "utf8"));
  } catch {
    throw new SpecbookError(`스캔 JSON 파싱에 실패했습니다: ${resolved}`);
  }

  if (!parsed || typeof parsed !== "object") {
    throw new SpecbookError("스캔 JSON 형식이 올바르지 않습니다.");
  }

  const scan = parsed as Partial<ScanResult>;
  const framework = scan.framework;
  if (
    (framework !== "vue2" && framework !== "nextjs") ||
    !scan.projectRoot ||
    !Array.isArray(scan.routes)
  ) {
    throw new SpecbookError(
      "스캔 JSON에 framework(vue2|nextjs), projectRoot, routes 필드가 필요합니다.",
    );
  }

  return {
    framework,
    projectRoot: scan.projectRoot,
    scannedAt: scan.scannedAt ?? new Date().toISOString(),
    routeCount: scan.routeCount ?? scan.routes.length,
    routes: scan.routes,
  };
}

export function buildSpec(options: BuildSpecOptions): BuildSpecResult {
  const scan = readScanResult(options.input);
  const spec = transformScanToSpec(scan);
  return writeSpecArtifacts(spec, options.outDir);
}

export function printBuildSpecSummary(result: BuildSpecResult): void {
  console.log(`empty: ${result.spec.empty}`);
  console.log(`features: ${result.spec.stats.featureCount}`);
  console.log(`dynamic: ${result.spec.stats.dynamicRouteCount}`);
  console.log(`page groups: ${result.spec.stats.pageGroups}`);
  console.log(`wrote: ${result.jsonPath}`);
  console.log(`wrote: ${result.markdownPath}`);
}
