import type {
  ChainNode,
  ChainStep,
  ConnectionCheckResult,
  DataProvider,
  FilterMode,
  HintSuggestion,
  MediaItem,
  PersonItem,
} from '../types';

const TMDB_BASE = 'https://api.themoviedb.org/3';
const IMG_BASE = 'https://image.tmdb.org/t/p/w342';

// Exclude Talk (10767), News (10763), Reality (10764), Documentary (99)
const BANNED_GENRE_IDS = new Set([99, 10763, 10764, 10767]);
const BANNED_GENRE_PARAM = '99,10763,10764,10767';

function isSelfCredit(character?: string): boolean {
  if (!character) return false;
  const c = character.trim().toLowerCase();
  return (
    c === 'self' ||
    c === 'himself' ||
    c === 'herself' ||
    c.startsWith('self ') ||
    c.startsWith('self -') ||
    c.startsWith('himself ') ||
    c.startsWith('herself ') ||
    c.includes('(archive footage)')
  );
}

function hasBannedGenre(genreIds?: number[]): boolean {
  if (!genreIds) return false;
  return genreIds.some((id) => BANNED_GENRE_IDS.has(id));
}

function seededRandom(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface CastMemberEntry {
  personId: number;
  name: string;
  role: string;
  profilePath?: string;
  popularity: number;
  order: number;
  isVoice: boolean;
  episodeCount?: number;
  featured: boolean;
}

interface PersonCreditEntry {
  mediaId: string;
  title: string;
  mediaType: 'movie' | 'tv';
  year: string;
  role: string;
  isVoice: boolean;
  isAnimation: boolean;
  popularity: number;
}

export function createTmdbProvider(apiKey: string, useProxy = false): DataProvider {
  const mediaCastCache = new Map<string, CastMemberEntry[]>();
  const personCreditsCache = new Map<number, PersonCreditEntry[]>();
  const pageCache = new Map<string, MediaItem[]>();
  const recentIds: string[] = [];

  function rememberUsed(id: string) {
    recentIds.push(id);
    if (recentIds.length > 50) recentIds.shift();
  }

  async function tmdbFetch<T>(path: string, params: Record<string, string> = {}): Promise<T> {
    if (useProxy) {
      const url = new URL('/api/tmdb', window.location.origin);
      url.searchParams.set('path', path);
      for (const [k, v] of Object.entries(params)) {
        url.searchParams.set(k, v);
      }
      const res = await fetch(url.toString());
      if (!res.ok) {
        throw new Error(`TMDB proxy error ${res.status}: ${res.statusText}`);
      }
      return res.json() as Promise<T>;
    }

    const url = new URL(`${TMDB_BASE}${path}`);
    const isBearer = apiKey.trim().length > 40;
    if (!isBearer) {
      url.searchParams.set('api_key', apiKey.trim());
    }
    url.searchParams.set('language', 'en-US');
    for (const [k, v] of Object.entries(params)) {
      url.searchParams.set(k, v);
    }

    const res = await fetch(url.toString(), {
      headers: isBearer ? { Authorization: `Bearer ${apiKey.trim()}` } : undefined,
    });
    if (!res.ok) {
      throw new Error(`TMDB error ${res.status}: ${res.statusText}`);
    }
    return res.json() as Promise<T>;
  }

  async function fetchDiscoverPage(
    mediaType: 'movie' | 'tv',
    page: number,
  ): Promise<MediaItem[]> {
    const cacheKey = `${mediaType}:${page}`;
    const cached = pageCache.get(cacheKey);
    if (cached) return cached;

    const isMovie = mediaType === 'movie';
    const data = await tmdbFetch<{ results: Array<Record<string, unknown>> }>(
      isMovie ? '/discover/movie' : '/discover/tv',
      {
        sort_by: 'vote_count.desc',
        'vote_count.gte': isMovie ? '1500' : '400',
        without_genres: BANNED_GENRE_PARAM,
        with_original_language: 'en',
        page: String(page),
      },
    );

    const items: MediaItem[] = (data.results ?? []).map((raw) => {
      const id = Number(raw.id);
      const date = String((isMovie ? raw.release_date : raw.first_air_date) ?? '');
      return {
        kind: 'media',
        id: `${mediaType}:${id}`,
        tmdbId: id,
        mediaType,
        title: String((isMovie ? raw.title : raw.name) ?? ''),
        year: date ? date.slice(0, 4) : '',
        posterUrl: raw.poster_path ? `${IMG_BASE}${raw.poster_path}` : undefined,
      };
    });

    pageCache.set(cacheKey, items);
    return items;
  }

  async function pickOneAnchor(
    filter: FilterMode,
    rng: () => number,
    excludeIds: Set<string>,
  ): Promise<MediaItem> {
    // Top 35 movie pages (~700 all-time iconic films) & top 18 TV pages (~360 iconic shows)
    const MAX_MOVIE_PAGE = 35;
    const MAX_TV_PAGE = 18;

    for (let attempt = 0; attempt < 4; attempt++) {
      const mediaType: 'movie' | 'tv' =
        filter === 'movie'
          ? 'movie'
          : filter === 'tv'
            ? 'tv'
            : rng() < 0.6
              ? 'movie'
              : 'tv';
      const maxPage = mediaType === 'movie' ? MAX_MOVIE_PAGE : MAX_TV_PAGE;
      const page = 1 + Math.floor(rng() * maxPage);
      const items = await fetchDiscoverPage(mediaType, page);
      const fresh = items.filter((i) => !excludeIds.has(i.id));
      const candidates = fresh.length > 0 ? fresh : items;
      if (candidates.length > 0) {
        return candidates[Math.floor(rng() * candidates.length)];
      }
    }

    // Fallback to page 1 if a high page ever came back empty
    const fallbackType: 'movie' | 'tv' = filter === 'tv' ? 'tv' : 'movie';
    const items = await fetchDiscoverPage(fallbackType, 1);
    if (items.length === 0) {
      throw new Error('Not enough titles returned from TMDB.');
    }
    return items[Math.floor(rng() * items.length)];
  }

  async function getMediaCast(media: MediaItem): Promise<CastMemberEntry[]> {
    const cached = mediaCastCache.get(media.id);
    if (cached) return cached;

    let entries: CastMemberEntry[] = [];
    if (media.mediaType === 'movie') {
      const data = await tmdbFetch<{ cast: Array<Record<string, unknown>> }>(
        `/movie/${media.tmdbId}/credits`,
      );
      entries = (data.cast ?? [])
        .filter((c) => !isSelfCredit(String(c.character ?? '')))
        .map((c, idx) => {
          const role = String(c.character ?? '');
          return {
            personId: Number(c.id),
            name: String(c.name ?? ''),
            role,
            profilePath: typeof c.profile_path === 'string' ? c.profile_path : undefined,
            popularity: Number(c.popularity ?? 0),
            order: typeof c.order === 'number' ? c.order : idx,
            isVoice: /\bvoice\b/i.test(role),
            featured: true,
          };
        });
    } else {
      const data = await tmdbFetch<{
        cast: Array<{
          id: number;
          name: string;
          profile_path?: string | null;
          popularity?: number;
          order?: number;
          total_episode_count?: number;
          roles?: Array<{ character?: string; episode_count?: number }>;
        }>;
      }>(`/tv/${media.tmdbId}/aggregate_credits`);

      const rawCast = (data.cast ?? []).filter(
        (c) => !isSelfCredit(c.roles?.[0]?.character ?? ''),
      );
      const maxEps = rawCast.reduce(
        (max, c) => Math.max(max, c.total_episode_count ?? 1),
        1,
      );
      // Featured cast threshold scales with series length to block 1-off guest cameos
      // (e.g. Simpsons/South Park require >=10 eps; regular series >=4 eps; miniseries >=2 eps)
      const minEpisodes = maxEps >= 100 ? 10 : maxEps > 12 ? 4 : 2;

      entries = rawCast.map((c, idx) => {
        const eps = c.total_episode_count ?? c.roles?.[0]?.episode_count ?? 1;
        const order = c.order ?? idx;
        const role = c.roles?.[0]?.character ?? '';
        const featured =
          maxEps <= 12 ? eps >= minEpisodes || order < 10 : eps >= minEpisodes;
        return {
          personId: Number(c.id),
          name: String(c.name ?? ''),
          role,
          profilePath: typeof c.profile_path === 'string' ? c.profile_path : undefined,
          popularity: Number(c.popularity ?? 0),
          order,
          isVoice: /\bvoice\b/i.test(role),
          episodeCount: eps,
          featured,
        };
      });
    }

    mediaCastCache.set(media.id, entries);
    return entries;
  }

  async function getPersonCredits(personId: number): Promise<PersonCreditEntry[]> {
    const cached = personCreditsCache.get(personId);
    if (cached) return cached;

    const data = await tmdbFetch<{ cast: Array<Record<string, unknown>> }>(
      `/person/${personId}/combined_credits`,
    );

    const entries: PersonCreditEntry[] = [];
    for (const c of data.cast ?? []) {
      const mt = c.media_type === 'movie' || c.media_type === 'tv' ? c.media_type : null;
      if (!mt) continue;
      if (hasBannedGenre(c.genre_ids as number[] | undefined)) continue;
      const role = String(c.character ?? '');
      if (isSelfCredit(role)) continue;
      // Skip 1-episode TV guest spots in person credits / hints
      if (mt === 'tv' && Number(c.episode_count ?? 0) > 0 && Number(c.episode_count) < 4) {
        continue;
      }

      const id = Number(c.id);
      const date = String((mt === 'movie' ? c.release_date : c.first_air_date) ?? '');
      const genreIds = (c.genre_ids as number[] | undefined) ?? [];
      entries.push({
        mediaId: `${mt}:${id}`,
        title: String((mt === 'movie' ? c.title : c.name) ?? ''),
        mediaType: mt,
        year: date ? date.slice(0, 4) : '',
        role,
        isVoice: /\bvoice\b/i.test(role),
        isAnimation: genreIds.includes(16),
        popularity: Number(c.popularity ?? 0),
      });
    }

    entries.sort((a, b) => b.popularity - a.popularity);
    personCreditsCache.set(personId, entries);
    return entries;
  }

  return {
    mode: 'tmdb',

    async getPair(filter: FilterMode, seed?: string): Promise<[MediaItem, MediaItem]> {
      const rng = seed ? seededRandom(seed) : Math.random;
      const exclude = seed ? new Set<string>() : new Set<string>(recentIds);

      const first = await pickOneAnchor(filter, rng, exclude);
      exclude.add(first.id);
      let second = await pickOneAnchor(filter, rng, exclude);

      // Guard against identical pair
      for (let i = 0; i < 4 && second.id === first.id; i++) {
        second = await pickOneAnchor(filter, rng, exclude);
      }

      if (!seed) {
        rememberUsed(first.id);
        rememberUsed(second.id);
      }
      return [first, second];
    },

    async searchPeople(query: string): Promise<PersonItem[]> {
      if (!query.trim()) return [];
      const data = await tmdbFetch<{ results: Array<Record<string, unknown>> }>('/search/person', {
        query: query.trim(),
        include_adult: 'false',
      });
      return (data.results ?? []).slice(0, 8).map((p) => {
        const kf = Array.isArray(p.known_for)
          ? (p.known_for as Array<Record<string, unknown>>)
              .map((k) => String(k.title ?? k.name ?? ''))
              .filter(Boolean)
              .slice(0, 2)
              .join(', ')
          : undefined;
        return {
          kind: 'person',
          id: `person:${Number(p.id)}`,
          tmdbId: Number(p.id),
          name: String(p.name ?? ''),
          knownFor: kf,
          profileUrl: p.profile_path ? `${IMG_BASE}${p.profile_path}` : undefined,
        };
      });
    },

    async searchRolesInMedia(media: MediaItem, query: string): Promise<PersonItem[]> {
      const q = query.trim().toLowerCase();
      if (!q) return [];
      const cast = await getMediaCast(media);
      const matches: PersonItem[] = [];
      for (const c of cast) {
        if (!c.featured || !c.role) continue;
        if (c.role.toLowerCase().includes(q)) {
          matches.push({
            kind: 'person',
            id: `person:${c.personId}`,
            tmdbId: c.personId,
            name: c.name,
            profileUrl: c.profilePath ? `${IMG_BASE}${c.profilePath}` : undefined,
            matchedCharacter: c.role,
          });
        }
        if (matches.length >= 8) break;
      }
      return matches;
    },

    async searchMedia(query: string): Promise<MediaItem[]> {
      if (!query.trim()) return [];
      const data = await tmdbFetch<{ results: Array<Record<string, unknown>> }>('/search/multi', {
        query: query.trim(),
        include_adult: 'false',
      });
      const items: MediaItem[] = [];
      for (const r of data.results ?? []) {
        const mt = r.media_type === 'movie' || r.media_type === 'tv' ? r.media_type : null;
        if (!mt) continue;
        if (hasBannedGenre(r.genre_ids as number[] | undefined)) continue;
        const id = Number(r.id);
        const date = String((mt === 'movie' ? r.release_date : r.first_air_date) ?? '');
        items.push({
          kind: 'media',
          id: `${mt}:${id}`,
          tmdbId: id,
          mediaType: mt,
          title: String((mt === 'movie' ? r.title : r.name) ?? ''),
          year: date ? date.slice(0, 4) : '',
          posterUrl: r.poster_path ? `${IMG_BASE}${r.poster_path}` : undefined,
        });
        if (items.length >= 8) break;
      }
      return items;
    },

    async checkConnection(a: ChainNode, b: ChainNode): Promise<ConnectionCheckResult> {
      if (a.kind === b.kind) return { connected: false };
      const media: MediaItem = a.kind === 'media' ? a : (b as MediaItem);
      const person: PersonItem = a.kind === 'person' ? a : (b as PersonItem);

      const cast = await getMediaCast(media);
      const match = cast.find((c) => c.personId === person.tmdbId);
      if (match) {
        if (!match.featured) {
          const epText = match.episodeCount
            ? ` (${match.episodeCount} ${match.episodeCount === 1 ? 'ep' : 'eps'})`
            : '';
          return {
            connected: false,
            reason: `${person.name} was only a guest spot on ${media.title}${epText} — featured cast only!`,
          };
        }
        return { connected: true, role: match.role || undefined };
      }

      // Only use combined_credits fallback for movies; TV enforces featured-cast check above
      if (media.mediaType === 'movie') {
        const credits = await getPersonCredits(person.tmdbId);
        const creditMatch = credits.find((c) => c.mediaId === media.id);
        if (creditMatch) {
          return { connected: true, role: creditMatch.role || undefined };
        }
      }

      return { connected: false };
    },

    async getHints(node: ChainNode, excludeIds: Set<string>): Promise<HintSuggestion[]> {
      if (node.kind === 'media') {
        const cast = await getMediaCast(node);
        return cast
          .filter((c) => c.featured && !excludeIds.has(`person:${c.personId}`))
          .slice(0, 3)
          .map((c) => ({ label: c.name, sublabel: c.role || undefined }));
      } else {
        const credits = await getPersonCredits(node.tmdbId);
        return credits
          .filter((c) => !excludeIds.has(c.mediaId))
          .slice(0, 3)
          .map((c) => ({
            label: c.title,
            sublabel: `${c.mediaType === 'tv' ? 'TV' : 'Film'}${c.year ? ` · ${c.year}` : ''}`,
          }));
      }
    },

    async findBotPath(start: MediaItem, end: MediaItem): Promise<ChainStep[] | null> {
      const [startCast, endCast] = await Promise.all([getMediaCast(start), getMediaCast(end)]);
      const startFeatured = startCast.filter((c) => c.featured);
      const endFeatured = endCast.filter((c) => c.featured);

      const actorRecognizability = (c: CastMemberEntry) => {
        const billingBoost = Math.max(0, 15 - c.order) * 2.5;
        const voicePenalty = c.isVoice ? 0.25 : 1;
        return (c.popularity + billingBoost) * voicePenalty;
      };

      // Wave 1: Direct 1-hop shared actor — pick the most recognizable, live-action-preferred star
      const endByPerson = new Map(endFeatured.map((c) => [c.personId, c]));
      let bestDirect: { s: CastMemberEntry; e: CastMemberEntry; score: number } | null = null;
      for (const s of startFeatured) {
        const match = endByPerson.get(s.personId);
        if (!match) continue;
        const score = actorRecognizability(s) + actorRecognizability(match);
        if (!bestDirect || score > bestDirect.score) {
          bestDirect = { s, e: match, score };
        }
      }
      if (bestDirect) {
        const { s, e } = bestDirect;
        const personNode: PersonItem = {
          kind: 'person',
          id: `person:${s.personId}`,
          tmdbId: s.personId,
          name: s.name,
          profileUrl: s.profilePath ? `${IMG_BASE}${s.profilePath}` : undefined,
        };
        return [
          { node: start },
          { node: personNode, role: s.role || undefined },
          { node: end, role: e.role || undefined },
        ];
      }

      // Wave 2: 3-hop meet-in-the-middle across top 18 most recognizable leads from each side
      const topStart = [...startFeatured]
        .sort((a, b) => actorRecognizability(b) - actorRecognizability(a))
        .slice(0, 18);
      const topEnd = [...endFeatured]
        .sort((a, b) => actorRecognizability(b) - actorRecognizability(a))
        .slice(0, 18);

      const [startCreditResults, endCreditResults] = await Promise.all([
        Promise.allSettled(topStart.map((a) => getPersonCredits(a.personId))),
        Promise.allSettled(topEnd.map((a) => getPersonCredits(a.personId))),
      ]);

      // Map bridge mediaId -> best { actor, credit, actorScore } from each side
      const startBridgeMap = new Map<
        string,
        { actor: CastMemberEntry; credit: PersonCreditEntry; actorScore: number }
      >();
      const endBridgeMap = new Map<
        string,
        { actor: CastMemberEntry; credit: PersonCreditEntry; actorScore: number }
      >();

      topStart.forEach((actor, idx) => {
        const res = startCreditResults[idx];
        if (res.status !== 'fulfilled') return;
        const aScore = actorRecognizability(actor);
        for (const credit of res.value) {
          if (credit.mediaId === start.id || credit.mediaId === end.id) continue;
          const creditScore = aScore * (credit.isVoice ? 0.25 : 1);
          const existing = startBridgeMap.get(credit.mediaId);
          if (!existing || creditScore > existing.actorScore) {
            startBridgeMap.set(credit.mediaId, { actor, credit, actorScore: creditScore });
          }
        }
      });

      let bestBridge: {
        startActor: CastMemberEntry;
        startCredit: PersonCreditEntry;
        endActor: CastMemberEntry;
        endCredit: PersonCreditEntry;
        score: number;
      } | null = null;

      topEnd.forEach((endActor, idx) => {
        const res = endCreditResults[idx];
        if (res.status !== 'fulfilled') return;
        const endActorScore = actorRecognizability(endActor);
        for (const endCredit of res.value) {
          if (endCredit.mediaId === start.id || endCredit.mediaId === end.id) continue;

          const endCreditScore = endActorScore * (endCredit.isVoice ? 0.25 : 1);
          const existingEnd = endBridgeMap.get(endCredit.mediaId);
          if (!existingEnd || endCreditScore > existingEnd.actorScore) {
            endBridgeMap.set(endCredit.mediaId, {
              actor: endActor,
              credit: endCredit,
              actorScore: endCreditScore,
            });
          }

          const hit = startBridgeMap.get(endCredit.mediaId);
          if (!hit) continue;
          if (hit.actor.personId === endActor.personId) continue;

          // Score balances recognizable actors + mainstream bridge title, penalizing voice/animation detours
          const anyVoice =
            hit.actor.isVoice ||
            endActor.isVoice ||
            hit.credit.isVoice ||
            endCredit.isVoice;
          const voiceMult = anyVoice ? 0.22 : 1;
          const animMult = endCredit.isAnimation ? 0.4 : 1;
          const bridgePop = Math.min(endCredit.popularity, 120);
          const score = (hit.actorScore + endActorScore + bridgePop * 0.8) * voiceMult * animMult;

          if (!bestBridge || score > bestBridge.score) {
            bestBridge = {
              startActor: hit.actor,
              startCredit: hit.credit,
              endActor,
              endCredit,
              score,
            };
          }
        }
      });

      const makeMediaNode = (c: PersonCreditEntry): MediaItem => ({
        kind: 'media',
        id: c.mediaId,
        tmdbId: Number(c.mediaId.split(':')[1] ?? 0),
        mediaType: c.mediaType,
        title: c.title,
        year: c.year,
      });

      const makePersonNode = (a: CastMemberEntry): PersonItem => ({
        kind: 'person',
        id: `person:${a.personId}`,
        tmdbId: a.personId,
        name: a.name,
        profileUrl: a.profilePath ? `${IMG_BASE}${a.profilePath}` : undefined,
      });

      if (bestBridge) {
        const b: {
          startActor: CastMemberEntry;
          startCredit: PersonCreditEntry;
          endActor: CastMemberEntry;
          endCredit: PersonCreditEntry;
        } = bestBridge;

        return [
          { node: start },
          { node: makePersonNode(b.startActor), role: b.startActor.role || undefined },
          { node: makeMediaNode(b.startCredit), role: b.startCredit.role || undefined },
          { node: makePersonNode(b.endActor), role: b.endCredit.role || undefined },
          { node: end, role: b.endActor.role || undefined },
        ];
      }

      // Wave 3: 5-hop fallback — expand top 8 mainstream bridge titles from each side and find a shared actor
      const rankBridge = (entry: { credit: PersonCreditEntry; actorScore: number }) =>
        (Math.min(entry.credit.popularity, 120) + entry.actorScore * 0.5) *
        (entry.credit.isAnimation ? 0.35 : 1) *
        (entry.credit.isVoice ? 0.3 : 1);

      const topStartBridges = Array.from(startBridgeMap.values())
        .sort((a, b) => rankBridge(b) - rankBridge(a))
        .slice(0, 8);
      const topEndBridges = Array.from(endBridgeMap.values())
        .sort((a, b) => rankBridge(b) - rankBridge(a))
        .slice(0, 8);

      const [startBridgeCasts, endBridgeCasts] = await Promise.all([
        Promise.allSettled(topStartBridges.map((b) => getMediaCast(makeMediaNode(b.credit)))),
        Promise.allSettled(topEndBridges.map((b) => getMediaCast(makeMediaNode(b.credit)))),
      ]);

      // Map middle personId -> best start-side 2-step chain
      const midPersonMap = new Map<
        number,
        {
          startBridge: (typeof topStartBridges)[number];
          midCast: CastMemberEntry;
          score: number;
        }
      >();

      topStartBridges.forEach((sb, idx) => {
        const res = startBridgeCasts[idx];
        if (res.status !== 'fulfilled') return;
        for (const c of res.value) {
          if (!c.featured || c.personId === sb.actor.personId) continue;
          const s = actorRecognizability(c) + sb.actorScore * 0.4;
          const existing = midPersonMap.get(c.personId);
          if (!existing || s > existing.score) {
            midPersonMap.set(c.personId, { startBridge: sb, midCast: c, score: s });
          }
        }
      });

      let bestFiveHop: {
        sb: (typeof topStartBridges)[number];
        midStartCast: CastMemberEntry;
        midEndCast: CastMemberEntry;
        eb: (typeof topEndBridges)[number];
        score: number;
      } | null = null;

      topEndBridges.forEach((eb, idx) => {
        const res = endBridgeCasts[idx];
        if (res.status !== 'fulfilled') return;
        for (const c of res.value) {
          if (!c.featured || c.personId === eb.actor.personId) continue;
          const hit = midPersonMap.get(c.personId);
          if (!hit) continue;
          if (hit.startBridge.credit.mediaId === eb.credit.mediaId) continue;
          if (hit.startBridge.actor.personId === eb.actor.personId) continue;

          const anyVoice =
            hit.midCast.isVoice ||
            c.isVoice ||
            hit.startBridge.actor.isVoice ||
            eb.actor.isVoice;
          const score =
            (hit.score + actorRecognizability(c) + eb.actorScore * 0.4) *
            (anyVoice ? 0.25 : 1);

          if (!bestFiveHop || score > bestFiveHop.score) {
            bestFiveHop = {
              sb: hit.startBridge,
              midStartCast: hit.midCast,
              midEndCast: c,
              eb,
              score,
            };
          }
        }
      });

      if (!bestFiveHop) return null;

      const f: {
        sb: (typeof topStartBridges)[number];
        midStartCast: CastMemberEntry;
        midEndCast: CastMemberEntry;
        eb: (typeof topEndBridges)[number];
      } = bestFiveHop;

      return [
        { node: start },
        { node: makePersonNode(f.sb.actor), role: f.sb.actor.role || undefined },
        { node: makeMediaNode(f.sb.credit), role: f.sb.credit.role || undefined },
        { node: makePersonNode(f.midStartCast), role: f.midStartCast.role || undefined },
        { node: makeMediaNode(f.eb.credit), role: f.midEndCast.role || undefined },
        { node: makePersonNode(f.eb.actor), role: f.eb.credit.role || undefined },
        { node: end, role: f.eb.actor.role || undefined },
      ];
    },
  };
}
