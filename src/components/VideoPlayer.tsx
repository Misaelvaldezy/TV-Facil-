import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import Hls from 'hls.js';
import {
  ArrowLeft,
  ChevronRight,
  Radio,
  RefreshCw,
  Star,
  Volume2,
} from 'lucide-react';
import type {Channel} from '../types/channel';

interface VideoPlayerProps {
  channel: Channel;
  assignedNumber: number;
  channelIndex: number;
  totalChannels: number;
  isFavorite: boolean;
  shouldRequestFullscreen?: boolean;
  onClose: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onJumpToNumber: (channelNumber: number) => void;
  onToggleFavorite: (channelId: string) => void;
}

type PlayerStatus = 'loading' | 'playing' | 'error';

function buildProxiedUrl(url: string, referer?: string): string {
  const params = new URLSearchParams();
  params.set('url', url);
  if (referer) {
    params.set('ref', referer);
  }
  return `/api/hls?${params.toString()}`;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  channel,
  assignedNumber,
  channelIndex,
  totalChannels,
  isFavorite,
  shouldRequestFullscreen = false,
  onClose,
  onPrevious,
  onNext,
  onJumpToNumber,
  onToggleFavorite,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const osdTimerRef = useRef<number | null>(null);
  const digitTimerRef = useRef<number | null>(null);

  const [status, setStatus] = useState<PlayerStatus>('loading');
  const [streamIndex, setStreamIndex] = useState(0);
  const [retryToken, setRetryToken] = useState(0);
  const [needsSoundTap, setNeedsSoundTap] = useState(false);
  const [showOsd, setShowOsd] = useState(true);
  const [digitBuffer, setDigitBuffer] = useState('');
  const [osdLogoFailed, setOsdLogoFailed] = useState(false);

  const allStreamUrls = useMemo(() => {
    const urls = [channel.streamUrl, ...(channel.backupUrls || [])];
    return urls.filter(Boolean);
  }, [channel.streamUrl, channel.backupUrls]);

  const flashOsd = useCallback((durationMs = 4000) => {
    setShowOsd(true);
    if (osdTimerRef.current) {
      window.clearTimeout(osdTimerRef.current);
    }
    osdTimerRef.current = window.setTimeout(() => {
      setShowOsd(false);
    }, durationMs);
  }, []);

  // Automatically request full-screen when user clicks a channel
  useEffect(() => {
    if (!shouldRequestFullscreen) return;
    const el = containerRef.current;
    if (!el || document.fullscreenElement) return;
    if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => {
        // Fallback gracefully: container already fills 100vw x 100vh
      });
    }
  }, [shouldRequestFullscreen]);

  // Reset state & briefly display TV OSD whenever channel changes
  useEffect(() => {
    setStreamIndex(0);
    setStatus('loading');
    setOsdLogoFailed(false);
    flashOsd(4000);
  }, [channel.id, flashOsd]);

  useEffect(() => {
    return () => {
      if (osdTimerRef.current) window.clearTimeout(osdTimerRef.current);
      if (digitTimerRef.current) window.clearTimeout(digitTimerRef.current);
    };
  }, []);

  // Attach HLS stream with automatic failover to backup URLs
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const activeRawUrl = allStreamUrls[streamIndex] || channel.streamUrl;
    const proxiedUrl = buildProxiedUrl(activeRawUrl, channel.referer);

    let cancelled = false;
    setStatus('loading');

    const tryAutoplay = () => {
      if (cancelled || !video) return;
      video.volume = 1;
      video.muted = false;
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            if (!cancelled) {
              setStatus('playing');
              setNeedsSoundTap(false);
            }
          })
          .catch(() => {
            // Browser blocked unmuted autoplay (common on cold auto-launch)
            if (!cancelled && video) {
              video.muted = true;
              setNeedsSoundTap(true);
              video
                .play()
                .then(() => {
                  if (!cancelled) setStatus('playing');
                })
                .catch(() => {
                  if (!cancelled) setNeedsSoundTap(true);
                });
            }
          });
      }
    };

    const handleFatalFailure = () => {
      if (cancelled) return;
      if (streamIndex + 1 < allStreamUrls.length) {
        setStreamIndex((prev) => prev + 1);
      } else {
        setStatus('error');
        setShowOsd(true);
      }
    };

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        backBufferLength: 30,
        manifestLoadingTimeOut: 14000,
        manifestLoadingMaxRetry: 1,
        levelLoadingTimeOut: 14000,
        fragLoadingTimeOut: 14000,
      });
      hlsRef.current = hls;

      hls.loadSource(proxiedUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        tryAutoplay();
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;
        if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
          hls.recoverMediaError();
          return;
        }
        hls.destroy();
        hlsRef.current = null;
        handleFatalFailure();
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = proxiedUrl;
      const onLoaded = () => tryAutoplay();
      const onError = () => handleFatalFailure();
      video.addEventListener('loadedmetadata', onLoaded, {once: true});
      video.addEventListener('error', onError, {once: true});
      return () => {
        cancelled = true;
        video.removeEventListener('loadedmetadata', onLoaded);
        video.removeEventListener('error', onError);
        video.removeAttribute('src');
        video.load();
      };
    } else {
      setStatus('error');
    }

    return () => {
      cancelled = true;
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [allStreamUrls, channel.referer, channel.streamUrl, retryToken, streamIndex]);

  const handleActivateSound = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = false;
    video.volume = 1;
    video.play().catch(() => {});
    setNeedsSoundTap(false);
    flashOsd(3000);
  }, [flashOsd]);

  const handleExitToList = useCallback(() => {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    onClose();
  }, [onClose]);

  const handleRetry = useCallback(() => {
    setStreamIndex(0);
    setRetryToken((t) => t + 1);
  }, []);

  // Full Onn TV Box / Android TV Remote Control Support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key;
      const code = e.keyCode;

      // Channel UP (CH+, D-Pad Up, D-Pad Right, PageUp, MediaTrackNext, Android KEYCODE_CHANNEL_UP=166)
      if (
        key === 'ArrowUp' ||
        key === 'ArrowRight' ||
        key === 'ChannelUp' ||
        key === 'PageUp' ||
        key === 'MediaTrackNext' ||
        code === 166 ||
        code === 33
      ) {
        e.preventDefault();
        onNext();
        return;
      }

      // Channel DOWN (CH-, D-Pad Down, D-Pad Left, PageDown, MediaTrackPrevious, Android KEYCODE_CHANNEL_DOWN=167)
      if (
        key === 'ArrowDown' ||
        key === 'ArrowLeft' ||
        key === 'ChannelDown' ||
        key === 'PageDown' ||
        key === 'MediaTrackPrevious' ||
        code === 167 ||
        code === 34
      ) {
        e.preventDefault();
        onPrevious();
        return;
      }

      // Back / Escape / Menu -> Return to Channel List
      if (
        key === 'Escape' ||
        key === 'Backspace' ||
        key === 'BrowserBack' ||
        key === 'GoBack' ||
        key === 'ContextMenu' ||
        key === 'Menu' ||
        code === 4 ||
        code === 27
      ) {
        e.preventDefault();
        handleExitToList();
        return;
      }

      // OK / Enter / Space
      if (key === 'Enter' || key === ' ' || code === 23 || code === 13) {
        e.preventDefault();
        if (needsSoundTap) {
          handleActivateSound();
        } else if (status === 'error') {
          handleRetry();
        } else {
          handleExitToList();
        }
        return;
      }

      // Number keys 0-9 -> Direct channel number jump like a real TV
      if (/^[0-9]$/.test(key)) {
        e.preventDefault();
        setDigitBuffer((prev) => {
          const nextDigits = (prev + key).slice(-3);
          if (digitTimerRef.current) window.clearTimeout(digitTimerRef.current);
          digitTimerRef.current = window.setTimeout(() => {
            const parsed = Number.parseInt(nextDigits, 10);
            if (!Number.isNaN(parsed) && parsed >= 1) {
              onJumpToNumber(parsed);
            }
            setDigitBuffer('');
          }, 1100);
          return nextDigits;
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleActivateSound,
    handleExitToList,
    handleRetry,
    needsSoundTap,
    onJumpToNumber,
    onNext,
    onPrevious,
    status,
  ]);

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Viendo ${channel.name}`}
      onClick={() => {
        if (needsSoundTap) {
          handleActivateSound();
        } else {
          flashOsd(4500);
        }
      }}
      className="fixed inset-0 z-50 w-screen h-screen bg-black text-white overflow-hidden select-none"
    >
      {/* Pure Edge-to-Edge Full-Screen Video */}
      <video
        ref={videoRef}
        className="w-full h-full object-contain bg-black"
        playsInline
        autoPlay
        onPlaying={() => setStatus('playing')}
        onWaiting={() => {
          if (status !== 'error') setStatus('loading');
        }}
      />

      {/* Direct Number Entry Overlay (top-right, like a physical TV) */}
      {digitBuffer && (
        <div className="absolute top-6 right-6 z-30 px-6 py-3 rounded-2xl bg-black/85 border-2 border-blue-500 font-display font-extrabold text-5xl text-white tabular-nums shadow-2xl">
          {digitBuffer}
        </div>
      )}

      {/* Unmute Prompt on cold auto-launch if browser required a gesture */}
      {needsSoundTap && status === 'playing' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/45 p-6">
          <button
            type="button"
            autoFocus
            onClick={(e) => {
              e.stopPropagation();
              handleActivateSound();
            }}
            className="inline-flex items-center gap-4 min-h-[80px] px-8 sm:px-10 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-display font-extrabold text-xl sm:text-3xl shadow-2xl ring-4 ring-white/40 transition-transform active:scale-[0.98]"
          >
            <Volume2 className="w-9 h-9 shrink-0" />
            <span>Presione OK o toque aquí para activar el sonido</span>
          </button>
        </div>
      )}

      {/* Clean Loading Overlay */}
      {status === 'loading' && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/75 p-6 text-center pointer-events-none">
          <div
            className="w-16 h-16 rounded-full border-4 border-slate-600 border-t-blue-500 animate-spin mb-5"
            aria-hidden="true"
          />
          <p className="font-display font-extrabold text-2xl sm:text-4xl text-white tabular-nums">
            Canal {assignedNumber} · {channel.name}
          </p>
          <p className="mt-2 text-lg sm:text-xl text-slate-300">
            Conectando señal en vivo...
          </p>
        </div>
      )}

      {/* Calm Off-Air Error Overlay */}
      {status === 'error' && (
        <div
          className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#090D16]/95 p-6 text-center"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="max-w-xl w-full space-y-6">
            <p className="text-xl font-bold text-blue-400 tabular-nums">
              Canal {channelIndex + 1} de {totalChannels}
            </p>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-white text-balance">
              {channel.name} no tiene señal en este momento
            </h2>
            <p className="text-lg sm:text-xl text-slate-300">
              Use las flechas del control para pasar a otro canal o toque abajo.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center justify-center gap-2 min-h-[64px] px-5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-lg transition-colors"
              >
                <RefreshCw className="w-5 h-5 shrink-0" />
                <span>Reintentar</span>
              </button>
              <button
                type="button"
                onClick={onNext}
                className="inline-flex items-center justify-center gap-2 min-h-[64px] px-5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-lg border border-slate-600 transition-colors"
              >
                <span>Siguiente</span>
                <ChevronRight className="w-5 h-5 shrink-0" />
              </button>
              <button
                type="button"
                onClick={handleExitToList}
                className="inline-flex items-center justify-center gap-2 min-h-[64px] px-5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-lg border border-slate-600 transition-colors"
              >
                <ArrowLeft className="w-5 h-5 shrink-0" />
                <span>Lista</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auto-Hiding TV On-Screen Display (OSD) — fades out cleanly after 4 seconds */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`absolute inset-x-0 bottom-0 z-20 transition-opacity duration-300 ${
          showOsd && status !== 'error'
            ? 'opacity-100'
            : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="bg-gradient-to-t from-black/90 via-black/65 to-transparent px-5 sm:px-10 pt-14 pb-6 sm:pb-8">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex items-center gap-4 sm:gap-5 min-w-0">
              <div
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl shrink-0 flex flex-col items-center justify-center text-white font-display font-extrabold shadow-lg"
                style={{backgroundColor: channel.badgeColor}}
                aria-hidden="true"
              >
                <span className="text-[11px] font-semibold opacity-85 leading-none mb-0.5">
                  Canal
                </span>
                <span
                  className={`${
                    assignedNumber >= 100 ? 'text-2xl' : 'text-3xl sm:text-4xl'
                  } leading-none tabular-nums`}
                >
                  {assignedNumber}
                </span>
              </div>

              {channel.logo && !osdLogoFailed && (
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white p-2 shrink-0 flex items-center justify-center shadow-lg overflow-hidden">
                  <img
                    src={channel.logo}
                    alt={`Logo de ${channel.name}`}
                    referrerPolicy="no-referrer"
                    onError={() => setOsdLogoFailed(true)}
                    className="w-full h-full object-contain"
                  />
                </div>
              )}

              <div className="min-w-0">
                <div className="flex items-center gap-3">
                  <h2 className="font-display font-extrabold text-2xl sm:text-4xl text-white truncate">
                    {channel.name}
                  </h2>
                  {status === 'playing' && (
                    <span className="inline-flex items-center gap-1.5 text-sm sm:text-base font-bold text-red-400 whitespace-nowrap shrink-0">
                      <Radio className="w-4 h-4 shrink-0" />
                      En vivo
                    </span>
                  )}
                </div>
                <p className="mt-1 text-base sm:text-lg text-slate-200 tabular-nums">
                  {channel.country} · N.º {assignedNumber} ({channelIndex + 1} de {totalChannels}) · ▲ ▼ Cambiar canal · OK Lista
                </p>
              </div>
            </div>

            {/* Minimal clean navigation actions shown ONLY when OSD is awake */}
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onToggleFavorite(channel.id);
                  flashOsd(4000);
                }}
                aria-pressed={isFavorite}
                className={`inline-flex items-center gap-2 min-h-[52px] px-4 rounded-xl font-bold text-base sm:text-lg border transition-colors whitespace-nowrap ${
                  isFavorite
                    ? 'bg-amber-500/25 border-amber-400 text-amber-300'
                    : 'bg-black/60 border-white/25 text-white hover:bg-white/15'
                }`}
              >
                <Star className="w-5 h-5 shrink-0" fill={isFavorite ? 'currentColor' : 'none'} />
                <span>{isFavorite ? 'Favorito' : 'Guardar'}</span>
              </button>

              <button
                type="button"
                onClick={handleExitToList}
                className="inline-flex items-center gap-2 min-h-[52px] px-5 rounded-xl bg-blue-700 hover:bg-blue-600 text-white font-bold text-base sm:text-lg transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="w-5 h-5 shrink-0" />
                <span>Lista de canales</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
