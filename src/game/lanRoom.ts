import { BattleSimulation } from './simulation';

export type LanRoomMessage = {
  type: string;
  [key: string]: unknown;
};

export class LanRoomClient {
  private socket: WebSocket | null = null;
  public onMessage?: (message: LanRoomMessage) => void;

  public connect(action: 'create-room' | 'join-room', code?: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const socket = new WebSocket(`${protocol}//${window.location.host}/__sheep_cow_lan_room`);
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
          if (message.type === 'error' && !opened) reject(new Error(String(message.message)));
          this.onMessage?.(message);
        } catch {
          // Ignore malformed messages from a disconnected or outdated peer.
        }
      };
      socket.onerror = () => {
        if (!opened) reject(new Error('Could not connect to the room server. Open the game from the host device’s Wi-Fi address.'));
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
