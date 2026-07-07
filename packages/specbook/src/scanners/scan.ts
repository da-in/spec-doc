import { SpecbookError } from "../errors.js";
import type { ScanResult, ScannerFramework } from "../types.js";
import { scanNextjsProject } from "./nextjs/scan.js";
import { scanVue2Project } from "./vue2/scan.js";

export interface ScanProjectOptions {
  framework: ScannerFramework;
  projectRoot: string;
  routerEntry?: string;
  appDir?: string;
}

export function scanProject(options: ScanProjectOptions): ScanResult {
  if (options.framework === "vue2") {
    return scanVue2Project({
      projectRoot: options.projectRoot,
      routerEntry: options.routerEntry,
    });
  }

  if (options.framework === "nextjs") {
    return scanNextjsProject({
      projectRoot: options.projectRoot,
      appDir: options.appDir,
    });
  }

  throw new SpecbookError(
    `지원하지 않는 framework: ${options.framework}. vue2, nextjs 를 사용하세요.`,
  );
}
