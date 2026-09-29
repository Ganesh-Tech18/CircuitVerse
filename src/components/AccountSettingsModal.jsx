import React, { useState } from 'react';
import { 
  X, User, ShieldCheck, Mail, Smartphone, Edit3, CheckCircle2, 
  Camera, Sparkles, Briefcase, Hash, Save, Shield
} from 'lucide-react';

const AVATAR_PRESETS = [
  { id: 'none', label: 'No Avatar (Neutral)', icon: 'user', color: '#334155' },
  { id: 'chip', label: 'Silicon Chip', icon: 'cpu', color: '#0284c7' },
  { id: 'spark', label: 'Energy Spark', icon: 'zap', color: '#16a34a' },
  { id: 'robot', label: 'Automaton', icon: 'bot', color: '#7c3aed' },
  { id: 'grad', label: 'Scholar', icon: 'cap', color: '#ea580c' },
];

export default function AccountSettingsModal({ isOpen, onClose, user, onUpdateUser }) {
  if (!isOpen || !user) return null;

  const [name, setName] = useState(user.name || '');
  const [username, setUsername] = useState(user.username || (user.name ? user.name.toLowerCase().replace(/\s+/g, '_') : 'user_engineer'));
  const [email, setEmail] = useState(user.email || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [role, setRole] = useState(user.role || 'Electronics Engineer / Student');
  const [selectedAvatarType, setSelectedAvatarType] = useState(user.avatarType || 'none');
  const [customAvatarUrl, setCustomAvatarUrl] = useState(user.avatar && !user.avatar.includes('data:') ? user.avatar : '');
  const [notification, setNotification] = useState('');

  const handleSaveProfile = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    const updatedUser = {
      ...user,
      name: name.trim(),
      username: username.trim(),
      email: email.trim(),
      phone: phone.trim(),
      role: role.trim(),
      avatarType: selectedAvatarType,
      avatar: customAvatarUrl || null,
      updatedAt: new Date().toISOString()
    };

    localStorage.setItem('pivot_user', JSON.stringify(updatedUser));
    localStorage.setItem('circuitverse_user', JSON.stringify(updatedUser));
    onUpdateUser(updatedUser);
    setNotification('Account details updated successfully!');
    setTimeout(() => {
      setNotification('');
      onClose();
    }, 1000);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result;
      if (typeof dataUrl === 'string') {
        setCustomAvatarUrl(dataUrl);
        setSelectedAvatarType('custom');
      }
    };
    reader.readAsDataURL(file);
  };

  // Get initials for avatar badge
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0].toUpperCase())
    .join('') || 'U';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in font-sans">
      <div 
        className="w-full max-w-lg bg-[#0b101d] border border-white/30 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.95)] overflow-hidden text-slate-100 flex flex-col relative max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-[#0d1627] to-[#131d33] border-b border-white/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/30 flex items-center justify-center text-white shadow-[0_0_15px_rgba(255,255,255,0.2)]">
              <User className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white tracking-wide">Account Settings</h2>
              <p className="text-[11px] text-slate-400">Manage your profile, username, avatar and credentials</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-300 hover:text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {notification && (
          <div className="px-5 py-2.5 bg-emerald-500/20 border-b border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2 font-mono">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{notification}</span>
          </div>
        )}

        {/* Body */}
        <form onSubmit={handleSaveProfile} className="p-6 overflow-y-auto space-y-5">
          {/* Avatar Preview & Customization Section */}
          <div className="p-4 rounded-2xl bg-[#070b14] border border-white/15 flex flex-col sm:flex-row items-center gap-4">
            <div className="relative group shrink-0">
              {customAvatarUrl ? (
                <img 
                  src={customAvatarUrl} 
                  alt={name} 
                  className="w-20 h-20 rounded-2xl object-cover border-2 border-white/40 shadow-lg"
                />
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-slate-700 to-slate-900 border-2 border-white/30 flex items-center justify-center text-white font-extrabold text-2xl shadow-lg">
                  {selectedAvatarType === 'none' ? (
                    <User className="w-10 h-10 text-slate-300" />
                  ) : (
                    initials
                  )}
                </div>
              )}
              <label 
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-lg bg-white hover:bg-slate-200 text-slate-950 flex items-center justify-center shadow-md cursor-pointer transition active:scale-95"
                title="Upload Custom Photo"
              >
                <Camera className="w-3.5 h-3.5" />
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
            </div>

            <div className="flex-1 space-y-1.5 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <span className="text-sm font-bold text-white">{name || 'Your Name'}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-mono">
                  Verified Account
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono">@{username || 'user'}</p>
              
              <div className="pt-1 flex flex-wrap justify-center sm:justify-start gap-1.5">
                <button
                  type="button"
                  onClick={() => { setSelectedAvatarType('none'); setCustomAvatarUrl(''); }}
                  className={`px-2.5 py-1 text-[10px] font-semibold rounded-lg border transition ${
                    selectedAvatarType === 'none' && !customAvatarUrl
                      ? 'bg-white text-slate-950 border-white font-bold'
                      : 'bg-white/5 border-white/15 text-slate-400 hover:text-white'
                  }`}
                >
                  Neutral Icon (No Avatar)
                </button>
                <button
                  type="button"
                  onClick={() => { setSelectedAvatarType('initials'); setCustomAvatarUrl(''); }}
                  className={`px-2.5 py-1 text-[10px] font-semibold rounded-lg border transition ${
                    selectedAvatarType === 'initials' && !customAvatarUrl
                      ? 'bg-white text-slate-950 border-white font-bold'
                      : 'bg-white/5 border-white/15 text-slate-400 hover:text-white'
                  }`}
                >
                  Initials Badge
                </button>
                {customAvatarUrl && (
                  <button
                    type="button"
                    onClick={() => { setCustomAvatarUrl(''); setSelectedAvatarType('none'); }}
                    className="px-2 py-1 text-[10px] font-semibold rounded-lg bg-rose-950/40 text-rose-300 border border-rose-800/40 hover:bg-rose-900/60"
                  >
                    Remove Photo
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* User Profile Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Full Display Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="w-full pl-9 pr-3 py-2 bg-[#070b14] border border-[#22314e] focus:border-white rounded-xl text-xs text-white outline-none"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Username Handle</label>
              <div className="relative">
                <Hash className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                  placeholder="e.g. john_engineer"
                  className="w-full pl-9 pr-3 py-2 bg-[#070b14] border border-[#22314e] focus:border-white rounded-xl text-xs font-mono text-white outline-none"
                  required
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Email / Gmail Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@example.com"
                  className="w-full pl-9 pr-3 py-2 bg-[#070b14] border border-[#22314e] focus:border-white rounded-xl text-xs text-white outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Mobile Number</label>
              <div className="relative">
                <Smartphone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full pl-9 pr-3 py-2 bg-[#070b14] border border-[#22314e] focus:border-white rounded-xl text-xs text-white outline-none font-mono"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Role / Designation</label>
            <div className="relative">
              <Briefcase className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Electronics Student, Hardware Innovator, Lab Researcher"
                className="w-full pl-9 pr-3 py-2 bg-[#070b14] border border-[#22314e] focus:border-white rounded-xl text-xs text-white outline-none"
              />
            </div>
          </div>

          {/* Account Storage Namespace Info */}
          <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-[11px] text-slate-400 flex items-start gap-2.5">
            <Shield className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <span className="text-white font-semibold">Private Cloud Account Storage: </span>
              All circuit netlists, custom values, and virtual world presets are private to your user profile (ID: <code className="text-emerald-300 font-mono text-[10px]">{user.id || 'usr_default'}</code>).
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white font-semibold text-xs transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-white hover:bg-slate-100 text-slate-950 font-black rounded-xl text-xs transition shadow-[0_0_15px_rgba(255,255,255,0.35)] flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save Account Changes</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
