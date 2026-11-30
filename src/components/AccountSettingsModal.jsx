import React, { useState } from 'react';
import {
  X, User, ShieldCheck, Mail, Smartphone, Edit3, CheckCircle2,
  Camera, Sparkles, Briefcase, Hash, Save, Shield
} from 'lucide-react';
import { updatePersistedUserProfile } from '../utils/authStorage';

const AVATAR_PRESETS = [
  { id: 'none', label: 'No Avatar (Neutral)', icon: 'user', color: '#334155' },
  { id: 'chip', label: 'Silicon Chip', icon: 'cpu', color: '#0284c7' },
  { id: 'spark', label: 'Energy Spark', icon: 'zap', color: '#16a34a' },
  { id: 'robot', label: 'Automaton', icon: 'bot', color: '#7c3aed' },
  { id: 'grad', label: 'Scholar', icon: 'cap', color: '#ea580c' },
];

export default function AccountSettingsModal({ isOpen, onClose, user, onUpdateUser }) {
  const [name, setName] = useState(user?.name || '');
  const [username, setUsername] = useState(user?.username || (user?.name ? user.name.toLowerCase().replace(/\s+/g, '_') : 'user_engineer'));
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [role, setRole] = useState(user?.role || 'Electronics Engineer / Student');
  const [selectedAvatarType, setSelectedAvatarType] = useState(user?.avatarType || 'none');
  const [customAvatarUrl, setCustomAvatarUrl] = useState(user?.avatar && !user.avatar.includes('data:') ? user.avatar : '');
  const [notification, setNotification] = useState('');

  if (!isOpen || !user) return null;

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

    const syncedUser = updatePersistedUserProfile(updatedUser) || updatedUser;
    onUpdateUser(syncedUser);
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/35 font-sans">
      <div 
        className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-lg overflow-hidden text-slate-900 flex flex-col relative max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-700">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 tracking-wide">Account Settings</h2>
              <p className="text-[11px] text-slate-500">Manage your profile, username, avatar and credentials</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {notification && (
          <div className="px-5 py-2.5 bg-green-50 border-b border-green-200 text-green-900 text-xs flex items-center gap-2 font-mono">
            <CheckCircle2 className="w-4 h-4 text-green-700 shrink-0" />
            <span>{notification}</span>
          </div>
        )}

        {/* Body */}
        <form onSubmit={handleSaveProfile} className="p-6 overflow-y-auto space-y-5">
          {/* Avatar Preview & Customization Section */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center gap-4">
            <div className="relative shrink-0">
              {customAvatarUrl ? (
                <img 
                  src={customAvatarUrl} 
                  alt={name} 
                  className="w-20 h-20 rounded-xl object-cover border border-slate-300"
                />
              ) : (
                <div className="w-20 h-20 rounded-xl bg-white border border-slate-300 flex items-center justify-center text-slate-700 font-extrabold text-2xl">
                  {selectedAvatarType === 'none' ? (
                    <User className="w-10 h-10 text-slate-500" />
                  ) : (
                    initials
                  )}
                </div>
              )}
              <label 
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-lg bg-white hover:bg-green-100 text-slate-800 border border-slate-300 flex items-center justify-center shadow-sm cursor-pointer"
                title="Upload Custom Photo"
              >
                <Camera className="w-3.5 h-3.5" />
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
            </div>

            <div className="flex-1 space-y-1.5 text-center sm:text-left">
              <div className="flex items-center justify-center sm:justify-start gap-2">
                <span className="text-sm font-bold text-slate-900">{name || 'Your Name'}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-green-100 text-green-900 border border-green-300 font-mono">
                  Verified Account
                </span>
              </div>
              <p className="text-xs text-slate-500 font-mono">@{username || 'user'}</p>
              
              <div className="pt-1 flex flex-wrap justify-center sm:justify-start gap-1.5">
                <button
                  type="button"
                  onClick={() => { setSelectedAvatarType('none'); setCustomAvatarUrl(''); }}
                  className={`px-2.5 py-1 text-[10px] font-semibold rounded-lg border cursor-pointer ${
                    selectedAvatarType === 'none' && !customAvatarUrl
                      ? 'bg-green-100 text-green-900 border-green-400 font-bold'
                      : 'bg-white border-slate-300 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Neutral Icon (No Avatar)
                </button>
                <button
                  type="button"
                  onClick={() => { setSelectedAvatarType('initials'); setCustomAvatarUrl(''); }}
                  className={`px-2.5 py-1 text-[10px] font-semibold rounded-lg border cursor-pointer ${
                    selectedAvatarType === 'initials' && !customAvatarUrl
                      ? 'bg-green-100 text-green-900 border-green-400 font-bold'
                      : 'bg-white border-slate-300 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Initials Badge
                </button>
                {customAvatarUrl && (
                  <button
                    type="button"
                    onClick={() => { setCustomAvatarUrl(''); setSelectedAvatarType('none'); }}
                    className="px-2 py-1 text-[10px] font-semibold rounded-lg bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 cursor-pointer"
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Display Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 focus:border-green-500 rounded-lg text-xs text-slate-900 outline-none"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Username Handle</label>
              <div className="relative">
                <Hash className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                  placeholder="e.g. john_engineer"
                  className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 focus:border-green-500 rounded-lg text-xs font-mono text-slate-900 outline-none"
                  required
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email / Gmail Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@example.com"
                  className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 focus:border-green-500 rounded-lg text-xs text-slate-900 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number</label>
              <div className="relative">
                <Smartphone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 focus:border-green-500 rounded-lg text-xs text-slate-900 outline-none font-mono"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Role / Designation</label>
            <div className="relative">
              <Briefcase className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Electronics Student, Hardware Innovator, Lab Researcher"
                className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 focus:border-green-500 rounded-lg text-xs text-slate-900 outline-none"
              />
            </div>
          </div>

          {/* Account Storage Namespace Info */}
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2.5">
            <Shield className="w-4 h-4 text-green-700 shrink-0 mt-0.5" />
            <div>
              <span className="text-slate-900 font-semibold">Private Cloud Account Storage: </span>
              All circuit netlists, custom values, and virtual world presets are private to your user profile (ID: <code className="text-green-800 font-mono text-[10px]">{user.id || 'usr_default'}</code>).
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-semibold text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-green-100 hover:bg-green-200 text-green-900 border border-green-400 font-bold rounded-lg text-xs flex items-center gap-2 cursor-pointer"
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
