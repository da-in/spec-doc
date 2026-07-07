import fs from "node:fs";
import path from "node:path";
import type { RouteUiState, ScannedRoute } from "../../types.js";
import { isDynamicPath, toProjectRelativePath } from "../../utils/path.js";

const PAGE_FILENAMES = new Set([
  "page.tsx",
  "page.ts",
  "page.jsx",
  "page.js",
]);

const ROUTE_FILENAMES = new Set(["route.ts", "route.js"]);

const UI_STATE_FILES: Record<RouteUiState["kind"], string[]> = {
  loading: ["loading.tsx", "loading.ts", "loading.jsx", "loading.js"],
  error: ["error.tsx", "error.ts", "error.jsx", "error.js"],
  layout: ["layout.tsx", "layout.ts", "layout.jsx", "layout.js"],
};

function isRouteGroup(segment: string): boolean {
  return segment.startsWith("(") && segment.endsWith(")");
}

function segmentToRoutePart(segment: string): string {
  if (segment.startsWith("[[...") && segment.endsWith("]]")) {
    return `[...${segment.slice(5, -2)}]`;
  }
  if (segment.startsWith("[...") && segment.endsWith("]")) {
    return `[...${segment.slice(4, -1)}]`;
  }
  return segment;
}

export function filePathToRoute(appDir: string, filePath: string): string {
  const relativeDir = path.relative(appDir, path.dirname(filePath));
  if (!relativeDir || relativeDir === ".") {
    return "/";
  }

  const parts = relativeDir
    .split(path.sep)
    .filter((segment) => segment.length > 0 && !isRouteGroup(segment))
    .map(segmentToRoutePart);

  return `/${parts.join("/")}`.replace(/\/+/g, "/");
}

function humanizeRoute(routePath: string): string {
  const cleaned = routePath
    .replace(/^\//, "")
    .split("/")
    .filter(Boolean)
    .map((segment) => segment.replace(/^\[(\.\.\.)?/, "").replace(/\]$/, ""))
    .pop();

  return cleaned || "home";
}

function collectUiStates(segmentDir: string, projectRoot: string): RouteUiState[] {
  const states: RouteUiState[] = [];

  for (const [kind, filenames] of Object.entries(UI_STATE_FILES) as Array<
    [RouteUiState["kind"], string[]]
  >) {
    for (const filename of filenames) {
      const candidate = path.join(segmentDir, filename);
      if (fs.existsSync(candidate)) {
        states.push({
          kind,
          file: toProjectRelativePath(candidate, projectRoot),
        });
      }
    }
  }

  return states;
}

function walkAppDirectory(
  currentDir: string,
  appDir: string,
  projectRoot: string,
  routes: ScannedRoute[],
): void {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });

  for (const entry of entries) {
    const absolutePath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      walkAppDirectory(absolutePath, appDir, projectRoot, routes);
      continue;
    }

    if (!entry.isFile()) continue;

    const routeType = PAGE_FILENAMES.has(entry.name)
      ? "page"
      : ROUTE_FILENAMES.has(entry.name)
        ? "api"
        : null;

    if (!routeType) continue;

    const routePath = filePathToRoute(appDir, absolutePath);
    const segmentDir = path.dirname(absolutePath);
    const uiStates = collectUiStates(segmentDir, projectRoot);
    const sourceFile = toProjectRelativePath(absolutePath, projectRoot);

    routes.push({
      path: routePath,
      name: humanizeRoute(routePath),
      component: sourceFile,
      dynamic: isDynamicPath(routePath),
      sourceFile,
      routeType,
      uiStates: uiStates.length > 0 ? uiStates : undefined,
    });
  }
}

export function scanAppRouter(
  projectRoot: string,
  appDir: string,
): ScannedRoute[] {
  const routes: ScannedRoute[] = [];
  walkAppDirectory(appDir, appDir, projectRoot, routes);
  return routes.sort((a, b) => a.path.localeCompare(b.path));
}

export function resolveAppDirectory(projectRoot: string): string {
  const candidates = ["app", path.join("src", "app")];

  for (const candidate of candidates) {
    const absolute = path.join(projectRoot, candidate);
    if (fs.existsSync(absolute) && fs.statSync(absolute).isDirectory()) {
      return absolute;
    }
  }

  throw new Error(
    `Next.js app 디렉터리를 찾을 수 없습니다. app/ 또는 src/app/ 이 필요합니다.`,
  );
}
