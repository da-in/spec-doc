import fs from "node:fs";
import path from "node:path";
import { parse } from "@babel/parser";
import _traverse from "@babel/traverse";
import * as t from "@babel/types";
import type { RouteModuleRef } from "../../types.js";
import { resolveModuleFile } from "../../utils/path.js";

const traverse = _traverse.default;

interface ImportBinding {
  source: string;
  exportName: string;
}

function parseSource(source: string, filename: string) {
  return parse(source, {
    sourceType: "module",
    plugins: ["importMeta"],
    sourceFilename: filename,
  });
}

function collectImports(ast: t.File): Map<string, ImportBinding> {
  const imports = new Map<string, ImportBinding>();

  traverse(ast, {
    ImportDeclaration(pathNode) {
      const source = pathNode.node.source.value;
      for (const specifier of pathNode.node.specifiers) {
        if (t.isImportDefaultSpecifier(specifier)) {
          imports.set(specifier.local.name, {
            source,
            exportName: "default",
          });
        } else if (t.isImportSpecifier(specifier)) {
          const imported = t.isIdentifier(specifier.imported)
            ? specifier.imported.name
            : specifier.imported.value;
          imports.set(specifier.local.name, {
            source,
            exportName: imported,
          });
        }
      }
    },
  });

  return imports;
}

function spreadToModuleRef(
  spreadName: string,
  imports: Map<string, ImportBinding>,
  projectRoot: string,
  parentPrefix: string,
): RouteModuleRef {
  const binding = imports.get(spreadName);
  if (!binding) {
    throw new Error(
      `router.js에서 import를 찾을 수 없습니다: ${spreadName}`,
    );
  }

  return {
    filePath: resolveModuleFile(binding.source, projectRoot),
    exportName: binding.exportName,
    parentPrefix,
  };
}

function collectSpreadsFromArray(
  arrayNode: t.ArrayExpression,
  imports: Map<string, ImportBinding>,
  projectRoot: string,
  parentPrefix: string,
): RouteModuleRef[] {
  const refs: RouteModuleRef[] = [];

  for (const element of arrayNode.elements) {
    if (!element) continue;
    if (t.isSpreadElement(element) && t.isIdentifier(element.argument)) {
      refs.push(
        spreadToModuleRef(
          element.argument.name,
          imports,
          projectRoot,
          parentPrefix,
        ),
      );
    }
  }

  return refs;
}

export function parseRouterEntry(
  routerEntryPath: string,
  projectRoot: string,
): RouteModuleRef[] {
  const source = fs.readFileSync(routerEntryPath, "utf8");
  const ast = parseSource(source, routerEntryPath);
  const imports = collectImports(ast);
  const modules: RouteModuleRef[] = [];

  traverse(ast, {
    NewExpression(pathNode) {
      const callee = pathNode.node.callee;
      if (!t.isIdentifier(callee, { name: "Router" })) return;

      const config = pathNode.node.arguments[0];
      if (!t.isObjectExpression(config)) return;

      for (const prop of config.properties) {
        if (!t.isObjectProperty(prop) || !t.isIdentifier(prop.key, { name: "routes" })) {
          continue;
        }
        if (!t.isArrayExpression(prop.value)) continue;

        for (const element of prop.value.elements) {
          if (!element) continue;

          if (t.isSpreadElement(element) && t.isIdentifier(element.argument)) {
            modules.push(
              spreadToModuleRef(
                element.argument.name,
                imports,
                projectRoot,
                "",
              ),
            );
            continue;
          }

          if (!t.isObjectExpression(element)) continue;

          let routePath = "";
          let childrenArray: t.ArrayExpression | null = null;

          for (const routeProp of element.properties) {
            if (!t.isObjectProperty(routeProp) || !t.isIdentifier(routeProp.key)) {
              continue;
            }
            if (routeProp.key.name === "path" && t.isStringLiteral(routeProp.value)) {
              routePath = routeProp.value.value;
            }
            if (
              routeProp.key.name === "children" &&
              t.isArrayExpression(routeProp.value)
            ) {
              childrenArray = routeProp.value;
            }
          }

          if (childrenArray) {
            const prefix = routePath === "/" ? "/" : routePath;
            modules.push(
              ...collectSpreadsFromArray(
                childrenArray,
                imports,
                projectRoot,
                prefix,
              ),
            );
          }
        }
      }
    },
  });

  return modules;
}

export function loadNameConstants(projectRoot: string): Map<string, string> {
  const constantsPath = path.join(
    projectRoot,
    "src/common/resources/router.const.js",
  );
  if (!fs.existsSync(constantsPath)) {
    return new Map();
  }

  const source = fs.readFileSync(constantsPath, "utf8");
  const ast = parseSource(source, constantsPath);
  const constants = new Map<string, string>();

  traverse(ast, {
    ExportNamedDeclaration(pathNode) {
      const declaration = pathNode.node.declaration;
      if (!t.isVariableDeclaration(declaration)) return;

      for (const declarator of declaration.declarations) {
        if (
          !t.isIdentifier(declarator.id) ||
          !t.isStringLiteral(declarator.init)
        ) {
          continue;
        }
        constants.set(declarator.id.name, declarator.init.value);
      }
    },
  });

  return constants;
}
