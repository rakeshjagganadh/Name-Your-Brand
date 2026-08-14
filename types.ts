
export enum View {
  LANDING = 'LANDING',
  RESULTS = 'RESULTS',
  CANVAS = 'CANVAS',
}

export interface BrandConcept {
  name: string;
  rationale: string;
  logoSvg: string;
}

export interface CanvasItem extends BrandConcept {
  id: string;
  displayUrl: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface UserInput {
  businessIdea: string;
  keywords: string[];
  tone: string;
  marketRegion: string;
  category: string;
}

export interface HistoryEntry {
  items: CanvasItem[];
  activeItemId: string | null;
}