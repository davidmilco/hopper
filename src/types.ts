export type MediaType = 'movie' | 'tv';
export type FilterMode = 'all' | 'movie' | 'tv';

export interface MediaItem {
  kind: 'media';
  id: string; // e.g. "movie:27205" or "tv:2316"
  tmdbId: number;
  mediaType: MediaType;
  title: string;
  year: string;
  posterUrl?: string;
  accentColor?: string;
}

export interface PersonItem {
  kind: 'person';
  id: string; // e.g. "person:6193"
  tmdbId: number;
  name: string;
  knownFor?: string;
  profileUrl?: string;
  matchedCharacter?: string; // Set when found via character/role search
}

export type ChainNode = MediaItem | PersonItem;

export interface ConnectionCheckResult {
  connected: boolean;
  role?: string; // Character name or credit detail
  reason?: string; // Optional explanation (e.g. guest-star-only rejection)
}

export interface HintSuggestion {
  label: string;
  sublabel?: string;
}

export interface ChainStep {
  node: ChainNode;
  role?: string;
}

export interface DataProvider {
  mode: 'demo' | 'tmdb';
  getPair(filter: FilterMode, seed?: string): Promise<[MediaItem, MediaItem]>;
  searchPeople(query: string): Promise<PersonItem[]>;
  searchRolesInMedia(media: MediaItem, query: string): Promise<PersonItem[]>;
  searchMedia(query: string): Promise<MediaItem[]>;
  checkConnection(a: ChainNode, b: ChainNode): Promise<ConnectionCheckResult>;
  getHints(node: ChainNode, excludeIds: Set<string>): Promise<HintSuggestion[]>;
  findBotPath(start: MediaItem, end: MediaItem): Promise<ChainStep[] | null>;
}

export interface CompletedRun {
  id: string;
  startTitle: string;
  endTitle: string;
  elapsedMs: number;
  hops: number;
  hintsUsed: number;
  completedAt: number;
  mode: 'demo' | 'tmdb';
}
