import React, { useState, useEffect, useRef } from 'react';
import { 
  Users, Copy, Check, Share2, Link, Wifi, Radio, UserPlus, 
  MessageSquare, ShieldCheck, X, Sparkles, Send, Activity, RefreshCw 
} from 'lucide-react';

export default function CollaborationModal({
  isOpen = false,
  onClose = () => {},
  placedComponents = [],
  setPlacedComponents = () => {},
  wires = [],
  setWires = () => {},
  userName = 'Student',
  roomCode = 'CIRCUIT-7492',
  setRoomCode = () => {},
  isCollabActive = false,
  setIsCollabActive = () => {}
}) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [activeTab, setActiveTab] = useState('session'); // 'session' | 'chat'
  const [inputRoom, setInputRoom] = useState(roomCode);
  const [members, setMembers] = useState([
    { id: 'usr_me', name: userName, role: 'Host', isSelf: true, avatarColor: 'bg-orange-500' }
  ]);
  const [chatMessages, setChatMessages] = useState([
    { id: 1, sender: 'System', text: 'Multiplayer collaboration channel initialized. Share room code or link to collaborate!', time: 'Just now' }
  ]);
  const [chatInput, setChatInput] = useState('');
  
  const broadcastRef = useRef(null);

  // Initialize or re-bind BroadcastChannel on room change
  useEffect(() => {
    if (!isCollabActive || !roomCode) return;

    try {
      const channel = new BroadcastChannel(`circuitverse_collab_${roomCode}`);
      broadcastRef.current = channel;

      channel.onmessage = (event) => {
        const data = event.data;
        if (!data) return;

        if (data.type === 'PEER_JOIN') {
          setMembers(prev => {
            if (prev.some(m => m.name === data.sender)) return prev;
            return [...prev, {
              id: `usr_${Date.now()}`,
              name: data.sender,
              role: 'Member',
              isSelf: false,
              avatarColor: data.avatarColor || 'bg-emerald-500'
            }];
          });
          setChatMessages(prev => [...prev, {
            id: Date.now(),
            sender: 'System',
            text: `👋 ${data.sender} joined the collaborative session!`,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }]);
        }

        if (data.type === 'CIRCUIT_SYNC') {
          if (data.placedComponents) setPlacedComponents(data.placedComponents);
          if (data.wires) setWires(data.wires);
        }

        if (data.type === 'CHAT_MESSAGE') {
          setChatMessages(prev => [...prev, {
            id: Date.now(),
            sender: data.sender,
            text: data.text,
            time: data.time
          }]);
        }
      };

      // Announce arrival to existing peers
      channel.postMessage({
        type: 'PEER_JOIN',
        sender: userName,
        avatarColor: 'bg-orange-500'
      });

      return () => {
        channel.close();
      };
    } catch (e) {
      console.warn('BroadcastChannel not supported in current context', e);
    }
  }, [isCollabActive, roomCode, userName, setPlacedComponents, setWires]);

  // Sync circuit updates to peers
  const broadcastCircuitUpdate = (newComps, newWires) => {
    if (broadcastRef.current && isCollabActive) {
      broadcastRef.current.postMessage({
        type: 'CIRCUIT_SYNC',
        sender: userName,
        placedComponents: newComps,
        wires: newWires,
        timestamp: Date.now()
      });
    }
  };

  const inviteLink = `${window.location.origin}${window.location.pathname}?room=${roomCode}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(inviteLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2200);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(roomCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2200);
  };

  const handleJoinOrCreate = () => {
    if (!inputRoom.trim()) return;
    const cleanRoom = inputRoom.trim().toUpperCase();
    setRoomCode(cleanRoom);
    setIsCollabActive(true);
  };

  const handleSendChat = () => {
    if (!chatInput.trim()) return;
    const text = chatInput.trim();
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    setChatMessages(prev => [...prev, {
      id: Date.now(),
      sender: userName,
      text,
      time
    }]);

    if (broadcastRef.current) {
      broadcastRef.current.postMessage({
        type: 'CHAT_MESSAGE',
        sender: userName,
        text,
        time
      });
    }
    setChatInput('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 select-none">
      <div className="w-[520px] max-w-full bg-[#0b101d] border border-orange-500/30 rounded-2xl shadow-[0_0_50px_rgba(234,88,12,0.25)] overflow-hidden flex flex-col font-sans">
        
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#0f172a] via-[#131c31] to-[#0f172a] border-b border-[#1a253c] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400 shadow-[0_0_15px_rgba(249,115,22,0.3)]">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-white flex items-center gap-2">
                Multiplayer Circuit Studio
                {isCollabActive && (
                  <span className="flex items-center gap-1 text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-mono font-bold">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                    LIVE SYNC
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-400">
                Collaborate simultaneously on the same 2D schematic & 3D Virtual World
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Controls */}
        <div className="flex border-b border-[#1a253c] bg-[#070b14] px-4 pt-2 gap-2 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('session')}
            className={`pb-2 px-3 border-b-2 transition flex items-center gap-1.5 ${
              activeTab === 'session'
                ? 'border-orange-500 text-orange-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Room & Members ({members.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('chat')}
            className={`pb-2 px-3 border-b-2 transition flex items-center gap-1.5 ${
              activeTab === 'chat'
                ? 'border-orange-500 text-orange-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Session Chat</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-5 overflow-y-auto max-h-[460px] space-y-4">
          {activeTab === 'session' && (
            <>
              {/* Room Code Card */}
              <div className="p-4 rounded-xl bg-[#131c31] border border-[#1e293b] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <Wifi className="w-3.5 h-3.5 text-orange-400" />
                    <span>Active Room Code</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">Cross-Tab & Peer Sync</span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-[#0b101d] border border-slate-700 rounded-xl px-3 py-2 text-base font-mono font-extrabold text-orange-400 tracking-wider flex items-center justify-between">
                    <span>{roomCode}</span>
                    <button
                      onClick={handleCopyCode}
                      className="text-xs font-sans font-medium text-slate-400 hover:text-white px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 transition flex items-center gap-1"
                    >
                      {copiedCode ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>

                {/* Invite Link */}
                <div className="space-y-1.5">
                  <div className="text-[11px] text-slate-400 font-medium">Direct Shareable Invite Link:</div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={inviteLink}
                      className="flex-1 bg-[#0b101d] border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-300 font-mono truncate"
                    />
                    <button
                      onClick={handleCopyLink}
                      className="px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs flex items-center gap-1.5 shadow transition"
                    >
                      {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                      <span>{copiedLink ? 'Copied Link' : 'Copy Link'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Join or Switch Room */}
              <div className="p-3.5 rounded-xl bg-[#070b14] border border-[#1a253c] flex items-center gap-2">
                <input
                  type="text"
                  value={inputRoom}
                  onChange={(e) => setInputRoom(e.target.value.toUpperCase())}
                  placeholder="Enter custom room code..."
                  className="flex-1 bg-[#131c31] border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white uppercase font-mono"
                />
                <button
                  onClick={handleJoinOrCreate}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-orange-400 border border-orange-500/30 text-xs font-bold transition flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Switch Room</span>
                </button>
              </div>

              {/* Connected Active Members */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-300 flex items-center justify-between">
                  <span>Collaborators in Room ({members.length})</span>
                  <span className="text-[10px] text-emerald-400 font-mono">Real-time Connected</span>
                </div>
                <div className="space-y-1.5">
                  {members.map((m) => (
                    <div key={m.id} className="p-2.5 rounded-xl bg-[#131c31] border border-slate-800 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-7 h-7 rounded-lg ${m.avatarColor} flex items-center justify-center font-bold text-white text-xs`}>
                          {m.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-bold text-white flex items-center gap-1.5">
                            {m.name}
                            {m.isSelf && <span className="text-[10px] text-orange-400 font-normal">(You)</span>}
                          </div>
                          <div className="text-[10px] text-slate-400">{m.role}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 font-mono">
                        <span className="w-2 h-2 rounded-full bg-emerald-400" />
                        Online
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === 'chat' && (
            <div className="flex flex-col h-[320px]">
              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 text-xs">
                {chatMessages.map((msg) => (
                  <div key={msg.id} className="p-2.5 rounded-xl bg-[#131c31] border border-[#1e293b]">
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-1">
                      <span className="font-bold text-orange-400">{msg.sender}</span>
                      <span>{msg.time}</span>
                    </div>
                    <div className="text-slate-200 text-xs leading-relaxed">{msg.text}</div>
                  </div>
                ))}
              </div>
              <div className="pt-3 flex items-center gap-2">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
                  placeholder="Type message to team members..."
                  className="flex-1 bg-[#131c31] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
                <button
                  onClick={handleSendChat}
                  className="w-8 h-8 rounded-xl bg-orange-500 hover:bg-orange-600 text-white flex items-center justify-center transition shadow"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#070b14] border-t border-[#1a253c] flex items-center justify-between text-xs">
          <div className="text-slate-400 text-[11px] flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>End-to-End Local Sync Active</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs transition"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
}
