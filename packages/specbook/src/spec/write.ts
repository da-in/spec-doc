import fs from "node:fs";
import path from "node:path";
import type { BuildSpecResult, SpecDocument } from "../types.js";

function renderMarkdown(spec: SpecDocument): string {
  const lines: string[] = [
    "# specbook spec",
    "",
    `- generated: ${spec.generatedAt}`,
    `- framework: ${spec.source.framework}`,
    `- project: ${spec.source.projectRoot}`,
    `- features: ${spec.stats.featureCount}`,
    "",
  ];

  if (spec.empty) {
    lines.push("## 안내", "", spec.message ?? "스캔 결과가 비어 있습니다.", "");
    return `${lines.join("\n")}\n`;
  }

  lines.push("## 페이지", "");
  for (const page of spec.pages) {
    lines.push(`- **${page.title}** (\`${page.route}\`) — ${page.purpose}`);
  }

  lines.push("", "## 기능 목록", "");
  lines.push("| ID | 제목 | 경로 | 페이지 | 동적 | 소스 |");
  lines.push("| --- | --- | --- | --- | --- | --- |");

  for (const feature of spec.features) {
    lines.push(
      `| ${feature.id} | ${feature.title} | \`${feature.routePath}\` | ${feature.page} | ${feature.dynamic ? "Y" : "N"} | \`${feature.sourceFile}\` |`,
    );
  }

  lines.push("", "## 상세", "");

  for (const feature of spec.features) {
    lines.push(feature.detail.markdown, "");
  }

  return `${lines.join("\n")}\n`;
}

export function writeSpecArtifacts(
  spec: SpecDocument,
  outDir: string,
): BuildSpecResult {
  const resolvedDir = path.resolve(outDir);
  fs.mkdirSync(resolvedDir, { recursive: true });

  const jsonPath = path.join(resolvedDir, "spec.json");
  const markdownPath = path.join(resolvedDir, "spec.md");

  fs.writeFileSync(jsonPath, `${JSON.stringify(spec, null, 2)}\n`, "utf8");
  fs.writeFileSync(markdownPath, renderMarkdown(spec), "utf8");

  return { spec, jsonPath, markdownPath };
}
