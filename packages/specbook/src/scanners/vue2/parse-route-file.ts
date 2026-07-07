import fs from "node:fs";
import { parse } from "@babel/parser";
import _traverse from "@babel/traverse";
import * as t from "@babel/types";

const traverse = _traverse.default;
import type { ScannedRoute } from "../../types.js";
import {
  isDynamicPath,
  joinRoutePath,
  resolveAliasImport,
  toProjectRelativePath,
} from "../../utils/path.js";

interface RouteTreeNode {
  path: string;
  name?: string;
  nameRef?: string;
  components: string[];
  children: RouteTreeNode[];
}

function parseSource(source: string, filename: string) {
  return parse(source, {
    sourceType: "module",
    plugins: ["importMeta"],
    sourceFilename: filename,
  });
}

function getStringValue(
  node: t.Node | null | undefined,
  constants: Map<string, string>,
): string | undefined {
  if (!node) return undefined;
  if (t.isStringLiteral(node)) return node.value;
  if (t.isIdentifier(node)) {
    return constants.get(node.name) ?? node.name;
  }
  return undefined;
}

function extractImportPath(node: t.Node): string | undefined {
  if (t.isArrowFunctionExpression(node)) {
    const body = node.body;
    if (t.isCallExpression(body) && t.isImport(body.callee)) {
      const arg = body.arguments[0];
      if (t.isStringLiteral(arg)) return arg.value;
    }
  }

  if (
    t.isCallExpression(node) &&
    t.isIdentifier(node.callee, { name: "routeAsyncComponent" }) &&
    node.arguments[0]
  ) {
    return extractImportPath(node.arguments[0]);
  }

  return undefined;
}

function parseRouteObject(
  obj: t.ObjectExpression,
  constants: Map<string, string>,
): RouteTreeNode {
  let routePath = "";
  let name: string | undefined;
  let nameRef: string | undefined;
  const components: string[] = [];
  let children: RouteTreeNode[] = [];

  for (const prop of obj.properties) {
    if (!t.isObjectProperty(prop) || !t.isIdentifier(prop.key)) continue;

    const key = prop.key.name;
    const value = prop.value;

    if (key === "path") {
      routePath = getStringValue(value, constants) ?? "";
    } else if (key === "name") {
      if (t.isIdentifier(value)) {
        nameRef = value.name;
        name = constants.get(value.name) ?? value.name;
      } else {
        name = getStringValue(value, constants);
      }
    } else if (key === "component") {
      const importPath = extractImportPath(value);
      if (importPath) components.push(importPath);
    } else if (key === "components" && t.isObjectExpression(value)) {
      for (const compProp of value.properties) {
        if (!t.isObjectProperty(compProp)) continue;
        const importPath = extractImportPath(compProp.value);
        if (importPath) components.push(importPath);
      }
    } else if (key === "children" && t.isArrayExpression(value)) {
      children = parseRouteArray(value, constants);
    }
  }

  return { path: routePath, name, nameRef, components, children };
}

function parseRouteArray(
  arrayNode: t.ArrayExpression,
  constants: Map<string, string>,
): RouteTreeNode[] {
  const routes: RouteTreeNode[] = [];

  for (const element of arrayNode.elements) {
    if (t.isObjectExpression(element)) {
      routes.push(parseRouteObject(element, constants));
    }
  }

  return routes;
}

function flattenRoutes(
  nodes: RouteTreeNode[],
  parentPath: string,
  sourceFile: string,
  projectRoot: string,
  output: ScannedRoute[],
): void {
  for (const node of nodes) {
    const fullPath = joinRoutePath(parentPath, node.path);
    const resolvedComponents = node.components.map((importPath) =>
      toProjectRelativePath(
        resolveAliasImport(importPath, projectRoot),
        projectRoot,
      ),
    );

    output.push({
      path: fullPath,
      name: node.name,
      nameRef: node.nameRef,
      component: resolvedComponents[0],
      components: resolvedComponents.length > 0 ? resolvedComponents : undefined,
      dynamic: isDynamicPath(fullPath),
      sourceFile,
    });

    if (node.children.length > 0) {
      flattenRoutes(node.children, fullPath, sourceFile, projectRoot, output);
    }
  }
}

function collectRouteArrays(
  ast: t.File,
  constants: Map<string, string>,
  exportName: string,
): RouteTreeNode[] {
  const routes: RouteTreeNode[] = [];

  traverse(ast, {
    ExportDefaultDeclaration(pathNode) {
      if (exportName !== "default") return;
      const declaration = pathNode.node.declaration;
      if (t.isArrayExpression(declaration)) {
        routes.push(...parseRouteArray(declaration, constants));
      }
    },
    ExportNamedDeclaration(pathNode) {
      const declaration = pathNode.node.declaration;
      if (!t.isVariableDeclaration(declaration)) return;

      for (const declarator of declaration.declarations) {
        if (
          !t.isIdentifier(declarator.id, { name: exportName }) ||
          !t.isArrayExpression(declarator.init)
        ) {
          continue;
        }
        routes.push(...parseRouteArray(declarator.init, constants));
      }
    },
  });

  return routes;
}

export function parseRouteModule(
  filePath: string,
  exportName: string,
  parentPrefix: string,
  projectRoot: string,
  constants: Map<string, string>,
): ScannedRoute[] {
  const source = fs.readFileSync(filePath, "utf8");
  const ast = parseSource(source, filePath);
  const tree = collectRouteArrays(ast, constants, exportName);
  const output: ScannedRoute[] = [];
  const sourceFile = toProjectRelativePath(filePath, projectRoot);

  flattenRoutes(tree, parentPrefix, sourceFile, projectRoot, output);
  return output;
}
