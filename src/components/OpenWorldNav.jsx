import React from 'react';
import { Home, Sprout, Factory, Navigation, Sun, MapPin, Cloud, Settings, Layers, Box } from 'lucide-react';

export default function OpenWorldNav({
  activeScene,
  setActiveScene,
  activeLayer,       // '2d' (Schematic/Breadboard builder) | '3d' (Open-World FPP)
  setActiveLayer,
  temperature = 26,
  timeOfDay = '10:30 AM'
}) {
  const scenes = [
    { id: 'house', label: 'House', icon: Home },
    { id: 'farm', label: 'Farm', icon: Sprout },
    { id: 'factory', label: 'Factory', icon: Factory },
    { id: 'road', label: 'Road', icon: Navigation },
  ];

  return (
    <header className="h-14 bg-slate-900/95 border-b border-slate-800 px-5 flex items-center justify-between z-40 backdrop-blur-md select-none">
      {/* Title & Brand */}
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-500/40 flex items-center justify-center text-sky-400 font-bold">
          ⚡
        </div>
        <div className="flex items-baseline gap-2">
          <span className="font-bold text-slate-100 text-sm tracking-wide">
            Open-World <span className="text-sky-400 font-extrabold">Electronics Lab</span>
          </span>
          <span className="text-[10px] text-slate-400 hidden sm:inline font-mono">
            CircuitVerse • SIH26207
          </span>
        </div>
      </div>

      {/* Center 3D World Locations */}
      <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
        {scenes.map((scene) => {
          const Icon = scene.icon;
          const isActive = activeScene === scene.id;
          return (
            <button
              key={scene.id}
              onClick={() => setActiveScene(scene.id)}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition font-medium ${
                isActive
                  ? 'bg-slate-800 text-sky-400 shadow-sm border border-slate-700'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{scene.label}</span>
            </button>
          );
        })}
      </div>

      {/* Layer Toggle (2D Circuit Builder vs 3D World) */}
      <div className="flex items-center gap-2">
        <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-sky-500/30 text-xs font-semibold">
          <button
            onClick={() => setActiveLayer('2d')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition ${
              activeLayer === '2d'
                ? 'bg-gradient-to-r from-sky-600 to-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>2D Circuit Layer</span>
          </button>
          <button
            onClick={() => setActiveLayer('3d')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg transition ${
              activeLayer === '3d'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            <span>3D World (FPP)</span>
          </button>
        </div>

        {/* Environmental Metadata Status */}
        <div className="hidden lg:flex items-center gap-3 text-xs text-slate-300 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 font-mono">
          <div className="flex items-center gap-1 text-amber-300">
            <Sun className="w-3.5 h-3.5" />
            <span>Day {timeOfDay}</span>
          </div>
          <div className="flex items-center gap-1 text-sky-400">
            <MapPin className="w-3.5 h-3.5" />
            <span>Davanagere</span>
          </div>
          <div className="flex items-center gap-1 text-slate-300">
            <Cloud className="w-3.5 h-3.5" />
            <span>{temperature}°C</span>
          </div>
        </div>

        <button className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition">
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
