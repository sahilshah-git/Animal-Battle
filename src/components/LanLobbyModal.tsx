import React, { useState } from 'react';
import { Copy, Wifi, Users, X } from 'lucide-react';
import { isNativeLanSupported } from '../game/lanRoom';

export type LanLobbyStatus = 'idle' | 'connecting' | 'waiting' | 'ready' | 'joined';

const HOST_ADDRESS_STORAGE_KEY = 'sheep_cow_lan_host';

interface LanLobbyModalProps {
  status: LanLobbyStatus;
  role: 'HOST' | 'GUEST' | null;
  roomCode: string;
  hostUrls: string[];
  error: string;
  onCreateRoom: () => void;
  onJoinRoom: (code: string, hostAddress?: string) => void;
  onStartMatch: () => void;
  onClose: () => void;
}

export const LanLobbyModal: React.FC<LanLobbyModalProps> = ({
  status,
  role,
  roomCode,
  hostUrls,
  error,
  onCreateRoom,
  onJoinRoom,
  onStartMatch,
  onClose,
}) => {
  const isNative = isNativeLanSupported();
  const [codeInput, setCodeInput] = useState('');
  const [hostInput, setHostInput] = useState(() => {
    try {
      return localStorage.getItem(HOST_ADDRESS_STORAGE_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [copiedUrl, setCopiedUrl] = useState('');
  const busy = status === 'connecting';

  const copyHostUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      window.setTimeout(() => setCopiedUrl(''), 1500);
    } catch {
      // The link is still visible for manual copying when clipboard access is unavailable.
    }
  };

  const handleJoin = () => {
    const trimmedHost = hostInput.trim();
    try {
      if (trimmedHost) localStorage.setItem(HOST_ADDRESS_STORAGE_KEY, trimmedHost);
    } catch {
      // Ignore storage errors in restricted WebViews.
    }
    onJoinRoom(codeInput, trimmedHost || undefined);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-950/85 backdrop-blur-md p-3" style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))', paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
      <div className="relative max-h-full w-full max-w-md overflow-y-auto overscroll-contain rounded-3xl border-2 border-sky-400/60 bg-gradient-to-b from-slate-900 to-slate-950 p-4 sm:p-6 shadow-2xl">
        <button onClick={onClose} className="absolute right-3 top-3 rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white" aria-label="Close multiplayer lobby">
          <X className="h-5 w-5" />
        </button>
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-sky-300/50 bg-sky-500/20 text-sky-200">
            <Wifi className="h-6 w-6" />
          </div>
          <div>
            <h2 className="font-game text-xl font-extrabold text-white">Same Wi-Fi Match</h2>
            <p className="text-xs text-slate-400">No internet account required</p>
          </div>
        </div>

        {status === 'idle' && (
          <div className="space-y-4">
            <button onClick={onCreateRoom} disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-300/70 bg-emerald-700/80 px-4 py-3 font-game font-extrabold text-white hover:bg-emerald-600 disabled:opacity-50">
              <Users className="h-5 w-5" /> Create Room
            </button>
            <div className="flex items-center gap-2">
              <div className="h-px flex-1 bg-slate-700" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">or join</span>
              <div className="h-px flex-1 bg-slate-700" />
            </div>
            <div className="space-y-2">
              <input
                value={hostInput}
                onChange={(event) => setHostInput(event.target.value)}
                placeholder={isNative ? 'Host Wi-Fi Address (e.g. 192.168.1.5:8765)' : 'Host Address (optional on web)'}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-center font-num text-sm font-bold text-sky-200 placeholder:text-slate-500 outline-none focus:border-sky-400"
              />
              <div className="flex gap-2">
                <input
                  value={codeInput}
                  onChange={(event) => setCodeInput(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5))}
                  placeholder="ROOM CODE"
                  maxLength={5}
                  className="min-w-0 flex-1 rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-center font-num text-lg font-extrabold tracking-[0.25em] text-white outline-none focus:border-sky-400"
                />
                <button
                  onClick={handleJoin}
                  disabled={codeInput.length !== 5 || (isNative && !hostInput.trim())}
                  className="rounded-2xl border border-sky-300/60 bg-sky-700 px-4 py-3 font-game font-bold text-white hover:bg-sky-600 disabled:opacity-40"
                >
                  Join
                </button>
              </div>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-400">
              {isNative
                ? 'Connect both phones to the same Wi-Fi (or turn on hotspot on the host phone). Tap Create Room on phone one, then enter its Host Wi-Fi Address and room code on phone two.'
                : 'Both devices must be on the same Wi-Fi. Open the host address or enter it above, then enter the room code.'}
            </p>
          </div>
        )}

        {busy && <div className="py-8 text-center font-game font-bold text-sky-200">Connecting on this Wi-Fi…</div>}

        {status === 'waiting' && role === 'HOST' && (
          <div className="space-y-4 text-center">
            <p className="text-sm text-slate-300">Share this room code with player two:</p>
            <div className="rounded-2xl border border-amber-300/50 bg-slate-950 py-4 font-num text-4xl font-black tracking-[0.3em] text-amber-300">{roomCode}</div>
            <div className="rounded-2xl border border-slate-700 bg-slate-950/70 p-3 text-left">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                {isNative ? 'Host Wi-Fi Address (enter on player two’s phone)' : 'Open this host address on both devices'}
              </p>
              {(hostUrls.length ? hostUrls : [window.location.origin]).map((url) => (
                <button key={url} onClick={() => void copyHostUrl(url)} className="mb-1 flex w-full items-center gap-2 break-all rounded-lg px-2 py-1 text-left font-num text-xs text-sky-200 hover:bg-slate-800">
                  <Copy className="h-3.5 w-3.5 shrink-0" /> {url}
                  {copiedUrl === url && <span className="ml-auto text-[10px] font-bold text-emerald-300">Copied</span>}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-400">Waiting for the other player to join…</p>
          </div>
        )}

        {status === 'ready' && role === 'HOST' && (
          <div className="space-y-4 text-center">
            <p className="font-game text-lg font-extrabold text-emerald-300">Player two joined!</p>
            <p className="text-sm text-slate-300">Room code <span className="font-num font-bold text-amber-300">{roomCode}</span></p>
            <button onClick={onStartMatch} className="w-full rounded-2xl border border-amber-200 bg-gradient-to-b from-amber-300 to-amber-600 px-4 py-3 font-game text-lg font-black text-slate-950 hover:brightness-110">Start Match</button>
          </div>
        )}

        {status === 'joined' && role === 'GUEST' && (
          <div className="space-y-3 py-5 text-center">
            <p className="font-game text-lg font-extrabold text-emerald-300">Room joined</p>
            <p className="text-sm text-slate-300">Room <span className="font-num font-bold text-amber-300">{roomCode}</span></p>
            <p className="text-xs text-slate-400">Waiting for the host to start the match…</p>
          </div>
        )}

        {error && <p className="mt-4 rounded-xl border border-rose-500/40 bg-rose-950/50 p-3 text-xs text-rose-200">{error}</p>}
      </div>
    </div>
  );
};
