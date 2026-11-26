import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Download, Search, Settings, Star, Tv, X} from 'lucide-react';
import {ChannelCard} from './components/ChannelCard';
import {FamilySettingsModal} from './components/FamilySettingsModal';
import {OfflineBanner} from './components/OfflineBanner';
import {VideoPlayer} from './components/VideoPlayer';
import {
  DEFAULT_CHANNELS,
  DEFAULT_FAVORITE_IDS,
  ensureDefaultChannels,
  mergeSyncedChannels,
  type RemoteSyncedChannel,
} from './data/defaultChannels';
import {usePWAInstall} from './hooks/usePWAInstall';
import type {AppSettings, Channel, FilterTab} from './types/channel';

const STORAGE_KEYS = {
  channels: 'tvfacil_channels_v2',
  favorites: 'tvfacil_favorites_v1',
  lastWatched: 'tvfacil_last_watched_v1',
  settings: 'tvfacil_settings_v1',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [channels, setChannels] = useState<Channel[]>(() =>
    ensureDefaultChannels(
      loadFromStorage<Channel[]>(STORAGE_KEYS.channels, DEFAULT_CHANNELS)
    )
  );
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    loadFromStorage<string[]>(STORAGE_KEYS.favorites, DEFAULT_FAVORITE_IDS)
  );
  const [lastWatchedId, setLastWatchedId] = useState<string>(() =>
    loadFromStorage<string>(STORAGE_KEYS.lastWatched, 'enlace-cr')
  );
  const [settings, setSettings] = useState<AppSettings>(() =>
    loadFromStorage<AppSettings>(STORAGE_KEYS.settings, {
      darkMode: false,
      fontScale: 'grande',
    })
  );

  // Auto-open the last watched channel immediately when the app launches
  const [activeChannelId, setActiveChannelId] = useState<string | null>(() => {
    const savedLast = loadFromStorage<string>(STORAGE_KEYS.lastWatched, 'enlace-cr');
    const savedChannels = loadFromStorage<Channel[]>(STORAGE_KEYS.channels, DEFAULT_CHANNELS);
    if (savedChannels.some((c) => c.id === savedLast)) {
      return savedLast;
    }
    return savedChannels[0]?.id || 'enlace-cr';
  });
  const [requestFsOnPlay, setRequestFsOnPlay] = useState(false);

  const [activeTab, setActiveTab] = useState<FilterTab>('todos');
  const [searchQuery, setSearchQuery] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatusMessage, setSyncStatusMessage] = useState('');

  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const gridRef = useRef<HTMLDivElement>(null);

  const pwaInstall = usePWAInstall();

  // Persist state in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.channels, JSON.stringify(channels));
    } catch {
      // ignore storage quota errors
    }
  }, [channels]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favoriteIds));
    } catch {
      // ignore
    }
  }, [favoriteIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.lastWatched, JSON.stringify(lastWatchedId));
    } catch {
      // ignore
    }
  }, [lastWatchedId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // ignore
    }
    document.documentElement.classList.toggle('dark', settings.darkMode);
  }, [settings]);

  // Automatically fetch and merge m3u.cl DO.m3u + religiosos.m3u lists
  const syncM3ULists = useCallback(async (force = false) => {
    setIsSyncing(true);
    try {
      const res = await fetch(force ? '/api/channels/sync?force=1' : '/api/channels/sync');
      if (!res.ok) throw new Error('No se pudieron cargar las listas m3u.cl');
      const data = (await res.json()) as {
        updatedAt: string;
        channels: RemoteSyncedChannel[];
      };
      if (Array.isArray(data.channels) && data.channels.length > 0) {
        setChannels((prev) => mergeSyncedChannels(prev, data.channels));
        setSyncStatusMessage(
          `Listas sincronizadas correctamente (${data.channels.length} canales de DO.m3u, sports.m3u y religiosos.m3u).`
        );
      }
    } catch {
      setSyncStatusMessage('Usando canales guardados localmente.');
    } finally {
      setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    syncM3ULists(false);
  }, [syncM3ULists]);

  // Master ordered list:
  // 1) Favorites at the beginning (preserving favorite order, so Enlace TV is N.º 1)
  // 2) General, Dominican, curated sports & news channels
  // 3) All iptv-org sports.m3u channels right before religious channels
  // 4) All remaining Religious channels grouped & numbered together at the end
  const orderedChannels = useMemo(() => {
    const favIndex = new Map<string, number>();
    favoriteIds.forEach((id, i) => favIndex.set(id, i));

    const favorites: Channel[] = [];
    const general: Channel[] = [];
    const sportsM3u: Channel[] = [];
    const religious: Channel[] = [];

    for (const ch of channels) {
      if (favIndex.has(ch.id)) {
        favorites.push(ch);
      } else if (ch.category === 'religioso') {
        religious.push(ch);
      } else if (ch.source === 'sports-m3u') {
        sportsM3u.push(ch);
      } else {
        general.push(ch);
      }
    }

    favorites.sort(
      (a, b) => (favIndex.get(a.id) ?? 0) - (favIndex.get(b.id) ?? 0)
    );

    return [...favorites, ...general, ...sportsM3u, ...religious];
  }, [channels, favoriteIds]);

  // Stable assigned number (1..N) matching the ordered list across Todos, Favoritos, Search, and Player
  const assignedNumberMap = useMemo(() => {
    const map = new Map<string, number>();
    orderedChannels.forEach((ch, idx) => {
      map.set(ch.id, idx + 1);
    });
    return map;
  }, [orderedChannels]);

  const filteredChannels = useMemo(() => {
    const rawQuery = searchQuery.trim();
    const normalizedQuery = rawQuery
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    const strippedNumQuery = normalizedQuery
      .replace(/^(canal|n\.?º?|#)\s*/i, '')
      .trim();
    const isNumericSearch = /^\d+$/.test(strippedNumQuery);

    const matched = orderedChannels.filter((channel) => {
      if (activeTab === 'favoritos' && !favoriteIds.includes(channel.id)) {
        return false;
      }
      if (!normalizedQuery) return true;

      const assignedNum = String(assignedNumberMap.get(channel.id) ?? '');
      const normalizedName = channel.name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
      const normalizedCountry = channel.country
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

      if (isNumericSearch) {
        return (
          assignedNum === strippedNumQuery ||
          assignedNum.startsWith(strippedNumQuery) ||
          normalizedName.includes(strippedNumQuery)
        );
      }

      return (
        normalizedName.includes(normalizedQuery) ||
        normalizedCountry.includes(normalizedQuery) ||
        assignedNum === strippedNumQuery
      );
    });

    // If user typed a number, put exact assigned-number match at the very top
    if (isNumericSearch) {
      return [...matched].sort((a, b) => {
        const aExact = String(assignedNumberMap.get(a.id) ?? '') === strippedNumQuery ? 0 : 1;
        const bExact = String(assignedNumberMap.get(b.id) ?? '') === strippedNumQuery ? 0 : 1;
        return aExact - bExact;
      });
    }

    return matched;
  }, [activeTab, assignedNumberMap, favoriteIds, orderedChannels, searchQuery]);

  const activeChannel = useMemo(() => {
    if (!activeChannelId) return null;
    return orderedChannels.find((c) => c.id === activeChannelId) || null;
  }, [activeChannelId, orderedChannels]);

  const playbackList = useMemo(() => {
    if (filteredChannels.some((c) => c.id === activeChannelId)) {
      return filteredChannels;
    }
    return orderedChannels;
  }, [activeChannelId, filteredChannels, orderedChannels]);

  const activePlaybackIndex = useMemo(() => {
    if (!activeChannel) return 0;
    const idx = playbackList.findIndex((c) => c.id === activeChannel.id);
    return idx >= 0 ? idx : 0;
  }, [activeChannel, playbackList]);

  const handleSelectChannel = useCallback((channel: Channel) => {
    setLastWatchedId(channel.id);
    setRequestFsOnPlay(true);
    setActiveChannelId(channel.id);
  }, []);

  const handleClosePlayer = useCallback(() => {
    setActiveChannelId(null);
    setRequestFsOnPlay(false);
  }, []);

  const handlePreviousChannel = useCallback(() => {
    if (playbackList.length === 0) return;
    const prevIdx =
      (activePlaybackIndex - 1 + playbackList.length) % playbackList.length;
    const prevChannel = playbackList[prevIdx];
    setLastWatchedId(prevChannel.id);
    setActiveChannelId(prevChannel.id);
  }, [activePlaybackIndex, playbackList]);

  const handleNextChannel = useCallback(() => {
    if (playbackList.length === 0) return;
    const nextIdx = (activePlaybackIndex + 1) % playbackList.length;
    const nextChannel = playbackList[nextIdx];
    setLastWatchedId(nextChannel.id);
    setActiveChannelId(nextChannel.id);
  }, [activePlaybackIndex, playbackList]);

  const handleJumpToIndex = useCallback(
    (index: number) => {
      const target = playbackList[index];
      if (!target) return;
      setLastWatchedId(target.id);
      setActiveChannelId(target.id);
    },
    [playbackList]
  );

  const handleToggleFavorite = useCallback((channelId: string) => {
    setFavoriteIds((prev) =>
      prev.includes(channelId)
        ? prev.filter((id) => id !== channelId)
        : [...prev, channelId]
    );
  }, []);

  const handleAddChannel = useCallback((newChannel: Channel) => {
    setChannels((prev) => [newChannel, ...prev]);
  }, []);

  const handleRemoveChannel = useCallback(
    (channelId: string) => {
      setChannels((prev) => prev.filter((c) => c.id !== channelId));
      setFavoriteIds((prev) => prev.filter((id) => id !== channelId));
      if (activeChannelId === channelId) {
        setActiveChannelId(null);
      }
    },
    [activeChannelId]
  );

  const handleResetDefaults = useCallback(() => {
    setChannels(DEFAULT_CHANNELS);
    setFavoriteIds(DEFAULT_FAVORITE_IDS);
    setLastWatchedId('enlace-cr');
    syncM3ULists(true);
  }, [syncM3ULists]);

  // Focus the last-watched channel card when returning from the TV player (great for Onn remote)
  useEffect(() => {
    if (activeChannelId !== null || settingsOpen) return;
    const timer = window.setTimeout(() => {
      const el =
        cardRefs.current.get(lastWatchedId) ||
        (filteredChannels[0] ? cardRefs.current.get(filteredChannels[0].id) : undefined);
      if (el) {
        el.focus({preventScroll: false});
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [activeChannelId, settingsOpen, lastWatchedId, filteredChannels]);

  // Onn TV Box D-Pad spatial navigation inside the Channel List
  useEffect(() => {
    if (activeChannelId !== null || settingsOpen) return;

    const getColumnCount = () => {
      if (!gridRef.current) return 1;
      const style = window.getComputedStyle(gridRef.current);
      const cols = style.gridTemplateColumns.split(' ').filter(Boolean).length;
      return Math.max(1, cols);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT')) {
        return;
      }

      // CH+ / CH- while on the list immediately returns to watching the last channel
      if (
        e.key === 'ChannelUp' ||
        e.key === 'ChannelDown' ||
        e.key === 'PageUp' ||
        e.key === 'PageDown' ||
        e.keyCode === 166 ||
        e.keyCode === 167
      ) {
        e.preventDefault();
        const fallback =
          channels.find((c) => c.id === lastWatchedId) || filteredChannels[0];
        if (fallback) {
          handleSelectChannel(fallback);
        }
        return;
      }

      if (
        e.key !== 'ArrowRight' &&
        e.key !== 'ArrowLeft' &&
        e.key !== 'ArrowDown' &&
        e.key !== 'ArrowUp'
      ) {
        return;
      }

      const orderedIds = filteredChannels.map((c) => c.id);
      if (orderedIds.length === 0) return;

      const activeEl = document.activeElement as HTMLElement | null;
      const currentIdx = orderedIds.findIndex(
        (id) => cardRefs.current.get(id) === activeEl
      );

      if (currentIdx === -1) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
          e.preventDefault();
          const first = cardRefs.current.get(orderedIds[0]);
          first?.focus();
        }
        return;
      }

      const cols = getColumnCount();
      let nextIdx = currentIdx;
      if (e.key === 'ArrowRight') nextIdx = Math.min(orderedIds.length - 1, currentIdx + 1);
      if (e.key === 'ArrowLeft') nextIdx = Math.max(0, currentIdx - 1);
      if (e.key === 'ArrowDown') nextIdx = Math.min(orderedIds.length - 1, currentIdx + cols);
      if (e.key === 'ArrowUp') nextIdx = Math.max(0, currentIdx - cols);

      if (nextIdx !== currentIdx) {
        e.preventDefault();
        const nextEl = cardRefs.current.get(orderedIds[nextIdx]);
        nextEl?.focus();
        nextEl?.scrollIntoView({block: 'nearest', behavior: 'smooth'});
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeChannelId,
    channels,
    filteredChannels,
    handleSelectChannel,
    lastWatchedId,
    settingsOpen,
  ]);

  const tabItems: {id: FilterTab; label: string; count: number; icon: React.ReactNode}[] = [
    {
      id: 'todos',
      label: 'Todos',
      count: channels.length,
      icon: <Tv className="w-6 h-6" />,
    },
    {
      id: 'favoritos',
      label: 'Favoritos',
      count: favoriteIds.filter((id) => channels.some((c) => c.id === id)).length,
      icon: <Star className="w-6 h-6" />,
    },
  ];

  const headingSize =
    settings.fontScale === 'extra'
      ? 'text-3xl sm:text-4xl'
      : settings.fontScale === 'grande'
        ? 'text-2xl sm:text-3xl'
        : 'text-xl sm:text-2xl';

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FB] dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100">
      <OfflineBanner />

      {/* Top Navigation Bar — strict 3-zone contract: Brand — Todos & Favoritos — Ajustes */}
      <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl h-full mx-auto px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setActiveTab('todos');
              setSearchQuery('');
              window.scrollTo({top: 0, behavior: 'smooth'});
            }}
            className="font-display font-extrabold text-xl sm:text-2xl tracking-tight text-blue-700 dark:text-blue-400 whitespace-nowrap shrink-0"
          >
            TV Fácil
          </button>

          {/* Zone 2: Only Todos & Favoritos */}
          <nav
            aria-label="Secciones"
            className="hidden md:flex items-center gap-8 text-lg font-bold"
          >
            {tabItems.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    active
                      ? 'border-blue-700 dark:border-blue-400 text-blue-700 dark:text-blue-400'
                      : 'border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-blue-700 hover:bg-slate-800 dark:hover:bg-blue-600 text-white font-bold text-sm sm:text-base transition-colors whitespace-nowrap shrink-0"
            >
              <Settings className="w-5 h-5 shrink-0" />
              <span>Ajustes</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8 pb-28 md:pb-14 space-y-6">
        {/* In-App PWA Install Prompt Banner (auto-hidden in standalone mode) */}
        {!pwaInstall.isInstalled && (pwaInstall.isInstallable || pwaInstall.isIOS) && (
          <section
            aria-label="Instalar aplicación"
            className="rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <p className="font-display font-bold text-lg text-slate-900 dark:text-white">
                Instalar TV Fácil en este dispositivo
              </p>
              <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300">
                Ábrala en pantalla completa directamente desde el inicio.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (pwaInstall.isInstallable) {
                  pwaInstall.install();
                } else {
                  setSettingsOpen(true);
                }
              }}
              className="inline-flex items-center justify-center gap-2 min-h-[52px] px-5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold text-base transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-5 h-5 shrink-0" />
              <span>{pwaInstall.isInstallable ? 'Instalar ahora' : 'Ver cómo instalar'}</span>
            </button>
          </section>
        )}

        {/* Section Heading & Search Row */}
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1
                className={`font-display font-extrabold text-slate-900 dark:text-white tracking-tight text-balance ${headingSize}`}
              >
                {activeTab === 'todos' ? 'Todos los canales' : 'Sus canales favoritos'}
              </h1>
              <p className="mt-1 text-base text-slate-600 dark:text-slate-300 tabular-nums">
                Elija un canal para verlo en pantalla completa · {filteredChannels.length}{' '}
                {filteredChannels.length === 1 ? 'canal' : 'canales'}
                {isSyncing ? ' · Actualizando listas...' : ''}
              </p>
            </div>

            <div className="relative w-full sm:w-80">
              <Search
                className="w-5 h-5 text-slate-500 dark:text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nombre o n.º (ej. Enlace o 15)"
                aria-label="Buscar canal por nombre o número asignado"
                className="w-full min-h-[54px] pl-12 pr-12 rounded-2xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 focus:border-blue-600 dark:focus:border-blue-400 text-lg font-medium text-slate-900 dark:text-white placeholder:text-slate-400 outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>

          {/* Channel Grid */}
          {filteredChannels.length > 0 ? (
            <div
              ref={gridRef}
              className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5"
            >
              {filteredChannels.map((channel, idx) => (
                <ChannelCard
                  key={channel.id}
                  channel={channel}
                  displayNumber={assignedNumberMap.get(channel.id) ?? idx + 1}
                  isFavorite={favoriteIds.includes(channel.id)}
                  fontScale={settings.fontScale}
                  isLastWatched={channel.id === lastWatchedId}
                  buttonRef={(el) => {
                    if (el) {
                      cardRefs.current.set(channel.id, el);
                    } else {
                      cardRefs.current.delete(channel.id);
                    }
                  }}
                  onSelect={handleSelectChannel}
                  onToggleFavorite={handleToggleFavorite}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 p-8 sm:p-12 text-center space-y-4">
              <p className="font-display font-bold text-2xl text-slate-900 dark:text-white">
                {activeTab === 'favoritos'
                  ? 'Todavía no hay canales guardados en Favoritos'
                  : 'No encontramos ningún canal con ese nombre'}
              </p>
              <p className="text-lg text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                {activeTab === 'favoritos'
                  ? 'Toque la estrella junto a cualquier canal para guardarlo aquí y encontrarlo más rápido.'
                  : 'Borre la búsqueda o toque el botón para ver todos los canales disponibles.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('todos');
                  setSearchQuery('');
                }}
                className="min-h-[56px] px-6 rounded-2xl bg-blue-700 hover:bg-blue-800 text-white font-bold text-lg transition-colors"
              >
                Ver todos los canales
              </button>
            </div>
          )}
        </section>
      </main>

      {/* Clean Desktop / TV Footer */}
      <footer className="hidden md:block border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-4 px-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 text-sm text-slate-600 dark:text-slate-400">
          <span>
            Control Onn TV: ▲ ▼ / CH+ CH- cambian de canal · OK abre la lista · Atrás regresa
          </span>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
          >
            Ajustes y listas m3u.cl
          </button>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Navigation Bar — ONLY Todos & Favoritos */}
      <nav
        aria-label="Navegación principal"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-2 h-16 items-center">
          {tabItems.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  window.scrollTo({top: 0, behavior: 'smooth'});
                }}
                className={`h-full flex flex-col items-center justify-center gap-1 transition-colors ${
                  active
                    ? 'text-blue-700 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tab.icon}
                <span className="text-[13px] font-bold leading-none whitespace-nowrap tabular-nums">
                  {tab.label} ({tab.count})
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Automatic Full-Screen TV Player */}
      {activeChannel && (
        <VideoPlayer
          channel={activeChannel}
          assignedNumber={assignedNumberMap.get(activeChannel.id) ?? activePlaybackIndex + 1}
          channelIndex={activePlaybackIndex}
          totalChannels={playbackList.length}
          isFavorite={favoriteIds.includes(activeChannel.id)}
          shouldRequestFullscreen={requestFsOnPlay}
          onClose={handleClosePlayer}
          onPrevious={handlePreviousChannel}
          onNext={handleNextChannel}
          onJumpToNumber={(num) => {
            const target = orderedChannels[num - 1];
            if (target) {
              setLastWatchedId(target.id);
              setActiveChannelId(target.id);
            }
          }}
          onToggleFavorite={handleToggleFavorite}
        />
      )}

      {/* Family Settings & Onn TV Box Guide Modal */}
      <FamilySettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={setSettings}
        channels={channels}
        isSyncing={isSyncing}
        syncStatusMessage={syncStatusMessage}
        onRefreshPlaylists={() => syncM3ULists(true)}
        onAddChannel={handleAddChannel}
        onRemoveChannel={handleRemoveChannel}
        onResetDefaults={handleResetDefaults}
        pwaInstall={pwaInstall}
      />
    </div>
  );
}
