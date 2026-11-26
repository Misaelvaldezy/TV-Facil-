import type {Channel} from '../types/channel';

export const DEFAULT_CHANNELS: Channel[] = [
  {
    id: 'enlace-cr',
    number: '1',
    name: 'Enlace TV',
    country: 'Costa Rica',
    category: 'religioso',
    description: 'Señal oficial de Enlace en vivo desde Costa Rica',
    logo: 'https://cdn.m3u.cl/logo/1411_Enlace.png',
    streamUrl: 'https://livecdnusa.enlace.plus/enlace/master.m3u8',
    referer: 'https://componentes.enlace.org/',
    backupUrls: ['http://45.5.117.57:8999/play/a01c/index.m3u8'],
    badgeColor: '#0369A1',
    featured: true,
    source: 'default',
  },
  {
    id: 'color-vision-9',
    number: '2',
    name: 'Color Visión (Canal 9)',
    country: 'República Dominicana',
    category: 'dominicano',
    description: 'Variedades, noticias y programas en vivo',
    logo: 'https://i.imgur.com/rkgWToA.jpg',
    streamUrl: 'https://cdn4.wind.do/streams/colorvision/colorvision_master.m3u8',
    badgeColor: '#B91C1C',
    featured: true,
    source: 'default',
  },
  {
    id: 'telemicro-5',
    number: '3',
    name: 'Telemicro (Canal 5)',
    country: 'República Dominicana',
    category: 'dominicano',
    description: 'Entretenimiento, noticias y humor dominicano',
    logo: 'https://i.imgur.com/WhgySAk.png',
    streamUrl: 'https://live2.telemicro.com.do/live/55/playlist.m3u8',
    backupUrls: ['https://cdn4.wind.do/streams/telemicro/telemicro_1080.m3u8'],
    referer: 'https://telemicro.com.do/players/5tv/index_pc.php',
    badgeColor: '#1D4ED8',
    featured: true,
    source: 'default',
  },
  {
    id: 'telesistema-11',
    number: '4',
    name: 'Telesistema (Canal 11)',
    country: 'República Dominicana',
    category: 'dominicano',
    description: 'Telenoticias, novelas y entretenimiento',
    logo: 'https://cdn.m3u.cl/logo/750_Telesistema.jpg',
    streamUrl: 'https://cdn4.wind.do/streams/telesistema/telesistema_master.m3u8',
    badgeColor: '#1E3A8A',
    featured: true,
    source: 'default',
  },
  {
    id: 'cdn-37',
    number: '5',
    name: 'CDN 37 Noticias',
    country: 'República Dominicana',
    category: 'noticias',
    description: 'Noticias de República Dominicana 24 horas',
    logo: 'https://i.imgur.com/eQyjIgf.png',
    streamUrl: 'https://cdn4.wind.do/streams/cdn37/cdn37_master.m3u8',
    backupUrls: ['http://187.245.231.226:8000/play/a0ss/index.m3u8'],
    badgeColor: '#991B1B',
    source: 'default',
  },
  {
    id: 'cdn-deportes',
    number: '6',
    name: 'CDN Deportes',
    country: 'República Dominicana',
    category: 'deportes',
    description: 'Deportes dominicanos, béisbol y transmisiones en vivo',
    logo: 'https://i.imgur.com/yU5LqTL.png',
    streamUrl: 'https://hls.tvabierta.net/hls/036.m3u8',
    badgeColor: '#15803D',
    featured: true,
    source: 'default',
  },
  {
    id: 'canal-4-rd',
    number: '7',
    name: 'Canal 4 RD (RTVD)',
    country: 'República Dominicana',
    category: 'dominicano',
    description: 'Televisión pública dominicana',
    logo: 'https://cdn.m3u.cl/logo/714_Canal_4_RD.png',
    streamUrl: 'https://cdn.protvradiostream.com/canal4rd-1/ngrp:canal4rd-1_all/playlist.m3u8',
    badgeColor: '#1E40AF',
    source: 'default',
  },
  {
    id: 'antena-7',
    number: '8',
    name: 'Antena 7',
    country: 'República Dominicana',
    category: 'dominicano',
    description: 'Noticias SIN y programación familiar',
    logo: 'https://i.imgur.com/zKWFgeQ.png',
    streamUrl: 'https://hls.tvabierta.net/hls/007.m3u8',
    badgeColor: '#0F766E',
    source: 'default',
  },
  {
    id: 'tele-antillas-2',
    number: '9',
    name: 'Tele Antillas (Canal 2)',
    country: 'República Dominicana',
    category: 'dominicano',
    description: 'Noticias, opinión y entretenimiento',
    logo: 'https://cdn.m3u.cl/logo/738_Teleantillas.jpg',
    streamUrl: 'https://hls.tvabierta.net/hls/010.m3u8',
    badgeColor: '#155E75',
    source: 'default',
  },
  {
    id: 'digital-15',
    number: '10',
    name: 'Digital 15',
    country: 'República Dominicana',
    category: 'dominicano',
    description: 'Programas en vivo, música y variedades',
    logo: 'https://i.imgur.com/v3mkmZa.png',
    streamUrl: 'https://live2.telemicro.com.do/live/digital15cast_1080p/playlist.m3u8',
    referer: 'https://telemicro.com.do/players/15tv/index_pc.php',
    badgeColor: '#4338CA',
    source: 'default',
  },
  {
    id: 'telecentro-13',
    number: '11',
    name: 'Telecentro (Canal 13)',
    country: 'República Dominicana',
    category: 'dominicano',
    description: 'Entretenimiento y programación nacional',
    logo: 'https://cdn.m3u.cl/logo/741_Telecentro.png',
    streamUrl: 'https://live2.telemicro.com.do/live/telecentrocast_1080p/playlist.m3u8',
    referer: 'https://telemicro.com.do/players/13tv/index_pc.php',
    badgeColor: '#047857',
    source: 'default',
  },
  {
    id: 'teleuniverso-29',
    number: '12',
    name: 'Teleuniverso (Canal 29)',
    country: 'República Dominicana',
    category: 'dominicano',
    description: 'Desde Santiago para todo el Cibao',
    logo: 'https://cdn.m3u.cl/logo/752_Teleuniverso_Canal_29.png',
    streamUrl: 'https://hls.tvabierta.net/hls/029.m3u8',
    badgeColor: '#1D4ED8',
    source: 'default',
  },
  {
    id: 'coral-39',
    number: '13',
    name: 'Coral 39',
    country: 'República Dominicana',
    category: 'deportes',
    description: 'Béisbol invernal, deportes y variedades',
    logo: 'https://i.imgur.com/k6cv9A9.png',
    streamUrl: 'https://hls.tvabierta.net/hls/039.m3u8',
    badgeColor: '#0E7490',
    source: 'default',
  },
  {
    id: 'super-canal-33',
    number: '14',
    name: 'Super Canal 33',
    country: 'República Dominicana',
    category: 'dominicano',
    description: 'Señal dominicana y diáspora',
    logo: 'https://i.imgur.com/AZBamNi.png',
    streamUrl: 'https://cnn.hostlagarto.com/supercanalhd/playlist.m3u8',
    badgeColor: '#B45309',
    source: 'default',
  },
  {
    id: 'rnn-27',
    number: '15',
    name: 'RNN Canal 27',
    country: 'República Dominicana',
    category: 'noticias',
    description: 'Red Nacional de Noticias',
    logo: 'https://cdn.m3u.cl/logo/734_RNN.png',
    streamUrl: 'https://2-fss-2.streamhoster.com/pl_138/206532-6829902-1/playlist.m3u8',
    badgeColor: '#334155',
    source: 'default',
  },
  {
    id: 'colimdo-tv',
    number: '16',
    name: 'Colimdo TV Deportes',
    country: 'República Dominicana',
    category: 'deportes',
    description: 'Canal oficial del Comité Olímpico Dominicano',
    logo: 'https://i.imgur.com/ZeUgLCa.png',
    streamUrl: 'https://cnn.livestreaminggroup.info:3132/live/colimdotvlive.m3u8',
    badgeColor: '#166534',
    source: 'default',
  },
  {
    id: 'mlb-beisbol',
    number: '17',
    name: 'MLB Béisbol',
    country: 'Estados Unidos',
    category: 'deportes',
    description: 'Béisbol de Grandes Ligas y resúmenes 24 horas',
    logo: 'https://i.imgur.com/ym3su2J.png',
    streamUrl: 'https://jmp2.uk/plu-5e66968a70f34c0007d050be.m3u8',
    badgeColor: '#1E3A8A',
    source: 'default',
  },
  {
    id: 'tyc-sports',
    number: '18',
    name: 'TyC Sports',
    country: 'Argentina',
    category: 'deportes',
    description: 'Deportes en español las 24 horas',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/54/TyC_Sports_logo.svg/960px-TyC_Sports_logo.svg.png',
    streamUrl:
      'https://amg26268-amg26268c14-freelivesports-emea-10267.playouts.now.amagi.tv/ts-us-e2-n2/playlist/amg26268-sportsstudio-tycsports-freelivesportsemea/playlist.m3u8',
    badgeColor: '#0369A1',
    source: 'default',
  },
  {
    id: 'fifa-plus-es',
    number: '19',
    name: 'FIFA+ Español',
    country: 'Internacional',
    category: 'deportes',
    description: 'Fútbol internacional y torneos FIFA en español',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9c/FIFA%2B_(2025).svg/960px-FIFA%2B_(2025).svg.png',
    streamUrl:
      'https://6c849fb3.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/TEctbXhfRklGQVBsdXNTcGFuaXNoLTFfSExT/playlist.m3u8',
    badgeColor: '#0F172A',
    source: 'default',
  },
  {
    id: 'cnn-espanol',
    number: '20',
    name: 'CNN en Español',
    country: 'Internacional',
    category: 'noticias',
    description: 'Noticias de última hora en español 24 horas',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b6/Logo_de_CNN_en_Espa%C3%B1ol_%282010-2015%29.svg/960px-Logo_de_CNN_en_Espa%C3%B1ol_%282010-2015%29.svg.png',
    streamUrl:
      'https://amg00803-cnnfast-amg00803c3-lg-es-5477.playouts.now.amagi.tv/playlist.m3u8',
    badgeColor: '#B91C1C',
    source: 'default',
  },
  {
    id: 'dw-espanol',
    number: '21',
    name: 'DW Español',
    country: 'Alemania',
    category: 'noticias',
    description: 'Noticias internacionales y documentales en español',
    logo: 'https://i.imgur.com/8MRNFb9.png',
    streamUrl: 'https://dwamdstream104.akamaized.net/hls/live/2015530/dwstream104/master.m3u8',
    badgeColor: '#1D4ED8',
    source: 'default',
  },
  {
    id: 'ntn24-noticias',
    number: '22',
    name: 'NTN24 Noticias',
    country: 'Latinoamérica',
    category: 'noticias',
    description: 'Noticias de América Latina y el mundo 24 horas',
    logo: 'https://i.imgur.com/UoKmSAP.png',
    streamUrl: 'https://stream1.bitred.cl/ntn24/index.m3u8',
    badgeColor: '#991B1B',
    source: 'default',
  },
  {
    id: 'rtve-24h',
    number: '23',
    name: 'RTVE Canal 24 Horas',
    country: 'España',
    category: 'noticias',
    description: 'Información continua en español 24 horas',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c9/Logo_TVE-24h.svg/960px-Logo_TVE-24h.svg.png',
    streamUrl: 'https://rtvelivestream.rtve.es/rtvesec/24h/24h_main_dvr.m3u8',
    badgeColor: '#B91C1C',
    source: 'default',
  },
  {
    id: 'carivision-26',
    number: '24',
    name: 'Carivisión (Canal 26)',
    country: 'República Dominicana',
    category: 'noticias',
    description: 'Noticias, actualidad y opinión dominicana',
    logo: 'https://i.imgur.com/XjGb2UM.png',
    streamUrl: 'https://ss2.tvrdomi.com:1936/carivision/carivision/playlist.m3u8',
    badgeColor: '#1E40AF',
    source: 'default',
  },
  {
    id: 'telenews-40',
    number: '25',
    name: 'Telenews Canal 40',
    country: 'República Dominicana',
    category: 'noticias',
    description: 'Canal dominicano de noticias',
    logo: 'https://www.vivalivetv.com/public/files/shows/0/1/3878-294x165-FFFFFF.jpg',
    streamUrl: 'https://stream1.28tv.online/TeleNewsCanal40/index.m3u8',
    badgeColor: '#334155',
    source: 'default',
  },
  {
    id: 'cielo-tv',
    number: '26',
    name: 'Cielo TV Cristiana',
    country: 'República Dominicana',
    category: 'religioso',
    description: 'Televisión cristiana dominicana',
    logo: 'https://cdn.m3u.cl/logo/861_Cielo_TV_Cristiana.png',
    streamUrl: 'https://streaming.servervideo.net:1936/cielotv/cielotv/playlist.m3u8',
    badgeColor: '#0284C7',
    source: 'default',
  },
  {
    id: 'televida-41',
    number: '27',
    name: 'Televida Canal 41',
    country: 'República Dominicana',
    category: 'religioso',
    description: 'Televisión católica de la familia dominicana',
    logo: 'https://i.imgur.com/S8Zdn41.png',
    streamUrl: 'https://cnn.hostlagarto.com/televida/playlist.m3u8',
    badgeColor: '#7C2D12',
    source: 'default',
  },
  {
    id: 'enlace-juvenil-cr',
    number: '28',
    name: 'Enlace Juvenil',
    country: 'Costa Rica',
    category: 'religioso',
    description: 'Música cristiana y mensajes positivos',
    logo: 'https://i.imgur.com/GfpPQ5D.png',
    streamUrl: 'https://livecdnusa.enlace.plus/ejtv/smil:ejtv-hd.smil/playlist.m3u8',
    badgeColor: '#0F766E',
    source: 'default',
  },
];

export const DEFAULT_FAVORITE_IDS: string[] = [
  'enlace-cr',
  'cdn-deportes',
  'color-vision-9',
  'telemicro-5',
  'telesistema-11',
];

const BADGE_PALETTE = [
  '#1D4ED8',
  '#0369A1',
  '#0F766E',
  '#1E3A8A',
  '#B91C1C',
  '#047857',
  '#4338CA',
  '#155E75',
  '#B45309',
  '#334155',
];

export interface RemoteSyncedChannel {
  id: string;
  name: string;
  url: string;
  logo?: string;
  country: string;
  category: Channel['category'];
  source: 'do-m3u' | 'sports-m3u' | 'religiosos-m3u';
  referer?: string;
}

function normalizeNameKey(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\(.*?\)/g, '')
    .replace(/[^a-z0-9]/g, '');
}

const DEFAULT_LOGO_BY_ID = new Map(
  DEFAULT_CHANNELS.filter((c) => c.logo).map((c) => [c.id, c.logo as string])
);

/**
 * Ensures any newly added curated default channels (e.g. CDN Deportes, sports & news)
 * are merged cleanly into an already-saved channel list without losing user custom channels.
 */
export function ensureDefaultChannels(saved: Channel[]): Channel[] {
  const customOnly = saved.filter((c) => c.isCustom);
  const nonCustomSaved = saved.filter((c) => !c.isCustom && c.source !== 'default');

  const savedById = new Map(saved.map((c) => [c.id, c]));
  const curatedWithBackups = DEFAULT_CHANNELS.map((def) => {
    const prev = savedById.get(def.id);
    if (!prev) return def;
    // Always trust updated official URLs for Enlace TV (do not carry over old JBN feed)
    if (def.id === 'enlace-cr') {
      return def;
    }
    const mergedBackups = Array.from(
      new Set([...(def.backupUrls || []), ...(prev.backupUrls || [])])
    ).filter((u) => u !== def.streamUrl);
    return {
      ...def,
      logo: def.logo || prev.logo,
      backupUrls: mergedBackups.length ? mergedBackups : undefined,
    };
  });

  const seenUrls = new Set<string>();
  const seenIds = new Set<string>();
  const combined: Channel[] = [];

  for (const ch of [...customOnly, ...curatedWithBackups, ...nonCustomSaved]) {
    const urlKey = ch.streamUrl.trim().toLowerCase();
    if (seenIds.has(ch.id) || seenUrls.has(urlKey)) continue;
    seenIds.add(ch.id);
    seenUrls.add(urlKey);
    combined.push({
      ...ch,
      logo: ch.logo || DEFAULT_LOGO_BY_ID.get(ch.id),
    });
  }

  return combined;
}

/**
 * Merges synced m3u.cl DO.m3u + religiosos.m3u channels with existing channels,
 * backfilling missing logos without duplicating URLs or breaking favorites.
 */
export function mergeSyncedChannels(
  existing: Channel[],
  remote: RemoteSyncedChannel[]
): Channel[] {
  const incomingSportsUrls = new Set(
    remote
      .filter((r) => r.source === 'sports-m3u')
      .map((r) => r.url.trim().toLowerCase())
  );

  // Drop previously cached sports-m3u channels that were filtered out (e.g. non-ES/EN)
  const prunedExisting =
    incomingSportsUrls.size > 0
      ? existing.filter(
          (c) =>
            c.source !== 'sports-m3u' ||
            incomingSportsUrls.has(c.streamUrl.trim().toLowerCase())
        )
      : existing;

  const result: Channel[] = prunedExisting.map((c) => ({
    ...c,
    logo: c.logo || DEFAULT_LOGO_BY_ID.get(c.id),
    backupUrls: c.backupUrls ? [...c.backupUrls] : undefined,
  }));

  const urlToIndex = new Map<string, number>();
  const nameToIndex = new Map<string, number>();

  result.forEach((ch, idx) => {
    urlToIndex.set(ch.streamUrl.trim().toLowerCase(), idx);
    ch.backupUrls?.forEach((u) => urlToIndex.set(u.trim().toLowerCase(), idx));
    nameToIndex.set(normalizeNameKey(ch.name), idx);
  });

  let addedCount = 0;

  for (const item of remote) {
    const cleanUrl = item.url.trim();
    const urlKey = cleanUrl.toLowerCase();

    const existingUrlIdx = urlToIndex.get(urlKey);
    if (existingUrlIdx !== undefined) {
      if (!result[existingUrlIdx].logo && item.logo) {
        result[existingUrlIdx] = {...result[existingUrlIdx], logo: item.logo};
      }
      continue;
    }

    const normName = normalizeNameKey(item.name);

    if (normName === 'enlace' || normName === 'enlacetv') {
      const enlaceIdx = result.findIndex((c) => c.id === 'enlace-cr');
      if (enlaceIdx >= 0) {
        const existingBackups = result[enlaceIdx].backupUrls || [];
        result[enlaceIdx] = {
          ...result[enlaceIdx],
          logo: result[enlaceIdx].logo || item.logo,
          backupUrls: [...existingBackups, cleanUrl],
        };
        urlToIndex.set(urlKey, enlaceIdx);
        continue;
      }
    }

    const matchIdx = nameToIndex.get(normName);
    if (matchIdx !== undefined && result[matchIdx].source === 'default') {
      const existingBackups = result[matchIdx].backupUrls || [];
      result[matchIdx] = {
        ...result[matchIdx],
        logo: result[matchIdx].logo || item.logo,
        backupUrls: [...existingBackups, cleanUrl],
      };
      urlToIndex.set(urlKey, matchIdx);
      continue;
    }

    const nextChannelNumber = String(result.length + 1);
    const color =
      item.category === 'religioso'
        ? '#0369A1'
        : item.source === 'sports-m3u'
          ? '#15803D'
          : BADGE_PALETTE[(result.length + addedCount) % BADGE_PALETTE.length];

    const mergedChannel: Channel = {
      id: item.id,
      number: nextChannelNumber,
      name: item.name,
      country: item.country,
      category: item.category,
      description:
        item.source === 'religiosos-m3u'
          ? 'Canal religioso en vivo'
          : item.source === 'sports-m3u'
            ? 'Canal de deportes en vivo'
            : 'Televisión abierta en vivo',
      logo: item.logo,
      streamUrl: cleanUrl,
      referer: item.referer,
      badgeColor: color,
      source: item.source,
    };

    const newIdx = result.length;
    urlToIndex.set(urlKey, newIdx);
    nameToIndex.set(normName, newIdx);
    result.push(mergedChannel);
    addedCount++;
  }

  return result;
}
