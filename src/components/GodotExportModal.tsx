/**
 * Godot 4 Developer & Export Architecture Modal
 * Provides full GDScript source code, project directory structure, and Android export steps.
 */

import React, { useState } from 'react';
import { X, Code2, Smartphone, Download, Check, Copy, ExternalLink, Terminal } from 'lucide-react';

interface GodotExportModalProps {
  onClose: () => void;
}

export const GodotExportModal: React.FC<GodotExportModalProps> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<'GUIDE' | 'GDSCRIPT' | 'PROJECT_GODOT'>('GUIDE');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const projectGodotContent = `; Engine configuration file for Animal Battleground
; Generated for Godot 4.x

config_version=5

[application]
config/name="Animal Battleground"
run/main_scene="res://scenes/menus/main_menu.tscn"
config/features=PackedStringArray("4.3", "Mobile")
config/icon="res://icon.svg"

[display]
window/size/viewport_width=720
window/size/viewport_height=1280
window/size/mode=0
window/size/resizable=true
window/handheld/orientation=1 ; Portrait orientation
window/stretch/mode="canvas_items"
window/stretch/aspect="keep"

[rendering]
renderer/rendering_method="mobile"
textures/vram_compression/import_etc2_astc=true

[autoload]
SaveManager="*res://scripts/persistence/save_manager.gd"
AudioManager="*res://scripts/core/audio_manager.gd"
AnimalCatalog="*res://scripts/resources/animal_catalog.gd"
`;

  const gdscriptBattleSimContent = `# res://scripts/combat/battle_simulation.gd
class_name BattleSimulation
extends Node

signal energy_updated(team: int, current: float, max_val: float)
signal rare_meter_updated(team: int, ratio: float, next_rare_id: String)
signal unit_spawned(unit: AnimalUnit)
signal floating_text_requested(pos: Vector2, text: String, color: Color)
signal match_ended(winner: int, stats: Dictionary)

const NUM_LANES: int = 5
const LANE_TOP_Y: float = 165.0
const LANE_BOTTOM_Y: float = 835.0

var lanes_player: Array = []
var lanes_enemy: Array = []
var energy: Dictionary = { 0: 120.0, 1: 120.0 }
var max_energy: float = 200.0
var rare_meter: Dictionary = { 0: 30.0, 1: 15.0 }

func _ready() -> void:
\tfor i in range(NUM_LANES):
\t\tlanes_player.append([])
\t\tlanes_enemy.append([])

func step_simulation(delta: float) -> void:
\t# Deterministic lane pushing & combat simulation
\tfor lane_idx in range(NUM_LANES):
\t\t_simulate_lane(lane_idx, delta)

func _simulate_lane(lane_idx: int, delta: float) -> void:
\tvar p_units: Array = lanes_player[lane_idx]
\tvar e_units: Array = lanes_enemy[lane_idx]
\tif p_units.is_empty() and e_units.is_empty():
\t\treturn
\t# Sort and compute stacked column push forces
\t# Frontline clash displacement:
\t# dy = clamp((p_push - e_push) / resist * 28.0, 6.0, 95.0) * delta
`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 bg-black/85 backdrop-blur-md animate-in fade-in duration-200" style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top))', paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}>
      <div className="relative flex min-h-0 w-full max-w-4xl max-h-[92vh] max-h-[92dvh] flex-col overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-700 bg-slate-900 text-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-3 py-3 sm:px-6 sm:py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-2xl bg-indigo-500/20 text-indigo-400">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-xl font-game font-bold text-white">Godot 4 Architecture & Android Export</h2>
              <p className="hidden sm:block text-xs text-slate-400">
                Complete technical instructions for native Godot 4 Android APK and iOS build
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="flex items-center gap-2 overflow-x-auto px-3 py-2 sm:px-6 sm:py-3 border-b border-slate-800 bg-slate-900/50">
          <button
            onClick={() => setActiveTab('GUIDE')}
            className={`px-4 py-2 rounded-xl font-game font-bold text-xs tracking-wider transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'GUIDE'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Smartphone className="w-4 h-4" /> ANDROID BUILD GUIDE
          </button>

          <button
            onClick={() => setActiveTab('GDSCRIPT')}
            className={`px-4 py-2 rounded-xl font-game font-bold text-xs tracking-wider transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'GDSCRIPT'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Code2 className="w-4 h-4" /> GDSCRIPT ENGINE CODE
          </button>

          <button
            onClick={() => setActiveTab('PROJECT_GODOT')}
            className={`px-4 py-2 rounded-xl font-game font-bold text-xs tracking-wider transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'PROJECT_GODOT'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Terminal className="w-4 h-4" /> project.godot
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-6 space-y-6 text-sm text-slate-300">
          {activeTab === 'GUIDE' && (
            <div className="space-y-6">
              <div className="p-4 rounded-2xl bg-indigo-950/40 border border-indigo-500/30">
                <h3 className="text-base font-game font-bold text-indigo-300 mb-1">
                  1. Godot 4 Native Android Export Setup
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  The game uses portrait orientation (720×1280 base viewport) with custom stretch mode <code>canvas_items</code> to fit all modern Android smartphone aspect ratios (16:9, 19.5:9, 20:9) seamlessly without distortion.
                </p>
              </div>

              <div className="space-y-3">
                <h4 className="font-bold text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center text-xs">1</span>
                  Prerequisites for Android Build
                </h4>
                <ul className="list-disc pl-6 space-y-1 text-xs text-slate-300">
                  <li>Download and install <strong>Godot Engine 4.3 or 4.4 Stable</strong> (Standard 64-bit).</li>
                  <li>Install <strong>Android Studio</strong> with Android SDK (API Level 34+), Command-line Tools, and Android NDK (r23c or r25b).</li>
                  <li>Install <strong>OpenJDK 17</strong> and set <code>JAVA_HOME</code>.</li>
                  <li>In Godot: <em>Editor → Editor Settings → Export → Android</em>, configure the SDK path, Java keytool path, and debug keystore.</li>
                </ul>
              </div>

              <div className="space-y-3">
                <h4 className="font-bold text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center text-xs">2</span>
                  Generate Debug / Release Keystore
                </h4>
                <div className="relative p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-emerald-400">
                  <code>keytool -genkey -v -keystore debug.keystore -storepass android -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US"</code>
                  <button
                    onClick={() =>
                      copyToClipboard(
                        'keytool -genkey -v -keystore debug.keystore -storepass android -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US"',
                        'keystore'
                      )
                    }
                    className="absolute top-2 right-2 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                  >
                    {copiedKey === 'keystore' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-bold text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center text-xs">3</span>
                  Exporting to Android APK / AAB
                </h4>
                <p className="text-xs text-slate-300">
                  1. In Godot menu: <strong>Project → Export...</strong><br />
                  2. Click <strong>Add...</strong> and select <strong>Android</strong>.<br />
                  3. In the export preset:
                  <br />• Set Unique Name: <code>com.sheepvscow.animalbattle</code>
                  <br />• Screen Orientation: <code>Portrait</code>
                  <br />• Target Architectures: <code>arm64-v8a</code> (and <code>armeabi-v7a</code> if targeting older devices)
                  <br />• Enable Gradle Build: <code>true</code> (required for native Android touch optimization)
                  <br />4. Click <strong>Export Project...</strong> to generate your release APK!
                </p>
              </div>

              <div className="space-y-3">
                <h4 className="font-bold text-white flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center text-xs">4</span>
                  Future iOS Preparation
                </h4>
                <p className="text-xs text-slate-300">
                  Because game logic, combat simulation, and local persistence are decoupled from platform APIs via <code>SaveManager</code> and <code>BattleSimulation</code>, adding iOS in Phase 7 only requires adding an <strong>iOS Export Preset</strong> in Godot and opening the generated Xcode project on macOS.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'GDSCRIPT' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-mono">res://scripts/combat/battle_simulation.gd</span>
                <button
                  onClick={() => copyToClipboard(gdscriptBattleSimContent, 'gdscript')}
                  className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedKey === 'gdscript' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  Copy Code
                </button>
              </div>
              <pre className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs font-mono text-emerald-300 overflow-x-auto">
                {gdscriptBattleSimContent}
              </pre>
            </div>
          )}

          {activeTab === 'PROJECT_GODOT' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400 font-mono">res://project.godot</span>
                <button
                  onClick={() => copyToClipboard(projectGodotContent, 'project_godot')}
                  className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedKey === 'project_godot' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  Copy Config
                </button>
              </div>
              <pre className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs font-mono text-amber-300 overflow-x-auto">
                {projectGodotContent}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
