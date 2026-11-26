import React, {useState} from 'react';
import {Star} from 'lucide-react';
import type {Channel, FontScale} from '../types/channel';

interface ChannelCardProps {
  channel: Channel;
  displayNumber: number;
  isFavorite: boolean;
  fontScale: FontScale;
  isLastWatched?: boolean;
  buttonRef?: (el: HTMLDivElement | null) => void;
  onSelect: (channel: Channel) => void;
  onToggleFavorite: (channelId: string) => void;
}

function getInitials(name: string): string {
  const words = name
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'TV';
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export const ChannelCard: React.FC<ChannelCardProps> = React.memo(({
  channel,
  displayNumber,
  isFavorite,
  fontScale,
  isLastWatched = false,
  buttonRef,
  onSelect,
  onToggleFavorite,
}) => {
  const [logoFailed, setLogoFailed] = useState(false);

  const titleSize =
    fontScale === 'extra'
      ? 'text-[24px] leading-tight'
      : fontScale === 'grande'
        ? 'text-[21px] leading-tight'
        : 'text-[19px] leading-snug';

  const metaSize =
    fontScale === 'extra'
      ? 'text-[16px]'
      : fontScale === 'grande'
        ? 'text-[15px]'
        : 'text-[14px]';

  const logoBoxSize =
    fontScale === 'extra'
      ? 'w-[74px] h-[74px]'
      : fontScale === 'grande'
        ? 'w-[68px] h-[68px]'
        : 'w-[62px] h-[62px]';

  const showLogo = Boolean(channel.logo && !logoFailed);

  return (
    <div
      ref={buttonRef}
      role="button"
      tabIndex={0}
      data-channel-card="true"
      onClick={() => onSelect(channel)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(channel);
        }
      }}
      aria-label={`Canal ${displayNumber}: ${channel.name}, ${channel.country}`}
      className={`group relative flex items-center gap-3.5 p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-slate-900 border-2 transition-all duration-150 cursor-pointer select-none active:scale-[0.98] focus-visible:scale-[1.02] focus-visible:border-blue-600 dark:focus-visible:border-blue-400 focus-visible:ring-4 focus-visible:ring-blue-500/35 ${
        isLastWatched
          ? 'border-blue-600 dark:border-blue-400 shadow-md shadow-blue-900/5'
          : 'border-slate-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-blue-400 shadow-sm'
      }`}
    >
      {/* Assigned Channel Number (searchable & matches Onn TV remote) */}
      <div
        className="min-w-[46px] sm:min-w-[50px] px-1.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 flex flex-col items-center justify-center shrink-0"
        aria-hidden="true"
      >
        <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 leading-none mb-0.5">
          N.º
        </span>
        <span
          className={`font-display font-extrabold leading-none tabular-nums text-slate-900 dark:text-white ${
            displayNumber >= 100 ? 'text-xl' : 'text-2xl'
          }`}
        >
          {displayNumber}
        </span>
      </div>

      {/* Channel Logo Tile (with clean colored monogram fallback if image fails) */}
      <div
        className={`${logoBoxSize} shrink-0 rounded-xl overflow-hidden flex items-center justify-center border ${
          showLogo
            ? 'bg-white border-slate-200 dark:border-slate-700 p-1.5'
            : 'border-transparent text-white font-display font-extrabold text-xl'
        }`}
        style={showLogo ? undefined : {backgroundColor: channel.badgeColor}}
        aria-hidden="true"
      >
        {showLogo ? (
          <img
            src={channel.logo}
            alt={`Logo de ${channel.name}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setLogoFailed(true)}
            className="w-full h-full object-contain"
          />
        ) : (
          <span>{getInitials(channel.name)}</span>
        )}
      </div>

      {/* Channel Name & Clean Unboxed Country Metadata */}
      <div className="flex-1 min-w-0">
        <h3
          className={`font-display font-bold text-slate-900 dark:text-white truncate ${titleSize}`}
        >
          {channel.name}
        </h3>
        <p
          className={`mt-0.5 text-slate-600 dark:text-slate-300 font-medium truncate ${metaSize}`}
        >
          {channel.country}
        </p>
        {isLastWatched && (
          <p className="mt-0.5 text-xs sm:text-sm font-bold text-blue-700 dark:text-blue-400">
            Último canal visto
          </p>
        )}
      </div>

      {/* Large Touch/Remote Favorite Star */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleFavorite(channel.id);
        }}
        aria-label={
          isFavorite
            ? `Quitar ${channel.name} de favoritos`
            : `Guardar ${channel.name} en favoritos`
        }
        aria-pressed={isFavorite}
        className={`min-w-[50px] min-h-[50px] rounded-xl flex items-center justify-center border transition-colors shrink-0 ${
          isFavorite
            ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 dark:border-amber-600 text-amber-600 dark:text-amber-400'
            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-400'
        }`}
      >
        <Star
          className="w-6 h-6"
          fill={isFavorite ? 'currentColor' : 'none'}
          strokeWidth={2.2}
        />
      </button>
    </div>
  );
});

ChannelCard.displayName = 'ChannelCard';
