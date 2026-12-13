/**
 * Sheep vs Cow: Animal Territory Battle
 * Main Game Controller & Viewport Manager
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { TitleScreen } from './components/TitleScreen';
import { BattlefieldCanvas } from './components/BattlefieldCanvas';
import { BattleHUD } from './components/BattleHUD';
import { EvolutionModal } from './components/EvolutionModal';
import { ResultsModal } from './components/ResultsModal';
import { CollectionModal } from './components/CollectionModal';
import { GodotExportModal } from './components/GodotExportModal';
import { PauseModal } from './components/PauseModal';
import { LanLobbyModal, LanLobbyStatus } from './components/LanLobbyModal';
import { BattleSimulation, NUM_LANES } from './game/simulation';
import { LocalAIOpponent } from './game/ai';
import { applyBattleState, captureBattleState, LanRoomClient, LanRoomMessage } from './game/lanRoom';
import { StorageManager } from './game/storage';
import { sound } from './game/audio';
import {
  GameSaveData,
  EvolutionSummary,
  MatchStats,
  Faction,
  Team,
} from './game/types';
import { Smartphone, Monitor } from 'lucide-react';

type ScreenState = 'TITLE_MENU' | 'PLAYING';
type BattleMode = 'SOLO' | 'LOCAL' | 'LAN_HOST' | 'LAN_GUEST';

export default function App() {
  const [saveData, setSaveData] = useState<GameSaveData>(() => StorageManager.load());
  const [screenState, setScreenState] = useState<ScreenState>('TITLE_MENU');
  const [battleMode, setBattleMode] = useState<BattleMode>('SOLO');

  // Modals state
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const isPausedRef = useRef(false);
  isPausedRef.current = isPaused;
  const [activeEvolution, setActiveEvolution] = useState<EvolutionSummary | null>(null);
  const [matchResults, setMatchResults] = useState<MatchStats | null>(null);
  const [showCollection, setShowCollection] = useState<boolean>(false);
  const [showGodotModal, setShowGodotModal] = useState<boolean>(false);
  const [isMobileFrame, setIsMobileFrame] = useState<boolean>(true);
  const [showLanLobby, setShowLanLobby] = useState(false);
  const [lanStatus, setLanStatus] = useState<LanLobbyStatus>('idle');
  const [lanRole, setLanRole] = useState<'HOST' | 'GUEST' | null>(null);
  const [lanRoomCode, setLanRoomCode] = useState('');
  const [lanHostUrls, setLanHostUrls] = useState<string[]>([]);
  const [lanError, setLanError] = useState('');

  // Lane selection for the next random animal in the deployment queue.
  const [selectedLane, setSelectedLane] = useState<number>(2);

  // References to active simulation and AI
  const simulationRef = useRef<BattleSimulation | null>(null);
  const aiRef = useRef<LocalAIOpponent | null>(null);
  const lanClientRef = useRef<LanRoomClient | null>(null);
  const networkSnapshotTimer = useRef(0);
  const battleModeRef = useRef<BattleMode>('SOLO');
  const hudUpdateTick = useRef<number>(0);
  const [, forceRender] = useState({});

  // Initialize Audio settings on load
  useEffect(() => {
    sound.setMuted(!saveData.soundEnabled);
  }, [saveData.soundEnabled]);

  // Start an authoritative battle locally; LAN guests only render host snapshots.
  const startNewBattle = useCallback((mode: BattleMode = 'SOLO', hostFaction: Faction = saveData.selectedFaction) => {
    const sim = new BattleSimulation(hostFaction);
    sim.lowEffectsMode = Boolean(saveData.lowEffectsMode);
    const ai = mode === 'SOLO' ? new LocalAIOpponent(sim, saveData.aiDifficulty) : null;

    sim.onEvolutionTriggered = (summary: EvolutionSummary, team: Team) => {
      if (mode === 'LAN_HOST' && team === 'ENEMY') {
        // Player two initiated this evolution: deliver its dialog only to them.
        lanClientRef.current?.send({ type: 'evolution', summary });
        return;
      }
      setActiveEvolution(summary);
      // A LAN host keeps the authoritative battle running for the remote player
      // while the local evolution dialog is open on the host's screen.
      if (mode !== 'LAN_HOST') setIsPaused(true);
    };

    sim.onMatchEnd = (stats: MatchStats) => {
      if (mode === 'SOLO' || mode === 'LAN_HOST') {
        const hostWon = stats.winner === 'PLAYER';
        if (mode === 'SOLO') {
          const updatedSave = StorageManager.recordMatch(hostWon, stats.coinsEarned, stats.durationSec);
          setSaveData(updatedSave);
        }
      }
      setMatchResults(stats);
      setIsPaused(true);
      if (mode === 'LAN_HOST') lanClientRef.current?.send({ type: 'match-end', stats });
    };

    simulationRef.current = sim;
    aiRef.current = ai;
    setBattleMode(mode);
    battleModeRef.current = mode;
    networkSnapshotTimer.current = 0;

    setSelectedLane(2);
    setIsPaused(false);
    setActiveEvolution(null);
    setMatchResults(null);
    setScreenState('PLAYING');
  }, [saveData.selectedFaction, saveData.aiDifficulty, saveData.lowEffectsMode]);

  // Game Loop (60fps simulation step)
  useEffect(() => {
    if (screenState !== 'PLAYING') return;

    let animId: number;
    let lastTime = performance.now();

    const loop = (currentTime: number) => {
      const delta = (currentTime - lastTime) / 1000;
      lastTime = currentTime;

      const sim = simulationRef.current;
      const ai = aiRef.current;

      if (sim && battleMode !== 'LAN_GUEST' && !isPaused && !sim.isGameOver) {
        sim.step(delta);
        ai?.tick(delta);
        if (battleMode === 'LAN_HOST') {
          networkSnapshotTimer.current += delta;
          if (networkSnapshotTimer.current >= 0.1) {
            lanClientRef.current?.send({ type: 'state', state: captureBattleState(sim) });
            networkSnapshotTimer.current = 0;
          }
        }
      }

      // Throttle HUD react re-renders to ~15fps for smooth 60fps canvas performance
      hudUpdateTick.current += 1;
      if (hudUpdateTick.current % 4 === 0) {
        forceRender({});
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [screenState, isPaused, battleMode]);

  const controlledTeam: Team = battleMode === 'LAN_GUEST' ? 'ENEMY' : 'PLAYER';

  // Deploy for the local player, local second player, or remote LAN player.
  const handleDeploy = useCallback(
    (lane: number, team: Team = controlledTeam) => {
      const sim = simulationRef.current;
      if (!sim || isPaused || sim.isGameOver || (activeEvolution && team === 'PLAYER')) return;

      if (battleMode === 'LAN_GUEST') {
        if (team !== 'ENEMY') return;
        const remoteCardId = sim.getNextDeployment('ENEMY');
        if (!remoteCardId) return;
        const level = saveData.upgrades[remoteCardId] || 1;
        lanClientRef.current?.send({ type: 'deploy', lane, statMultiplier: 1.0 + (level - 1) * 0.08 });
        return;
      }

      if (battleMode === 'LAN_HOST' && team !== 'PLAYER') return;
      if (battleMode !== 'LOCAL' && team !== 'PLAYER') return;
      const cardId = sim.getNextDeployment(team);
      if (!cardId) return;
      const deployLane = sim.findAvailableDeploymentLane(team, lane, cardId);
      if (deployLane === null) return;
      const curLvl = team === 'PLAYER' ? (saveData.upgrades[cardId] || 1) : 1;
      const statMult = 1.0 + (curLvl - 1) * 0.08;

      sim.deployUnit(team, deployLane, cardId, statMult);
    },
    [activeEvolution, battleMode, controlledTeam, isPaused, saveData.upgrades]
  );

  // Lane click on canvas
  const handleLaneClick = (laneIndex: number) => {
    setSelectedLane(laneIndex);
    if (battleMode === 'LOCAL') return;
    handleDeploy(laneIndex);
  };

  // Trigger rare evolution from HUD
  const handleTriggerRareEvolution = useCallback(() => {
    const sim = simulationRef.current;
    if (!sim || isPaused || sim.isGameOver || activeEvolution) return;
    if (battleMode === 'LAN_GUEST') {
      lanClientRef.current?.send({ type: 'evolve', lane: selectedLane });
      return;
    }
    sim.triggerRareEvolution(controlledTeam, selectedLane, true);
  }, [activeEvolution, battleMode, controlledTeam, isPaused, selectedLane]);

  const handleOpponentDeploy = useCallback((lane: number = selectedLane) => {
    if (battleMode === 'LOCAL') handleDeploy(lane, controlledTeam === 'PLAYER' ? 'ENEMY' : 'PLAYER');
  }, [battleMode, controlledTeam, handleDeploy, selectedLane]);

  const handleOpponentEvolution = useCallback(() => {
    if (battleMode !== 'LOCAL') return;
    const sim = simulationRef.current;
    if (!sim || isPaused || sim.isGameOver) return;
    sim.triggerRareEvolution(controlledTeam === 'PLAYER' ? 'ENEMY' : 'PLAYER', selectedLane);
  }, [battleMode, controlledTeam, isPaused, selectedLane]);

  const handleLanMessage = useCallback((message: LanRoomMessage) => {
    if (message.type === 'room-created') {
      setLanRole('HOST');
      setLanRoomCode(String(message.code ?? ''));
      setLanHostUrls(Array.isArray(message.hostUrls) ? message.hostUrls.map(String) : []);
      setLanStatus('waiting');
    } else if (message.type === 'room-joined') {
      setLanRole('GUEST');
      setLanRoomCode(String(message.code ?? ''));
      setLanStatus('joined');
    } else if (message.type === 'opponent-joined') {
      setLanStatus('ready');
    } else if (message.type === 'opponent-left') {
      setLanStatus('waiting');
      setLanError('Player two disconnected. They can rejoin using the same room code.');
    } else if (message.type === 'host-left') {
      setLanError('The host ended the room.');
      setLanStatus('idle');
      lanClientRef.current?.close();
      lanClientRef.current = null;
    } else if (message.type === 'error') {
      setLanError(String(message.message ?? 'Room connection failed.'));
      setLanStatus('idle');
    } else if (message.type === 'start-match') {
      const faction = message.playerFaction === 'COW' ? 'COW' : 'SHEEP';
      startNewBattle('LAN_GUEST', faction);
      setShowLanLobby(false);
    } else if (message.type === 'state' && battleModeRef.current === 'LAN_GUEST') {
      const sim = simulationRef.current;
      if (sim && message.state && typeof message.state === 'object') {
        applyBattleState(sim, message.state as Record<string, unknown>);
        forceRender({});
      }
    } else if (message.type === 'deploy' && battleModeRef.current === 'LAN_HOST') {
      const sim = simulationRef.current;
      const lane = Number(message.lane);
      const defId = sim?.getNextDeployment('ENEMY');
      const multiplier = Number(message.statMultiplier);
      const statMultiplier = Number.isFinite(multiplier) ? Math.max(1, Math.min(1.4, multiplier)) : 1;
      if (sim && !isPausedRef.current && !sim.isGameOver && Number.isInteger(lane) && lane >= 0 && lane < NUM_LANES && defId) {
        const deployLane = sim.findAvailableDeploymentLane('ENEMY', lane, defId);
        if (deployLane !== null) sim.deployUnit('ENEMY', deployLane, defId, statMultiplier);
      }
    } else if (message.type === 'evolve' && battleModeRef.current === 'LAN_HOST') {
      const sim = simulationRef.current;
      const lane = Number(message.lane);
      if (sim && !isPausedRef.current && !sim.isGameOver && Number.isInteger(lane) && lane >= 0 && lane < NUM_LANES) {
        // The guest explicitly requested this evolve, so relay its dialog only
        // after the authoritative simulation confirms the evolution succeeded.
        sim.triggerRareEvolution('ENEMY', lane, true);
      }
    } else if (message.type === 'evolution' && battleModeRef.current === 'LAN_GUEST') {
      setActiveEvolution(message.summary as EvolutionSummary);
      setIsPaused(true);
    } else if (message.type === 'match-end' && battleModeRef.current === 'LAN_GUEST') {
      const hostStats = message.stats as MatchStats;
      setMatchResults({
        ...hostStats,
        winner: hostStats.winner === 'PLAYER' ? 'ENEMY' : 'PLAYER',
        playerTerritoryLeft: hostStats.enemyTerritoryLeft,
        enemyTerritoryLeft: hostStats.playerTerritoryLeft,
      });
      setIsPaused(true);
    }
  }, [startNewBattle]);

  const connectLanRoom = useCallback(async (action: 'create-room' | 'join-room', code?: string) => {
    lanClientRef.current?.close();
    const client = new LanRoomClient();
    client.onMessage = handleLanMessage;
    lanClientRef.current = client;
    setLanError('');
    setLanStatus('connecting');
    try {
      await client.connect(action, code);
    } catch (error) {
      setLanError(error instanceof Error ? error.message : 'Could not connect to the LAN room server.');
      setLanStatus('idle');
      client.close();
      if (lanClientRef.current === client) lanClientRef.current = null;
    }
  }, [handleLanMessage]);

  const startLanMatch = useCallback(() => {
    if (lanRole !== 'HOST') return;
    const faction = saveData.selectedFaction;
    startNewBattle('LAN_HOST', faction);
    lanClientRef.current?.send({ type: 'start-match', playerFaction: faction });
    const sim = simulationRef.current;
    if (sim) lanClientRef.current?.send({ type: 'state', state: captureBattleState(sim) });
    setShowLanLobby(false);
  }, [lanRole, saveData.selectedFaction, startNewBattle]);

  const closeLanLobby = useCallback(() => {
    setShowLanLobby(false);
    if (screenState !== 'PLAYING') {
      lanClientRef.current?.close();
      lanClientRef.current = null;
      setLanRole(null);
      setLanStatus('idle');
    }
  }, [screenState]);

  const returnToMainMenu = useCallback(() => {
    lanClientRef.current?.close();
    lanClientRef.current = null;
    setLanRole(null);
    setLanStatus('idle');
    setShowLanLobby(false);
    setMatchResults(null);
    setIsPaused(false);
    setScreenState('TITLE_MENU');
    setBattleMode('SOLO');
    battleModeRef.current = 'SOLO';
  }, []);

  const handlePlayAgain = useCallback(() => {
    if (battleMode === 'SOLO') startNewBattle('SOLO');
    else if (battleMode === 'LOCAL') startNewBattle('LOCAL');
    else if (battleMode === 'LAN_HOST') startLanMatch();
    else {
      setMatchResults(null);
      setIsPaused(false);
      setScreenState('TITLE_MENU');
      setShowLanLobby(true);
      setLanStatus('joined');
    }
  }, [battleMode, startLanMatch, startNewBattle]);

  const handleRestartMatch = useCallback(() => {
    if (battleMode === 'LAN_GUEST') return;
    if (battleMode === 'LAN_HOST') {
      startLanMatch();
      return;
    }
    startNewBattle(battleMode);
  }, [battleMode, startLanMatch, startNewBattle]);

  useEffect(() => () => lanClientRef.current?.close(), []);

  // Keyboard controls
  useEffect(() => {
    if (screenState !== 'PLAYING') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (!activeEvolution && !matchResults) {
          setIsPaused((prev) => !prev);
        }
      } else if (e.key >= '1' && e.key <= '5') {
        const idx = parseInt(e.key, 10) - 1;
        setSelectedLane(idx);
      } else if (e.key === ' ' || e.key === 'Enter') {
        handleDeploy(selectedLane);
      } else if (e.key === 'e' || e.key === 'E') {
        handleTriggerRareEvolution();
      } else if (e.key === 'ArrowLeft') {
        setSelectedLane((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'ArrowRight') {
        setSelectedLane((prev) => Math.min(NUM_LANES - 1, prev + 1));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screenState,
    selectedLane,
    handleDeploy,
    handleTriggerRareEvolution,
    activeEvolution,
    matchResults,
  ]);

  return (
    <div className="app-viewport relative bg-slate-950 text-white overflow-hidden flex flex-col items-center justify-center">
      {/* Title Screen View */}
      {screenState === 'TITLE_MENU' && (
        <TitleScreen
          saveData={saveData}
          onStartGame={() => startNewBattle('SOLO')}
          onStartLocalGame={() => startNewBattle('LOCAL')}
          onOpenLanLobby={() => {
            setLanError('');
            setLanRole(null);
            setLanRoomCode('');
            setLanStatus('idle');
            setShowLanLobby(true);
          }}
          onOpenCollection={() => setShowCollection(true)}
          onOpenGodotModal={() => setShowGodotModal(true)}
          onUpdateSave={(updated) => setSaveData(updated)}
        />
      )}

      {/* Playing Active Battle View */}
      {screenState === 'PLAYING' && simulationRef.current && (
        <div className="relative w-full h-full min-h-0 flex items-center justify-center bg-gradient-to-b from-slate-950 via-emerald-950/30 to-slate-950">
          {/* Framed Viewport Container */}
          <div
            className={`relative flex items-center justify-center transition-all ${
              isMobileFrame
                ? 'w-full max-w-[490px] h-full max-h-[960px] p-1 sm:p-2'
                : 'w-full h-full min-h-0'
            }`}
          >
            {/* Viewport Aspect Mode Toggle in Desktop Corner */}
            <div className="absolute top-3 right-3 z-30 hidden sm:flex items-center gap-1.5 bg-slate-900/80 backdrop-blur-md px-2 py-1 rounded-xl border border-slate-800 text-xs">
              <button
                onClick={() => setIsMobileFrame(true)}
                className={`p-1 rounded-lg transition-colors cursor-pointer ${
                  isMobileFrame ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
                title="Mobile Phone Viewport"
              >
                <Smartphone className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsMobileFrame(false)}
                className={`p-1 rounded-lg transition-colors cursor-pointer ${
                  !isMobileFrame ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
                title="Full Viewport"
              >
                <Monitor className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* 2.5D Canvas Battlefield */}
            <BattlefieldCanvas
              simulation={simulationRef.current}
              selectedLane={selectedLane}
              onLaneClick={handleLaneClick}
            />

            {/* Low-Occlusion Touch/Click Battle HUD */}
            <BattleHUD
              simulation={simulationRef.current}
              selectedLane={selectedLane}
              controlledTeam={controlledTeam}
              onLaunchNext={() => handleDeploy(selectedLane)}
              onLaunchOpponent={battleMode === 'LOCAL' ? () => handleOpponentDeploy() : undefined}
              onTriggerOpponentEvolution={battleMode === 'LOCAL' ? handleOpponentEvolution : undefined}
              onTriggerRareEvolution={handleTriggerRareEvolution}
              onPause={() => setIsPaused(true)}
            />
          </div>
        </div>
      )}

      {/* Evolution Cutscene Overlay Modal */}
      <EvolutionModal
        summary={activeEvolution}
        onClose={() => {
          setActiveEvolution(null);
          setIsPaused(false);
        }}
      />

      {/* Match Results Modal */}
      <ResultsModal
        stats={matchResults}
        playerFaction={battleMode === 'LAN_GUEST' ? simulationRef.current?.enemyFaction ?? saveData.selectedFaction : saveData.selectedFaction}
        opponentFaction={battleMode === 'LAN_GUEST' ? simulationRef.current?.playerFaction ?? 'COW' : simulationRef.current?.enemyFaction ?? 'COW'}
        onPlayAgain={handlePlayAgain}
        onOpenCollection={() => {
          setShowCollection(true);
        }}
          onMainMenu={returnToMainMenu}
      />

      {/* Animal Collection & Evolution Tree Modal */}
      {showCollection && (
        <CollectionModal
          saveData={saveData}
          onUpdateSave={(updated) => setSaveData(updated)}
          onClose={() => setShowCollection(false)}
        />
      )}

      {/* Godot 4 Android Architecture Modal */}
      {showGodotModal && <GodotExportModal onClose={() => setShowGodotModal(false)} />}

      {showLanLobby && (
        <LanLobbyModal
          status={lanStatus}
          role={lanRole}
          roomCode={lanRoomCode}
          hostUrls={lanHostUrls}
          error={lanError}
          onCreateRoom={() => void connectLanRoom('create-room')}
          onJoinRoom={(code) => void connectLanRoom('join-room', code)}
          onStartMatch={startLanMatch}
          onClose={closeLanLobby}
        />
      )}

      {/* Pause Modal */}
      {isPaused && !activeEvolution && !matchResults && screenState === 'PLAYING' && (
        <PauseModal
          soundEnabled={saveData.soundEnabled}
          onToggleSound={() => {
            const next = !saveData.soundEnabled;
            sound.setMuted(!next);
            const updated = { ...saveData, soundEnabled: next };
            StorageManager.save(updated);
            setSaveData(updated);
          }}
          onResume={() => setIsPaused(false)}
              onRestart={battleMode === 'LAN_GUEST' ? undefined : handleRestartMatch}
          restartUnavailableMessage={battleMode === 'LAN_GUEST' ? 'The room host controls match restarts.' : undefined}
          onQuitToMenu={returnToMainMenu}
        />
      )}
    </div>
  );
}
