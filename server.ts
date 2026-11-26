import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';
import {Readable} from 'node:stream';
import {fileURLToPath} from 'node:url';
import express from 'express';
import type {Request, Response} from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const COUNTRY_CODE_MAP: Record<string, string> = {
  DO: 'República Dominicana',
  CR: 'Costa Rica',
  US: 'Estados Unidos',
  PR: 'Puerto Rico',
  CL: 'Chile',
  CO: 'Colombia',
  MX: 'México',
  HN: 'Honduras',
  GT: 'Guatemala',
  PE: 'Perú',
  AR: 'Argentina',
  ES: 'España',
  BR: 'Brasil',
  VE: 'Venezuela',
  EC: 'Ecuador',
  PA: 'Panamá',
  CA: 'Canadá',
  SV: 'El Salvador',
  NI: 'Nicaragua',
  PY: 'Paraguay',
  UY: 'Uruguay',
  BO: 'Bolivia',
  UK: 'Reino Unido',
  GB: 'Reino Unido',
  FR: 'Francia',
  DE: 'Alemania',
  IT: 'Italia',
  PT: 'Portugal',
  IL: 'Israel',
  TR: 'Turquía',
  JP: 'Japón',
  KR: 'Corea del Sur',
  AU: 'Australia',
  IN: 'India',
  NL: 'Países Bajos',
  BE: 'Bélgica',
  CH: 'Suiza',
  AT: 'Austria',
  PL: 'Polonia',
  RO: 'Rumania',
  GR: 'Grecia',
  RU: 'Rusia',
  UA: 'Ucrania',
  AE: 'Emiratos Árabes',
  SA: 'Arabia Saudita',
  QA: 'Catar',
  EG: 'Egipto',
  ZA: 'Sudáfrica',
};

function isPrivateIp(ip: string): boolean {
  const normalized = ip.replace(/^::ffff:/i, '');
  if (net.isIPv4(normalized)) {
    const parts = normalized.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(normalized)) {
    const lower = normalized.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80')) return true;
    return false;
  }
  return true;
}

async function validateExternalUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Protocolo no permitido');
  }
  const hostname = parsed.hostname.toLowerCase();
  if (
    hostname === 'localhost' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.localhost')
  ) {
    throw new Error('Host no permitido');
  }

  if (net.isIP(hostname)) {
    if (isPrivateIp(hostname)) {
      throw new Error('Dirección IP privada bloqueada');
    }
    return parsed;
  }

  const records = await dns.lookup(hostname, {all: true});
  if (!records.length || records.some((r) => isPrivateIp(r.address))) {
    throw new Error('Destino resuelto a red privada');
  }
  return parsed;
}

function buildProxyUrl(targetUrl: string, referer?: string): string {
  const params = new URLSearchParams();
  params.set('url', targetUrl);
  if (referer) {
    params.set('ref', referer);
  }
  return `/api/hls?${params.toString()}`;
}

function rewritePlaylist(content: string, baseUrl: string, referer?: string): string {
  const lines = content.split(/\r?\n/);
  return lines
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (trimmed.startsWith('#')) {
        return line.replace(/URI="([^"]+)"/g, (_match, uri: string) => {
          try {
            const resolved = new URL(uri, baseUrl).toString();
            return `URI="${buildProxyUrl(resolved, referer)}"`;
          } catch {
            return `URI="${uri}"`;
          }
        });
      }
      try {
        const resolved = new URL(trimmed, baseUrl).toString();
        return buildProxyUrl(resolved, referer);
      } catch {
        return line;
      }
    })
    .join('\n');
}

interface ParsedM3UChannel {
  id: string;
  name: string;
  url: string;
  logo?: string;
  country: string;
  category: 'religioso' | 'dominicano' | 'noticias' | 'deportes' | 'cultura';
  source: 'do-m3u' | 'sports-m3u' | 'religiosos-m3u';
  referer?: string;
}

function parseM3UCl(
  text: string,
  source: 'do-m3u' | 'religiosos-m3u',
  defaultCountry: string
): ParsedM3UChannel[] {
  const lines = text.split(/\r?\n/);
  const results: ParsedM3UChannel[] = [];
  let currentRawName = '';
  let currentTvgId = '';
  let currentLogoUrl: string | undefined;
  let currentReferer: string | undefined;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF:')) {
      currentReferer = undefined;
      currentLogoUrl = undefined;
      const idMatch = line.match(/tvg-id="([^"]*)"/i);
      const logoMatch = line.match(/tvg-logo="([^"]*)"/i);
      const refMatch = line.match(/http-referrer="([^"]*)"/i);
      const commaIdx = line.lastIndexOf(',');
      currentTvgId = idMatch?.[1]?.trim() || '';
      if (logoMatch?.[1] && /^https?:\/\//i.test(logoMatch[1].trim())) {
        currentLogoUrl = logoMatch[1].trim();
      }
      currentRawName = commaIdx >= 0 ? line.slice(commaIdx + 1).trim() : '';
      if (refMatch?.[1]) {
        currentReferer = refMatch[1].trim();
      }
    } else if (line.startsWith('#EXTVLCOPT:http-referrer=')) {
      currentReferer = line.slice('#EXTVLCOPT:http-referrer='.length).trim();
    } else if (!line.startsWith('#') && /^https?:\/\//i.test(line)) {
      if (currentRawName) {
        // Parse "Channel Name | DO" format used by m3u.cl
        const pipeParts = currentRawName.split('|').map((s) => s.trim());
        const baseName = pipeParts[0]
          .replace(/✪/g, '')
          .replace(/\s*\(\d+p\)/gi, '')
          .replace(/\s*\[[^\]]*\]/g, '')
          .replace(/\s+/g, ' ')
          .trim();

        const code = (pipeParts[1] || '').toUpperCase();
        const country = COUNTRY_CODE_MAP[code] || defaultCountry;

        // Skip generic m3u.cl promo banner entry "Rewind" if it appears
        const isPromoEntry = /^rewind$/i.test(baseName);

        if (baseName && !isPromoEntry) {
          const slug = baseName
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '');

          const isReligious =
            source === 'religiosos-m3u' ||
            /relig|crist|enlace|dios|iglesia|maría|maria|jesus|jesús|cielo|fe\b|vida|adoraci|ewtn|gospel|bendici|evangel/i.test(
              baseName
            );
          const isNews = /notic|cdn|rnn|news/i.test(baseName);

          results.push({
            id: `${source}-${currentTvgId || slug}-${results.length}`,
            name: baseName,
            url: line,
            logo: currentLogoUrl,
            country,
            category: isReligious ? 'religioso' : isNews ? 'noticias' : 'dominicano',
            source,
            referer: currentReferer,
          });
        }
      }
      currentRawName = '';
      currentTvgId = '';
      currentLogoUrl = undefined;
      currentReferer = undefined;
    }
  }
  return results;
}

function extractPlaylistUrls(text: string): Set<string> {
  const urls = new Set<string>();
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line && !line.startsWith('#') && /^https?:\/\//i.test(line)) {
      urls.add(line.toLowerCase());
    }
  }
  return urls;
}

function parseIptvOrgSports(
  text: string,
  spaUrls: Set<string>,
  engUrls: Set<string>
): ParsedM3UChannel[] {
  const lines = text.split(/\r?\n/);
  const spanishResults: ParsedM3UChannel[] = [];
  const englishResults: ParsedM3UChannel[] = [];
  let currentRawName = '';
  let currentTvgId = '';
  let currentLogoUrl: string | undefined;
  let currentReferer: string | undefined;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF:')) {
      currentReferer = undefined;
      currentLogoUrl = undefined;
      const idMatch = line.match(/tvg-id="([^"]*)"/i);
      const logoMatch = line.match(/tvg-logo="([^"]*)"/i);
      const refMatch = line.match(/http-referrer="([^"]*)"/i);
      const commaIdx = line.lastIndexOf(',');
      currentTvgId = idMatch?.[1]?.trim() || '';
      if (logoMatch?.[1] && /^https?:\/\//i.test(logoMatch[1].trim())) {
        currentLogoUrl = logoMatch[1].trim();
      }
      currentRawName = commaIdx >= 0 ? line.slice(commaIdx + 1).trim() : '';
      if (refMatch?.[1]) {
        currentReferer = refMatch[1].trim();
      }
    } else if (line.startsWith('#EXTVLCOPT:http-referrer=')) {
      currentReferer = line.slice('#EXTVLCOPT:http-referrer='.length).trim();
    } else if (!line.startsWith('#') && /^https?:\/\//i.test(line)) {
      // Skip MPEG-DASH (.mpd) manifests since HLS player handles HLS streams
      const isDashOnly = /\.mpd(\?|$)/i.test(line);
      const urlKey = line.toLowerCase();
      const isSpanish = spaUrls.has(urlKey);
      const isEnglish = engUrls.has(urlKey);

      // Keep ONLY Spanish and English sports channels
      if (currentRawName && !isDashOnly && (isSpanish || isEnglish)) {
        const cleanName = currentRawName
          .replace(/\s*\(\d+p\)/gi, '')
          .replace(/\s*\[[^\]]*\]/g, '')
          .replace(/\s+/g, ' ')
          .trim();

        const countryMatch = currentTvgId.match(/\.([a-z]{2})(?:@|$)/i);
        const code = (countryMatch?.[1] || '').toUpperCase();
        const country = COUNTRY_CODE_MAP[code] || (isSpanish ? 'Deportes en Español' : 'Deportes en Inglés');

        if (cleanName) {
          const slug = cleanName
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '');

          const targetArr = isSpanish ? spanishResults : englishResults;
          targetArr.push({
            id: `sports-m3u-${slug || 'ch'}-${spanishResults.length + englishResults.length}`,
            name: cleanName,
            url: line,
            logo: currentLogoUrl,
            country,
            category: 'deportes',
            source: 'sports-m3u',
            referer: currentReferer,
          });
        }
      }
      currentRawName = '';
      currentTvgId = '';
      currentLogoUrl = undefined;
      currentReferer = undefined;
    }
  }
  return [...spanishResults, ...englishResults];
}

// Simple in-memory cache (10 minutes) so Onn TV Box launches instantaneously
let cachedPlaylistResponse: {
  fetchedAt: number;
  updatedAt: string;
  channels: ParsedM3UChannel[];
} | null = null;
const CACHE_TTL_MS = 10 * 60 * 1000;

async function fetchM3UClPlaylists(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && cachedPlaylistResponse && now - cachedPlaylistResponse.fetchedAt < CACHE_TTL_MS) {
    return cachedPlaylistResponse;
  }

  const fetchHeaders = {
    'User-Agent':
      'Mozilla/5.0 (Linux; Android 13; onn. 4K Streaming Box) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    Accept: '*/*',
  };

  const [doRes, sportsRes, spaRes, engRes, relRes] = await Promise.all([
    fetch('https://www.m3u.cl/lista/DO.m3u', {
      headers: fetchHeaders,
      signal: AbortSignal.timeout(14000),
    }),
    fetch('https://iptv-org.github.io/iptv/categories/sports.m3u', {
      headers: fetchHeaders,
      signal: AbortSignal.timeout(14000),
    }),
    fetch('https://iptv-org.github.io/iptv/languages/spa.m3u', {
      headers: fetchHeaders,
      signal: AbortSignal.timeout(14000),
    }),
    fetch('https://iptv-org.github.io/iptv/languages/eng.m3u', {
      headers: fetchHeaders,
      signal: AbortSignal.timeout(14000),
    }),
    fetch('https://www.m3u.cl/lista/religiosos.m3u', {
      headers: fetchHeaders,
      signal: AbortSignal.timeout(14000),
    }),
  ]);

  const doText = doRes.ok ? await doRes.text() : '';
  const sportsText = sportsRes.ok ? await sportsRes.text() : '';
  const spaText = spaRes.ok ? await spaRes.text() : '';
  const engText = engRes.ok ? await engRes.text() : '';
  const relText = relRes.ok ? await relRes.text() : '';

  const spaUrls = extractPlaylistUrls(spaText);
  const engUrls = extractPlaylistUrls(engText);

  const doChannels = parseM3UCl(doText, 'do-m3u', 'República Dominicana');
  const sportsChannels = parseIptvOrgSports(sportsText, spaUrls, engUrls);
  const relChannels = parseM3UCl(relText, 'religiosos-m3u', 'Internacional');

  // Deduplicate by stream URL while ordering: Dominican -> Sports (ES & EN) -> Religious
  const seenUrls = new Set<string>();
  const combined: ParsedM3UChannel[] = [];

  for (const ch of [...doChannels, ...sportsChannels, ...relChannels]) {
    const key = ch.url.trim().toLowerCase();
    if (!seenUrls.has(key)) {
      seenUrls.add(key);
      combined.push(ch);
    }
  }

  cachedPlaylistResponse = {
    fetchedAt: now,
    updatedAt: new Date(now).toISOString(),
    channels: combined,
  };
  return cachedPlaylistResponse;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ok: true});
  });

  app.get('/api/hls', async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const rawRef = typeof req.query.ref === 'string' ? req.query.ref : '';

    if (!rawUrl || rawUrl.length > 2048) {
      res.status(400).json({error: 'URL inválida'});
      return;
    }

    try {
      const targetUrl = await validateExternalUrl(rawUrl);
      let validatedRef: string | undefined;
      if (rawRef) {
        const refParsed = new URL(rawRef);
        if (refParsed.protocol === 'http:' || refParsed.protocol === 'https:') {
          validatedRef = refParsed.toString();
        }
      }

      const headers: Record<string, string> = {
        'User-Agent':
          'Mozilla/5.0 (Linux; Android 13; onn. 4K Streaming Box) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Accept: '*/*',
      };
      if (validatedRef) {
        headers.Referer = validatedRef;
        try {
          headers.Origin = new URL(validatedRef).origin;
        } catch {
          // ignore invalid origin
        }
      }

      const upstream = await fetch(targetUrl.toString(), {
        headers,
        redirect: 'follow',
        signal: AbortSignal.timeout(12000),
      });

      if (!upstream.ok) {
        res.status(upstream.status).json({error: `Señal no disponible (${upstream.status})`});
        return;
      }

      const finalUrl = upstream.url || targetUrl.toString();
      const contentType = (upstream.headers.get('content-type') || '').toLowerCase();
      const pathname = new URL(finalUrl).pathname.toLowerCase();
      const isPlaylist =
        contentType.includes('mpegurl') ||
        contentType.includes('x-mpegurl') ||
        pathname.endsWith('.m3u8') ||
        pathname.endsWith('.m3u');

      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'no-store');

      if (isPlaylist) {
        const playlistText = await upstream.text();
        if (!playlistText.trim().startsWith('#EXTM3U')) {
          res.status(502).json({error: 'La señal no devolvió un flujo de video válido'});
          return;
        }
        const rewritten = rewritePlaylist(playlistText, finalUrl, validatedRef);
        res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
        res.send(rewritten);
        return;
      }

      res.setHeader('Content-Type', contentType || 'video/mp2t');
      if (upstream.body) {
        const nodeStream = Readable.fromWeb(
          upstream.body as unknown as import('node:stream/web').ReadableStream
        );
        nodeStream.on('error', () => {
          if (!res.headersSent) {
            res.status(502).end();
          } else {
            res.end();
          }
        });
        nodeStream.pipe(res);
      } else {
        const buf = Buffer.from(await upstream.arrayBuffer());
        res.send(buf);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al conectar con la transmisión';
      if (!res.headersSent) {
        res.status(502).json({error: message});
      }
    }
  });

  app.get('/api/channels/sync', async (req: Request, res: Response) => {
    try {
      const force = req.query.force === '1';
      const data = await fetchM3UClPlaylists(force);
      res.json({
        updatedAt: data.updatedAt,
        channels: data.channels,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'No se pudo actualizar la lista';
      res.status(502).json({error: message});
    }
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true, hmr: false, ws: false},
      appType: 'spa',
    });

    // Serve a clean no-WebSocket @vite/client shim when HMR is disabled
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    decline: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TV Fácil escuchando en http://0.0.0.0:${PORT}`);
  });
}

startServer();
