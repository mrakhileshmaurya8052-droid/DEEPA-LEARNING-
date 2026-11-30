export interface StoreApp {
  id: string;
  name: string;
  url: string;
  logoUrl: string;
  checkmarkId: number;
  accentColor: string;
  createdAt: string;
}

export interface AdminStatus {
  hasEnvCode: boolean;
  isClaimed: boolean;
  needsSetup: boolean;
}

export type CheckmarkShape =
  | 'scallop'
  | 'hexagon'
  | 'shield'
  | 'diamond'
  | 'octagon'
  | 'circle'
  | 'starburst'
  | 'crown'
  | 'lotus';

export interface CheckmarkPreset {
  id: number;
  name: string;
  shape: CheckmarkShape;
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  checkColor: string;
  ringColor: string;
}
