import React from 'react';
import { MousePointer, Cpu, Radio, Cog, Gauge, Activity, SunMedium, Code } from 'lucide-react';

export default function LeftIconToolbar({ activeTool, setActiveTool, onOpenDrawer }) {
  const tools = [
    { id: 'select', label: 'Select', icon: MousePointer },
    { id: 'components', label: 'Components', icon: Cpu },
    { id: 'sensors', label: 'Sensors', icon: Radio },
    { id: 'actuators', label: 'Actuators', icon: Cog },
    { id: 'instruments', label: 'Instruments', icon: Gauge },
    { id: 'wiring', label: 'Wiring', icon: Activity },
    { id: 'environment', label: 'Environment', icon: SunMedium },
    { id: 'code', label: 'Code', icon: Code },
  ];

  return (
    <aside className="w-16 bg-slate-900/90 border-r border-slate-800 flex flex-col items-center py-4 gap-2 z-30 select-none backdrop-blur-md">
      {tools.map((t) => {
        const Icon = t.icon;
        const isActive = activeTool === t.id;
        return (
          <button
            key={t.id}
            onClick={() => {
              setActiveTool(t.id);
              if (onOpenDrawer) onOpenDrawer(t.id);
            }}
            className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9px] transition ${
              isActive
                ? 'bg-sky-500/20 text-sky-400 border border-sky-500/40 shadow-md shadow-sky-500/10'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
            title={t.label}
          >
            <Icon className="w-4 h-4" />
            <span className="truncate max-w-[44px]">{t.label}</span>
          </button>
        );
      })}
    </aside>
  );
}
