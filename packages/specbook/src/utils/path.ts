import fs from "node:fs";
import path from "node:path";

export function joinRoutePath(parent: string, child: string): string {
  if (child.startsWith("/")) {
    return normalizeRoutePath(child);
  }
  if (child === "") {
    return parent || "/";
  }
  const base = parent === "/" ? "" : parent;
  return normalizeRoutePath(`${base}/${child}`);
}

export function normalizeRoutePath(routePath: string): string {
  const normalized = routePath.replace(/\/+/g, "/");
  if (!normalized.startsWith("/")) {
    return `/${normalized}`;
  }
  return normalized;
}

export function isDynamicPath(routePath: string): boolean {
  return /:[^/]+/.test(routePath) || /\[[^/]+\]/.test(routePath);
}

export function resolveAliasImport(
  importPath: string,
  projectRoot: string,
  alias = "@",
  aliasTarget = "src",
): string {
  if (importPath.startsWith(`${alias}/`)) {
    return path.join(projectRoot, aliasTarget, importPath.slice(alias.length + 1));
  }
  return path.join(projectRoot, importPath);
}

export function resolveModuleFile(
  importPath: string,
  projectRoot: string,
): string {
  const base = resolveAliasImport(importPath, projectRoot);
  const candidates = [
    base,
    `${base}.js`,
    `${base}.ts`,
    path.join(base, "index.js"),
    path.join(base, "index.ts"),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }

  throw new SpecbookPathError(
    `라우터 모듈을 찾을 수 없습니다: ${importPath} (시도: ${candidates.join(", ")})`,
  );
}

export class SpecbookPathError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SpecbookPathError";
  }
}

export function toProjectRelativePath(
  absolutePath: string,
  projectRoot: string,
): string {
  return path.relative(projectRoot, absolutePath).split(path.sep).join("/");
}
