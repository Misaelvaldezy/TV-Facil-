export type ChannelCategory = 'religioso' | 'dominicano' | 'noticias' | 'deportes' | 'cultura';

export type FilterTab = 'todos' | 'favoritos';

export type FontScale = 'normal' | 'grande' | 'extra';

export interface Channel {
  id: string;
  number: string;
  name: string;
  country: string;
  category: ChannelCategory;
  description: string;
  streamUrl: string;
  logo?: string;
  backupUrls?: string[];
  referer?: string;
  /** High-contrast solid emblem color (hex) for unmistakable visual recognition */
  badgeColor: string;
  /** Short 2–6 char code shown in emblem if number is text */
  shortCode?: string;
  featured?: boolean;
  isCustom?: boolean;
  source?: 'default' | 'do-m3u' | 'sports-m3u' | 'religiosos-m3u' | 'custom';
}

export interface AppSettings {
  darkMode: boolean;
  fontScale: FontScale;
}
