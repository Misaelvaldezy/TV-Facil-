import React from 'react';
import {WifiOff} from 'lucide-react';
import {useOnlineStatus} from '../hooks/usePWAInstall';

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="bg-amber-600 text-white px-4 py-3 text-center font-bold text-base flex items-center justify-center gap-2.5"
    >
      <WifiOff className="w-5 h-5 shrink-0" />
      <span>Sin conexión a internet — Revise su Wi-Fi para ver los canales en vivo.</span>
    </div>
  );
};
