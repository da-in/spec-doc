import type {
  ScanResult,
  ScannedRoute,
  ScannerFramework,
  SpecDocument,
  SpecFeature,
  SpecFeatureDetail,
  SpecPage,
  SpecTreeNode,
  ViewerPageId,
} from "../types.js";

const SPEC_VERSION = "1.0.0";
const EMPTY_MESSAGE =
  "스캔 결과가 비어 있습니다. 대상 앱에서 specbook scan을 먼저 실행하세요.";

const VIEWER_PAGES: SpecPage[] = [
  {
    id: "home",
    title: "홈",
    route: "/",
    purpose: "서비스 전체 규모(기능 개수·페이지 맵)를 한눈에 파악",
  },
  {
    id: "browse",
    title: "기능 탐색",
    route: "/browse",
    purpose: "페이지별 기능 트리로 있음/없음·경로를 빠르게 확인",
  },
  {
    id: "features",
    title: "기능 상세",
    route: "/features/:id",
    purpose: "한 기능의 기획 관점 설명·흐름을 카드에서 확인",
  },
];

function formatFeatureId(index: number): string {
  return `F-${String(index + 1).padStart(3, "0")}`;
}

function humanizePath(routePath: string): string {
  const cleaned = routePath
    .replace(/^\//, "")
    .replace(/\/:[^/]+/g, "")
    .replace(/[/*]/g, "")
    .split("/")
    .filter(Boolean)
    .pop();

  if (!cleaned) return "root";
  return cleaned.replace(/[-_]/g, " ");
}

function resolveTitle(route: ScannedRoute): string {
  if (route.name) return route.name;
  if (route.component) {
    const segment = route.component.split("/").pop() ?? route.component;
    return segment.replace(/\.(vue|tsx|ts|jsx|js)$/, "");
  }
  return humanizePath(route.path);
}

function buildDetail(route: ScannedRoute, title: string): SpecFeatureDetail {
  const lines = [
    `# ${title}`,
    "",
    "## 경로",
    `- **route path:** \`${route.path}\``,
    route.routeType ? `- **route type:** \`${route.routeType}\`` : null,
    route.name ? `- **route name:** \`${route.name}\`` : null,
    route.nameRef ? `- **name ref:** \`${route.nameRef}\`` : null,
    route.component
      ? `- **component:** \`${route.component}\``
      : null,
    `- **dynamic:** ${route.dynamic ? "yes" : "no"}`,
    `- **source:** \`${route.sourceFile}\``,
    route.uiStates && route.uiStates.length > 0
      ? `- **ui states:** ${route.uiStates.map((state) => `${state.kind} (\`${state.file}\`)`).join(", ")}`
      : null,
    "",
    "## 기획 관점 요약",
    "",
    `이 기능은 \`${route.path}\` 경로에서 제공됩니다.`,
    route.component
      ? `연결된 화면 컴포넌트는 \`${route.component}\` 입니다.`
      : "연결된 화면 컴포넌트 정보는 아직 스캔되지 않았습니다.",
    route.uiStates && route.uiStates.length > 0
      ? `이 경로에는 ${route.uiStates.map((state) => state.kind).join(", ")} 상태 UI가 함께 정의되어 있습니다.`
      : null,
  ].filter((line): line is string => line !== null);

  return {
    summary: `경로 ${route.path} — ${title}`,
    markdown: lines.join("\n"),
    routePath: route.path,
    routeName: route.name,
    componentPath: route.component,
    dynamic: route.dynamic,
    sourceFile: route.sourceFile,
  };
}

function toSpecFeature(route: ScannedRoute, index: number): SpecFeature {
  const id = formatFeatureId(index);
  const title = resolveTitle(route);
  const page: ViewerPageId = route.path === "/" ? "home" : "browse";

  return {
    id,
    title,
    page,
    routePath: route.path,
    routeName: route.name,
    nameRef: route.nameRef,
    componentPath: route.component,
    dynamic: route.dynamic,
    sourceFile: route.sourceFile,
    viewerRoute: `/features/${id}`,
    detail: buildDetail(route, title),
  };
}

function groupKeyForFeature(
  feature: SpecFeature,
  framework: ScannerFramework,
): string {
  if (framework === "nextjs") {
    const segments = feature.routePath
      .replace(/^\//, "")
      .split("/")
      .filter(Boolean);
    const first = segments[0] ?? "home";
    return first.replace(/^\[\.\.\./, "").replace(/^\[/, "").replace(/\]$/, "");
  }

  return feature.sourceFile;
}

function groupLabelFromKey(
  key: string,
  framework: ScannerFramework,
): string {
  if (framework === "nextjs") {
    return key === "home" ? "home" : key;
  }

  const base = key.split("/").pop() ?? key;
  return base.replace(/Routes\.js$/, "").replace(/\.js$/, "");
}

function buildTree(
  features: SpecFeature[],
  framework: ScannerFramework,
): SpecTreeNode[] {
  const groups = new Map<string, SpecFeature[]>();

  for (const feature of features) {
    const key = groupKeyForFeature(feature, framework);
    const list = groups.get(key) ?? [];
    list.push(feature);
    groups.set(key, list);
  }

  const children: SpecTreeNode[] = [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([groupKey, groupFeatures]) => ({
      id: `group-${groupKey}`,
      label: groupLabelFromKey(groupKey, framework),
      children: groupFeatures
        .sort((a, b) => a.routePath.localeCompare(b.routePath))
        .map((feature) => ({
          id: feature.id,
          label: feature.title,
          featureId: feature.id,
          routePath: feature.routePath,
        })),
    }));

  return [
    {
      id: "browse-root",
      label: "기능 탐색",
      children,
    },
  ];
}

function buildEmptySpec(scan: ScanResult): SpecDocument {
  return {
    version: SPEC_VERSION,
    generatedAt: new Date().toISOString(),
    empty: true,
    message: EMPTY_MESSAGE,
    source: {
      framework: scan.framework,
      projectRoot: scan.projectRoot,
      scannedAt: scan.scannedAt,
      routeCount: 0,
    },
    pages: VIEWER_PAGES,
    features: [],
    tree: [
      {
        id: "browse-root",
        label: "기능 탐색",
        children: [],
      },
    ],
    stats: {
      featureCount: 0,
      dynamicRouteCount: 0,
      pageGroups: 0,
    },
  };
}

export function transformScanToSpec(scan: ScanResult): SpecDocument {
  if (!scan.routes || scan.routes.length === 0) {
    return buildEmptySpec(scan);
  }

  const features = scan.routes.map((route, index) => toSpecFeature(route, index));
  const dynamicRouteCount = features.filter((feature) => feature.dynamic).length;
  const tree = buildTree(features, scan.framework);
  const pageGroups = tree[0]?.children?.length ?? 0;

  return {
    version: SPEC_VERSION,
    generatedAt: new Date().toISOString(),
    empty: false,
    source: {
      framework: scan.framework,
      projectRoot: scan.projectRoot,
      scannedAt: scan.scannedAt,
      routeCount: scan.routeCount,
    },
    pages: VIEWER_PAGES,
    features,
    tree,
    stats: {
      featureCount: features.length,
      dynamicRouteCount,
      pageGroups,
    },
  };
}
