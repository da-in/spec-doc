#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { SpecbookError } from "./errors.js";
import {
  buildSpec,
  printBuildSpecSummary,
} from "./spec/build.js";
import {
  formatScanResult,
  printScanSummary,
} from "./scanners/format.js";
import { scanProject } from "./scanners/scan.js";
import type { ScannerFramework } from "./types.js";

function printUsage(): void {
  console.log(`Usage:
  specbook scan --framework <vue2|nextjs> --project <path> [--out <file>]
  specbook build-spec --input <scan.json> --out-dir <dir>

Commands:
  scan         Scan route/page structure from a web app
  build-spec   Convert scan JSON into spec JSON + markdown

Options:
  --framework   Scanner framework (vue2 | nextjs)
  --project     Target web app root (must contain package.json)
  --input       F-01 scan JSON input file
  --out         Write scan JSON to file (default: stdout)
  --out-dir     Output directory for spec.json and spec.md
  --router      Vue router entry relative to project (default: src/router.js)
  --app-dir     Next.js app dir relative to project (default: app or src/app)
`);
}

function parseArgs(argv: string[]) {
  const args = {
    command: argv[0] ?? "",
    framework: "nextjs" as ScannerFramework,
    project: "",
    input: "",
    out: "",
    outDir: "",
    router: "",
    appDir: "",
  };

  for (let i = 1; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = argv[i + 1];

    if (arg === "--framework" && next) {
      args.framework = next as ScannerFramework;
      i += 1;
    } else if (arg === "--project" && next) {
      args.project = next;
      i += 1;
    } else if (arg === "--input" && next) {
      args.input = next;
      i += 1;
    } else if (arg === "--out" && next) {
      args.out = next;
      i += 1;
    } else if (arg === "--out-dir" && next) {
      args.outDir = next;
      i += 1;
    } else if (arg === "--router" && next) {
      args.router = next;
      i += 1;
    } else if (arg === "--app-dir" && next) {
      args.appDir = next;
      i += 1;
    }
  }

  return args;
}

async function runScan(args: ReturnType<typeof parseArgs>): Promise<void> {
  if (!args.project) {
    throw new SpecbookError("scan 명령에는 --project 가 필요합니다.");
  }

  const result = scanProject({
    framework: args.framework,
    projectRoot: path.resolve(args.project),
    routerEntry: args.router || undefined,
    appDir: args.appDir || undefined,
  });

  printScanSummary(result);

  const json = formatScanResult(result);
  if (args.out) {
    const outPath = path.resolve(args.out);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, json, "utf8");
    console.log(`wrote: ${outPath}`);
  } else {
    process.stdout.write(json);
  }
}

async function runBuildSpec(args: ReturnType<typeof parseArgs>): Promise<void> {
  if (!args.input || !args.outDir) {
    throw new SpecbookError("build-spec 명령에는 --input 과 --out-dir 이 필요합니다.");
  }

  const result = buildSpec({
    input: args.input,
    outDir: args.outDir,
  });

  printBuildSpecSummary(result);
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));

  if (!args.command) {
    printUsage();
    process.exit(0);
  }

  if (args.command === "scan") {
    await runScan(args);
    return;
  }

  if (args.command === "build-spec") {
    await runBuildSpec(args);
    return;
  }

  printUsage();
  process.exit(1);
}

main().catch((error: unknown) => {
  if (error instanceof SpecbookError) {
    console.error(`specbook: ${error.message}`);
    process.exit(1);
  }

  console.error(error);
  process.exit(1);
});
