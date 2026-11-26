import React, {useState} from 'react';
import {
  CheckCircle2,
  Download,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Sun,
  Trash2,
  Tv,
  Type,
  X,
} from 'lucide-react';
import type {AppSettings, Channel, ChannelCategory, FontScale} from '../types/channel';

interface FamilySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  channels: Channel[];
  isSyncing: boolean;
  syncStatusMessage: string;
  onRefreshPlaylists: () => Promise<void>;
  onAddChannel: (channel: Channel) => void;
  onRemoveChannel: (channelId: string) => void;
  onResetDefaults: () => void;
  pwaInstall: {
    isInstallable: boolean;
    isInstalled: boolean;
    isIOS: boolean;
    install: () => Promise<boolean>;
  };
}

export const FamilySettingsModal: React.FC<FamilySettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  channels,
  isSyncing,
  syncStatusMessage,
  onRefreshPlaylists,
  onAddChannel,
  onRemoveChannel,
  onResetDefaults,
  pwaInstall,
}) => {
  const [name, setName] = useState('');
  const [country, setCountry] = useState('República Dominicana');
  const [category, setCategory] = useState<ChannelCategory>('dominicano');
  const [streamUrl, setStreamUrl] = useState('');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  if (!isOpen) return null;

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    const cleanName = name.trim();
    const cleanUrl = streamUrl.trim();

    if (!cleanName) {
      setFormError('Escriba el nombre del canal.');
      return;
    }
    if (!/^https?:\/\/.+/i.test(cleanUrl)) {
      setFormError('El enlace debe comenzar con http:// o https:// (formato .m3u8).');
      return;
    }

    const newChannel: Channel = {
      id: `custom-${Date.now()}`,
      number: String(channels.length + 1),
      name: cleanName,
      country: country.trim() || 'República Dominicana',
      category,
      description: 'Canal agregado manualmente',
      streamUrl: cleanUrl,
      badgeColor: category === 'religioso' ? '#0369A1' : '#1D4ED8',
      isCustom: true,
      source: 'custom',
    };

    onAddChannel(newChannel);
    setName('');
    setStreamUrl('');
    setFormSuccess(`Se agregó «${cleanName}» al inicio de la lista.`);
  };

  const customChannels = channels.filter((c) => c.isCustom);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ajustes de TV Fácil"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div>
            <h2 className="font-display font-extrabold text-xl sm:text-2xl text-slate-900 dark:text-white">
              Ajustes y Control Onn TV
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Listas m3u.cl, tamaño de texto y uso con control remoto
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ajustes"
            className="min-w-[48px] min-h-[48px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 transition-colors shrink-0"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-6 space-y-8">
          {/* 1. Onn TV Box Remote Guide */}
          <section className="space-y-3">
            <div className="flex items-center gap-2.5">
              <Tv className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0" />
              <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                1. Botones del control remoto Onn TV Box
              </h3>
            </div>
            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-4 sm:p-5 space-y-2 text-base text-slate-700 dark:text-slate-200">
              <p>
                <strong>Al abrir la app:</strong> arranca directo en pantalla completa en el <strong>último canal visto</strong>.
              </p>
              <p>
                <strong>CH+ / CH- o Flechas (▲ ▼ ◀ ▶):</strong> cambian al canal siguiente o anterior al instante.
              </p>
              <p>
                <strong>Botón OK o Atrás:</strong> abre la lista de canales (Todos y Favoritos).
              </p>
              <p>
                <strong>En la lista:</strong> use las flechas para elegir un canal y presione <strong>OK</strong> para verlo agrandado.
              </p>
            </div>
          </section>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* 2. Sync m3u.cl Playlists */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                  2. Listas cargadas ({channels.length} canales)
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  m3u.cl/lista/DO.m3u · iptv-org sports.m3u · m3u.cl/lista/religiosos.m3u
                </p>
              </div>
              <button
                type="button"
                onClick={onRefreshPlaylists}
                disabled={isSyncing}
                className="min-h-[48px] px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold text-sm inline-flex items-center gap-2 transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw className={`w-4 h-4 shrink-0 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'Actualizando...' : 'Actualizar listas ahora'}</span>
              </button>
            </div>
            {syncStatusMessage && (
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                {syncStatusMessage}
              </p>
            )}
          </section>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* 3. Visual Comfort */}
          <section className="space-y-4">
            <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              3. Comodidad visual para leer mejor
            </h3>

            <div className="space-y-2.5">
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                Tamaño de las letras y botones
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    {id: 'normal', label: 'Normal'},
                    {id: 'grande', label: 'Grande'},
                    {id: 'extra', label: 'Muy grande'},
                  ] as {id: FontScale; label: string}[]
                ).map((opt) => {
                  const active = settings.fontScale === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateSettings({...settings, fontScale: opt.id})}
                      className={`min-h-[52px] px-3 rounded-xl font-bold text-base flex items-center justify-center gap-2 border-2 transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-500'
                      }`}
                    >
                      <Type className="w-4 h-4 shrink-0" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">
                Brillo de pantalla
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({...settings, darkMode: false})}
                  className={`min-h-[52px] px-4 rounded-xl font-bold text-base flex items-center justify-center gap-2.5 border-2 transition-colors whitespace-nowrap ${
                    !settings.darkMode
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-500'
                  }`}
                >
                  <Sun className="w-5 h-5 shrink-0" />
                  <span>Día (Claro)</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({...settings, darkMode: true})}
                  className={`min-h-[52px] px-4 rounded-xl font-bold text-base flex items-center justify-center gap-2.5 border-2 transition-colors whitespace-nowrap ${
                    settings.darkMode
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-500'
                  }`}
                >
                  <Moon className="w-5 h-5 shrink-0" />
                  <span>Noche (Oscuro)</span>
                </button>
              </div>
            </div>
          </section>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* 4. Install as App / APK for Onn TV Box */}
          <section className="space-y-3">
            <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              4. Instalar como App / APK en el Onn TV Box
            </h3>

            {pwaInstall.isInstalled ? (
              <div className="flex items-center gap-3 p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 font-semibold">
                <CheckCircle2 className="w-6 h-6 shrink-0" />
                <span>TV Fácil ya está instalada en este dispositivo.</span>
              </div>
            ) : pwaInstall.isInstallable ? (
              <button
                type="button"
                onClick={pwaInstall.install}
                className="w-full min-h-[56px] px-5 rounded-2xl bg-blue-700 hover:bg-blue-800 text-white font-display font-bold text-lg flex items-center justify-center gap-3 shadow-sm transition-colors"
              >
                <Download className="w-6 h-6 shrink-0" />
                <span>Instalar TV Fácil ahora</span>
              </button>
            ) : null}

            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-4 text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed space-y-2">
              <p>
                Para generar el archivo <strong>.APK</strong> e instalarlo en el TV Box Onn (usando <em>Downloader</em> o USB), copie la dirección publicada de esta aplicación y péguela en <strong>pwabuilder.com</strong> para descargar el paquete Android APK listo para instalar.
              </p>
            </div>
          </section>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* 5. Add Custom Channel */}
          <section className="space-y-4">
            <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              5. Agregar un canal manualmente
            </h3>

            <form onSubmit={handleAddCustom} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nombre del canal"
                  className="min-h-[48px] px-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-base text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="País (ej. República Dominicana)"
                  className="min-h-[48px] px-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-base text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ChannelCategory)}
                  className="min-h-[48px] px-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-base text-slate-900 dark:text-white"
                >
                  <option value="dominicano">General</option>
                  <option value="deportes">Deportes</option>
                  <option value="noticias">Noticias</option>
                  <option value="religioso">Religioso</option>
                  <option value="cultura">Cultura</option>
                </select>
                <input
                  type="url"
                  value={streamUrl}
                  onChange={(e) => setStreamUrl(e.target.value)}
                  placeholder="Enlace https://.../playlist.m3u8"
                  className="sm:col-span-2 min-h-[48px] px-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-base text-slate-900 dark:text-white"
                />
              </div>

              {formError && (
                <p className="text-sm font-semibold text-red-700 dark:text-red-400">
                  {formError}
                </p>
              )}
              {formSuccess && (
                <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                  {formSuccess}
                </p>
              )}

              <button
                type="submit"
                className="min-h-[50px] px-5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold text-base inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Plus className="w-5 h-5 shrink-0" />
                <span>Guardar canal</span>
              </button>
            </form>

            {customChannels.length > 0 && (
              <div className="pt-2 space-y-2">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Canales agregados manualmente ({customChannels.length})
                </p>
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                  {customChannels.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-3 px-4 py-3 bg-white dark:bg-slate-900"
                    >
                      <span className="font-semibold text-slate-900 dark:text-white truncate">
                        {c.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveChannel(c.id)}
                        className="min-h-[40px] px-3 rounded-lg text-sm font-bold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <Trash2 className="w-4 h-4 shrink-0" />
                        <span>Quitar</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={onResetDefaults}
                className="min-h-[44px] px-4 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-2 transition-colors"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>Restaurar canales originales</span>
              </button>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[54px] rounded-2xl bg-slate-900 dark:bg-blue-700 hover:bg-slate-800 dark:hover:bg-blue-600 text-white font-display font-bold text-lg transition-colors"
          >
            Listo, volver a los canales
          </button>
        </div>
      </div>
    </div>
  );
};
