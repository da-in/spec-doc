export type ScannerFramework = "vue2" | "nextjs";

export type RouteType = "page" | "api";

export interface RouteUiState {
  kind: "loading" | "error" | "layout";
  file: string;
}

export interface ScannedRoute {
  path: string;
  name?: string;
  nameRef?: string;
  component?: string;
  components?: string[];
  dynamic: boolean;
  sourceFile: string;
  routeType?: RouteType;
  uiStates?: RouteUiState[];
}

export interface ScanResult {
  framework: ScannerFramework;
  projectRoot: string;
  scannedAt: string;
  routeCount: number;
  routes: ScannedRoute[];
}

export interface RouteModuleRef {
  filePath: string;
  exportName: string;
  parentPrefix: string;
}

/** F-03: 뷰어 페이지 그룹 (docs/11 기준) */
export type ViewerPageId = "home" | "browse" | "features";

export interface SpecPage {
  id: ViewerPageId;
  title: string;
  route: string;
  purpose: string;
}

export interface SpecFeatureDetail {
  summary: string;
  markdown: string;
  routePath: string;
  routeName?: string;
  componentPath?: string;
  dynamic: boolean;
  sourceFile: string;
}

export interface SpecFeature {
  id: string;
  title: string;
  page: ViewerPageId;
  routePath: string;
  routeName?: string;
  nameRef?: string;
  componentPath?: string;
  dynamic: boolean;
  sourceFile: string;
  viewerRoute: string;
  detail: SpecFeatureDetail;
}

export interface SpecTreeNode {
  id: string;
  label: string;
  featureId?: string;
  routePath?: string;
  children?: SpecTreeNode[];
}

export interface SpecDocument {
  version: string;
  generatedAt: string;
  empty: boolean;
  message?: string;
  source: {
    framework: ScanResult["framework"];
    projectRoot: string;
    scannedAt: string;
    routeCount: number;
  };
  pages: SpecPage[];
  features: SpecFeature[];
  tree: SpecTreeNode[];
  stats: {
    featureCount: number;
    dynamicRouteCount: number;
    pageGroups: number;
  };
}

export interface BuildSpecResult {
  spec: SpecDocument;
  jsonPath: string;
  markdownPath: string;
}
