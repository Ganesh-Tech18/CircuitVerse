import React, { useState, useEffect } from 'react';
import { 
  X, Save, FolderOpen, Trash2, Download, Upload, CheckCircle2, 
  Layers, Zap, Calendar, ArrowRight, Sparkles, Clock, AlertCircle,
  User, ShieldCheck
} from 'lucide-react';

export default function SaveCircuitModal({
  isOpen,
  onClose,
  placedComponents,
  setPlacedComponents,
  wires,
  setWires,
  activeScene,
  setActiveScene,
  voltage,
  user
}) {
  const [activeTab, setActiveTab] = useState('save'); // 'save' | 'load'
  const [circuitName, setCircuitName] = useState('');
  const [circuitDesc, setCircuitDesc] = useState('');
  const [savedCircuits, setSavedCircuits] = useState([]);
  const [notification, setNotification] = useState('');

  // Storage key is scoped to the logged-in user!
  const storageKey = user 
    ? `pivot_saved_circuits_${user.id || user.email || user.username || 'usr'}` 
    : 'pivot_saved_circuits_guest';

  // Load saved circuits from localStorage on open
  useEffect(() => {
    if (isOpen) {
      try {
        let stored = localStorage.getItem(storageKey);
        if (!stored) {
          // Backward compatibility check
          const legacyUserKey = user 
            ? `circuitverse_saved_circuits_${user.id || user.email || user.username || 'usr'}` 
            : 'circuitverse_saved_circuits_guest';
          stored = localStorage.getItem(legacyUserKey);
        }
        if (!stored && user?.email) {
          stored = localStorage.getItem(`pivot_saved_circuits_${user.email}`) || localStorage.getItem(`circuitverse_saved_circuits_${user.email}`);
        }
        if (stored) {
          setSavedCircuits(JSON.parse(stored));
        } else {
          // If user has no scoped circuits yet, also check legacy global storage for backward compatibility
          const legacy = localStorage.getItem('pivot_saved_circuits') || localStorage.getItem('circuitverse_saved_circuits');
          if (legacy) {
            setSavedCircuits(JSON.parse(legacy));
          } else {
            setSavedCircuits([]);
          }
        }
      } catch (e) {
        console.error('Failed to load saved circuits:', e);
      }
      setCircuitName(`Circuit Design #${Math.floor(1000 + Math.random() * 9000)}`);
      setCircuitDesc('');
      setNotification('');
    }
  }, [isOpen, storageKey]);

  if (!isOpen) return null;

  // Handle Save Current Circuit
  const handleSaveCircuit = (e) => {
    e.preventDefault();
    if (!circuitName.trim()) return;

    const newCircuit = {
      id: `circuit_${Date.now()}`,
      name: circuitName.trim(),
      description: circuitDesc.trim() || 'Custom user circuit design',
      createdAt: new Date().toISOString(),
      author: user?.name || 'Anonymous Student',
      authorId: user?.id || 'guest',
      components: placedComponents,
      wires: wires,
      scene: activeScene,
      stats: {
        partsCount: placedComponents.length,
        wiresCount: wires.length,
        voltage: voltage.toFixed(2)
      }
    };

    const updated = [newCircuit, ...savedCircuits];
    setSavedCircuits(updated);
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated));
      setNotification(`Circuit "${circuitName}" successfully saved to your account!`);
      setTimeout(() => setNotification(''), 4000);
    } catch (e) {
      console.error('Save error:', e);
    }
  };

  // Handle Load Circuit
  const handleLoadCircuit = (circuit) => {
    if (!circuit) return;
    setPlacedComponents(circuit.components || []);
    setWires(circuit.wires || []);
    if (circuit.scene && setActiveScene) {
      setActiveScene(circuit.scene);
    }
    setNotification(`Loaded "${circuit.name}" into workbench!`);
    setTimeout(() => {
      setNotification('');
      onClose();
    }, 800);
  };

  // Handle Delete Circuit
  const handleDeleteCircuit = (id, e) => {
    e.stopPropagation();
    const updated = savedCircuits.filter((c) => c.id !== id);
    setSavedCircuits(updated);
    localStorage.setItem(storageKey, JSON.stringify(updated));
  };

  // Export Circuit as JSON File
  const handleExportJson = (circuit, e) => {
    e.stopPropagation();
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(circuit, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `${circuit.name.replace(/\s+/g, '_')}.pivot.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Import JSON File
  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (parsed.components && parsed.wires) {
          handleLoadCircuit(parsed);
        } else {
          alert('Invalid PIVOT circuit format.');
        }
      } catch (err) {
        alert('Failed to parse circuit file: ' + err.message);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 font-sans">
      <div 
        className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl shadow-lg overflow-hidden text-slate-900 flex flex-col relative max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-700">
              <Save className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 tracking-wide">Circuit Design Manager</h2>
              <p className="text-[11px] text-slate-500">Save, restore, and export your circuits to your account</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* User Account Scope Bar */}
        {user && (
          <div className="px-5 py-2 bg-white border-b border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-md bg-green-100 border border-green-300 flex items-center justify-center text-green-900 text-[10px] font-bold">
                {user.name ? user.name[0].toUpperCase() : 'U'}
              </div>
              <span className="text-slate-900 font-semibold">{user.name}</span>
              <span className="text-[10px] text-slate-500 font-mono">({user.email || user.phone || `@${user.username}`})</span>
            </div>
            <div className="flex items-center gap-1 text-[10px] text-green-800 font-mono">
              <ShieldCheck className="w-3 h-3" />
              <span>Private Account Storage</span>
            </div>
          </div>
        )}

        {/* Tab Switcher */}
        <div className="flex bg-slate-50 border-b border-slate-200 px-3 pt-2 gap-2 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('save')}
            className={`px-4 py-2 rounded-t-lg border-t border-x flex items-center gap-2 cursor-pointer ${
              activeTab === 'save' 
                ? 'bg-green-100 text-green-900 border-green-300 font-bold' 
                : 'bg-transparent text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Current ({placedComponents.length} Parts)</span>
          </button>
          <button
            onClick={() => setActiveTab('load')}
            className={`px-4 py-2 rounded-t-lg border-t border-x flex items-center gap-2 cursor-pointer ${
              activeTab === 'load' 
                ? 'bg-green-100 text-green-900 border-green-300 font-bold' 
                : 'bg-transparent text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>My Saved Circuits ({savedCircuits.length})</span>
          </button>
        </div>

        {/* Notifications */}
        {notification && (
          <div className="px-5 py-2.5 bg-green-50 border-b border-green-200 text-green-900 text-xs flex items-center gap-2 font-mono">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-green-700" />
            <span>{notification}</span>
          </div>
        )}

        {/* Body */}
        <div className="p-6 flex-1 overflow-y-auto space-y-4">
          {/* TAB 1: Save Current Circuit */}
          {activeTab === 'save' && (
            <form onSubmit={handleSaveCircuit} className="space-y-4">
              {/* Telemetry Snapshot Pill */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-3 gap-2 text-center text-xs font-mono">
                <div>
                  <div className="text-[10px] text-slate-500 uppercase">Components</div>
                  <div className="text-base font-bold text-slate-900 mt-0.5">{placedComponents.length}</div>
                </div>
                <div className="border-x border-slate-200">
                  <div className="text-[10px] text-slate-500 uppercase">Netlist Wires</div>
                  <div className="text-base font-bold text-green-800 mt-0.5">{wires.length}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500 uppercase">Environment</div>
                  <div className="text-xs font-bold text-slate-800 mt-1 capitalize">{activeScene}</div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Circuit Title</label>
                <input
                  type="text"
                  value={circuitName}
                  onChange={(e) => setCircuitName(e.target.value)}
                  placeholder="e.g. Solar MPPT Battery Charger"
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-300 focus:border-green-500 rounded-lg text-sm font-semibold text-slate-900 outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Notes / Description (Optional)</label>
                <textarea
                  value={circuitDesc}
                  onChange={(e) => setCircuitDesc(e.target.value)}
                  placeholder="e.g. Lab exercise with 10W panel, MPPT charge controller, LED load, and multimeter telemetry."
                  rows={3}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-300 focus:border-green-500 rounded-lg text-xs text-slate-900 outline-none resize-none font-sans"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="submit"
                  disabled={placedComponents.length === 0}
                  className="flex-1 py-3 bg-green-100 hover:bg-green-200 disabled:opacity-40 text-green-900 border border-green-400 font-bold rounded-lg text-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Circuit to My Account</span>
                </button>
              </div>

              {placedComponents.length === 0 && (
                <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Add components to the 2D workbench before saving.</span>
                </p>
              )}
            </form>
          )}

          {/* TAB 2: List of Saved Circuits */}
          {activeTab === 'load' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Stored in your account</span>
                <label className="flex items-center gap-1.5 px-2.5 py-1 bg-white hover:bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import JSON File</span>
                  <input type="file" accept=".json" onChange={handleImportJson} className="hidden" />
                </label>
              </div>

              {savedCircuits.length === 0 ? (
                <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-xl">
                  <FolderOpen className="w-10 h-10 text-slate-400 mx-auto mb-2 opacity-60" />
                  <p className="text-sm font-semibold text-slate-700">No saved circuits found</p>
                  <p className="text-xs text-slate-500 mt-1">Switch to the "Save Current" tab to store your first circuit in this account.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {savedCircuits.map((c) => (
                    <div
                      key={c.id}
                      onClick={() => handleLoadCircuit(c)}
                      className="p-3.5 rounded-xl bg-white border border-slate-200 hover:border-green-400 hover:bg-green-50/40 cursor-pointer group flex items-start justify-between gap-3"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold text-slate-900 group-hover:text-green-900 truncate">
                            {c.name}
                          </h4>
                          <span className="px-1.5 py-0.2 rounded bg-slate-100 border border-slate-200 text-[9px] font-mono text-slate-600 uppercase">
                            {c.scene || 'Classroom'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">{c.description}</p>
                        
                        <div className="flex items-center gap-3 mt-2 text-[10px] text-slate-500 font-mono">
                          <span>{c.components?.length || 0} Parts</span>
                          <span>•</span>
                          <span>{c.wires?.length || 0} Wires</span>
                          <span>•</span>
                          <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => handleLoadCircuit(c)}
                          className="px-2.5 py-1 bg-green-100 hover:bg-green-200 text-green-900 border border-green-400 font-bold rounded-lg text-xs flex items-center gap-1 cursor-pointer"
                          title="Load Circuit"
                        >
                          <Zap className="w-3 h-3 text-green-700 fill-current" />
                          <span>Load</span>
                        </button>
                        <button
                          onClick={(e) => handleExportJson(c, e)}
                          className="p-1.5 bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-lg cursor-pointer"
                          title="Export JSON"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => handleDeleteCircuit(c.id, e)}
                          className="p-1.5 bg-white hover:bg-red-50 text-red-700 border border-red-200 rounded-lg cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
