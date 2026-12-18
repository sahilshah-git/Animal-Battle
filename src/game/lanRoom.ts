import { Capacitor, registerPlugin } from '@capacitor/core';
import { BattleSimulation } from './simulation';

const ROOM_PATH = '/__sheep_cow_lan_room';
export const DEFAULT_NATIVE_LAN_PORT = 8765;

interface NativeLanRoomPlugin {
  startServer(options?: { port?: number }): Promise<{ port: number; ips: string[]; hostUrls: string[] }>;
  stopServer(): Promise<{ stopped: boolean }>;
}

const NativeLanRoom = registerPlugin<NativeLanRoomPlugin>('LanRoom');

export function isNativeLanSupported(): boolean {
  return Capacitor.isNativePlatform();
}

export async function stopNativeLanServer(): Promise<void> {
  if (!isNativeLanSupported()) return;
  try {
    await NativeLanRoom.stopServer();
  } catch {
    // Ignore shutdown errors if the server was not running.
  }
}

export function buildLanWsUrl(rawHost?: string): string {
  const trimmed = rawHost?.trim() ?? '';
  if (!trimmed) {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${protocol}//${window.location.host}${ROOM_PATH}`;
  }

  let protocol: 'ws:' | 'wss:' = 'ws:';
  let hostPart = trimmed;

  if (/^https:\/\//i.test(hostPart) || /^wss:\/\//i.test(hostPart)) {
    protocol = 'wss:';
    hostPart = hostPart.replace(/^(https|wss):\/\//i, '');
  } else if (/^http:\/\//i.test(hostPart) || /^ws:\/\//i.test(hostPart)) {
    protocol = 'ws:';
    hostPart = hostPart.replace(/^(http|ws):\/\//i, '');
  }

  // Strip any trailing path/query/hash the user may have pasted.
  hostPart = hostPart.split(/[/?#]/)[0].trim();

  // Default to the APK embedded server port when no port is given on ws://
  if (protocol === 'ws:' && !hostPart.includes(':')) {
    hostPart = `${hostPart}:${DEFAULT_NATIVE_LAN_PORT}`;
  }

  return `${protocol}//${hostPart}${ROOM_PATH}`;
}

export type LanRoomMessage = {
  type: string;
  [key: string]: unknown;
};

export class LanRoomClient {
  private socket: WebSocket | null = null;
  public onMessage?: (message: LanRoomMessage) => void;

  public async connect(action: 'create-room' | 'join-room', code?: string, hostAddress?: string): Promise<void> {
    let wsUrl: string;
    let fallbackHostUrls: string[] = [];

    if (action === 'create-room' && isNativeLanSupported()) {
      const serverInfo = await NativeLanRoom.startServer({ port: DEFAULT_NATIVE_LAN_PORT });
      wsUrl = `ws://127.0.0.1:${serverInfo.port}${ROOM_PATH}`;
      fallbackHostUrls = serverInfo.hostUrls ?? [];
    } else if (action === 'join-room' && isNativeLanSupported() && !hostAddress?.trim()) {
      throw new Error('Enter the host phone’s Wi-Fi address (for example: 192.168.1.5:8765).');
    } else {
      wsUrl = buildLanWsUrl(hostAddress);
    }

    return new Promise((resolve, reject) => {
      let socket: WebSocket;
      try {
        socket = new WebSocket(wsUrl);
      } catch {
        reject(new Error('Invalid host address. Use an IP like 192.168.1.5:8765.'));
        return;
      }

      this.socket = socket;
      let opened = false;

      socket.onopen = () => {
        opened = true;
        socket.send(JSON.stringify(action === 'create-room' ? { type: action } : { type: action, code }));
        resolve();
      };
      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(String(event.data)) as LanRoomMessage;
          if (message.type === 'room-created' && fallbackHostUrls.length > 0) {
            const urls = Array.isArray(message.hostUrls) ? message.hostUrls : [];
            if (urls.length === 0) message.hostUrls = fallbackHostUrls;
          }
          if (message.type === 'error' && !opened) reject(new Error(String(message.message)));
          this.onMessage?.(message);
        } catch {
          // Ignore malformed messages from a disconnected or outdated peer.
        }
      };
      socket.onerror = () => {
        if (!opened) {
          reject(
            new Error(
              isNativeLanSupported()
                ? 'Could not connect to the host. Make sure both phones are on the same Wi-Fi or hotspot and the host address matches.'
                : 'Could not connect to the room server. Open the game from the host device’s Wi-Fi address.'
            )
          );
        }
      };
      socket.onclose = () => {
        if (!opened) reject(new Error('Room connection closed before it was ready.'));
      };
    });
  }

  public send(message: LanRoomMessage): void {
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(message));
  }

  public close(): void {
    this.socket?.close();
    this.socket = null;
  }
}

export function captureBattleState(sim: BattleSimulation) {
  return JSON.parse(JSON.stringify({
    playerFaction: sim.playerFaction,
    enemyFaction: sim.enemyFaction,
    playerTerritory: sim.playerTerritory,
    enemyTerritory: sim.enemyTerritory,
    playerEnergy: sim.playerEnergy,
    enemyEnergy: sim.enemyEnergy,
    maxEnergy: sim.maxEnergy,
    energyRegenRate: sim.energyRegenRate,
    playerRareMeter: sim.playerRareMeter,
    enemyRareMeter: sim.enemyRareMeter,
    rareMeterMax: sim.rareMeterMax,
    nextRareId: sim.nextRareId,
    cooldowns: sim.cooldowns,
    deployCooldowns: sim.deployCooldowns,
    deploymentQueues: sim.deploymentQueues,
    playerUnits: sim.playerUnits,
    enemyUnits: sim.enemyUnits,
    particles: sim.particles,
    floatingTexts: sim.floatingTexts,
    screenShake: sim.screenShake,
    isLegendaryField: sim.isLegendaryField,
    legendaryTheme: sim.legendaryTheme,
    arenaTransitionTimer: sim.arenaTransitionTimer,
    arenaTransitionMax: sim.arenaTransitionMax,
    arenaTransitionOrigin: sim.arenaTransitionOrigin,
    isGameOver: sim.isGameOver,
    lowEffectsMode: sim.lowEffectsMode,
    matchDuration: sim.matchDuration,
    unitsDeployedCount: sim.unitsDeployedCount,
    unitsDefeatedCount: sim.unitsDefeatedCount,
    evolutionsTriggeredCount: sim.evolutionsTriggeredCount,
  }));
}

export function applyBattleState(sim: BattleSimulation, state: Record<string, unknown>): void {
  Object.assign(sim, state);
}
