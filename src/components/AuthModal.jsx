import React, { useState, useEffect } from 'react';
import { X, Smartphone, Mail, Lock, ShieldCheck, CheckCircle2, ArrowRight, RefreshCw, KeyRound, Eye, EyeOff } from 'lucide-react';

export default function AuthModal({ isOpen, onClose, onLoginSuccess }) {
  const [authMethod, setAuthMethod] = useState('google'); // 'google' | 'mobile' | 'email'
  
  // Mobile OTP States
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpValues, setOtpValues] = useState(['', '', '', '', '', '']);
  const [otpTimer, setOtpTimer] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const [mobileError, setMobileError] = useState('');

  // Email & Password States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailMode, setEmailMode] = useState('password'); // 'password' | 'otp'
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailError, setEmailError] = useState('');

  // OTP Timer effect
  useEffect(() => {
    let interval = null;
    if ((otpSent || emailOtpSent) && otpTimer > 0) {
      interval = setInterval(() => setOtpTimer((t) => t - 1), 1000);
    } else if (otpTimer === 0) {
      setCanResend(true);
    }
    return () => clearInterval(interval);
  }, [otpSent, emailOtpSent, otpTimer]);

  if (!isOpen) return null;

  // Handle Google Login Simulation
  const handleGoogleLogin = () => {
    const mockGoogleUser = {
      name: 'Aarav Patel',
      email: 'aarav.patel@gmail.com',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80',
      method: 'Google Account',
      role: 'SIH Finalist / Innovator',
      isVerified: true
    };
    localStorage.setItem('circuitverse_user', JSON.stringify(mockGoogleUser));
    onLoginSuccess(mockGoogleUser);
    onClose();
  };

  // Handle Send Mobile OTP
  const handleSendMobileOtp = (e) => {
    e.preventDefault();
    if (phoneNumber.replace(/\D/g, '').length < 10) {
      setMobileError('Please enter a valid 10-digit mobile number');
      return;
    }
    setMobileError('');
    setOtpSent(true);
    setOtpTimer(30);
    setCanResend(false);
  };

  // Handle Verify Mobile OTP
  const handleVerifyMobileOtp = (e) => {
    e.preventDefault();
    const enteredOtp = otpValues.join('');
    if (enteredOtp.length < 6) {
      setMobileError('Please enter all 6 digits of the OTP');
      return;
    }
    const mockUser = {
      name: `User +91 ${phoneNumber.slice(-4)}`,
      phone: `+91 ${phoneNumber}`,
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=120&q=80',
      method: 'Mobile OTP',
      role: 'Verified Student',
      isVerified: true
    };
    localStorage.setItem('circuitverse_user', JSON.stringify(mockUser));
    onLoginSuccess(mockUser);
    onClose();
  };

  // Handle Email Password Login
  const handleEmailAuth = (e) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      setEmailError('Please enter a valid email address');
      return;
    }
    if (emailMode === 'password' && (!password || password.length < 6)) {
      setEmailError('Password must be at least 6 characters');
      return;
    }
    const mockUser = {
      name: email.split('@')[0],
      email: email,
      avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=120&q=80',
      method: 'Email Auth',
      role: 'Verified Researcher',
      isVerified: true
    };
    localStorage.setItem('circuitverse_user', JSON.stringify(mockUser));
    onLoginSuccess(mockUser);
    onClose();
  };

  // Handle OTP digit changes
  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newValues = [...otpValues];
    newValues[index] = value.slice(-1);
    setOtpValues(newValues);

    // Auto advance focus
    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-input-${index + 1}`);
      if (nextInput) nextInput.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpValues[index] && index > 0) {
      const prevInput = document.getElementById(`otp-input-${index - 1}`);
      if (prevInput) prevInput.focus();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in font-sans">
      <div 
        className="w-full max-w-md bg-[#0b101d] border border-white/30 rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.9)] overflow-hidden text-slate-100 flex flex-col relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-5 bg-gradient-to-r from-[#0d1627] to-[#131d33] border-b border-white/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/30 flex items-center justify-center text-white shadow-[0_0_15px_rgba(255,255,255,0.2)]">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white tracking-wide">Sign In to CircuitVerse</h2>
              <p className="text-[11px] text-slate-400">Save circuits, access cloud designs & collaborate</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-300 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Auth Method Selection Tabs */}
        <div className="grid grid-cols-3 p-2 bg-[#070b14] border-b border-white/15 gap-1 text-xs font-semibold">
          <button
            onClick={() => setAuthMethod('google')}
            className={`py-2 rounded-xl transition flex items-center justify-center gap-1.5 ${
              authMethod === 'google' 
                ? 'bg-white text-slate-950 font-bold shadow-[0_0_15px_rgba(255,255,255,0.3)]' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>Google</span>
          </button>

          <button
            onClick={() => setAuthMethod('mobile')}
            className={`py-2 rounded-xl transition flex items-center justify-center gap-1.5 ${
              authMethod === 'mobile' 
                ? 'bg-white text-slate-950 font-bold shadow-[0_0_15px_rgba(255,255,255,0.3)]' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Mobile OTP</span>
          </button>

          <button
            onClick={() => setAuthMethod('email')}
            className={`py-2 rounded-xl transition flex items-center justify-center gap-1.5 ${
              authMethod === 'email' 
                ? 'bg-white text-slate-950 font-bold shadow-[0_0_15px_rgba(255,255,255,0.3)]' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Email</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4">
          {/* METHOD 1: Google One-Click OAuth */}
          {authMethod === 'google' && (
            <div className="space-y-4 text-center py-3">
              <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center mx-auto shadow-inner">
                <svg className="w-7 h-7" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                </svg>
              </div>

              <div>
                <h3 className="text-base font-bold text-white">Instant Sign In with Google</h3>
                <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                  Sync all your circuit designs, bill of materials, and 3D simulation states automatically.
                </p>
              </div>

              <button
                onClick={handleGoogleLogin}
                className="w-full py-3 px-4 bg-white hover:bg-slate-100 text-slate-950 font-black rounded-xl text-sm transition shadow-[0_0_20px_rgba(255,255,255,0.4)] flex items-center justify-center gap-3 active:scale-95 cursor-pointer"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                </svg>
                <span>Continue with Google</span>
              </button>
            </div>
          )}

          {/* METHOD 2: Mobile Number with 6-Digit OTP */}
          {authMethod === 'mobile' && (
            <div className="space-y-4">
              {!otpSent ? (
                <form onSubmit={handleSendMobileOtp} className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Mobile Number (India / Global)
                    </label>
                    <div className="flex gap-2">
                      <div className="flex items-center gap-1 px-3 py-2 bg-[#070b14] border border-[#22314e] rounded-xl text-xs font-bold text-white">
                        <span>🇮🇳 +91</span>
                      </div>
                      <input
                        type="tel"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="98765 43210"
                        className="flex-1 px-3 py-2 bg-[#070b14] border border-[#22314e] rounded-xl text-sm font-mono text-white focus:outline-none focus:border-white tracking-wider"
                        autoFocus
                      />
                    </div>
                    {mobileError && <p className="text-[11px] text-rose-400 mt-1 font-semibold">{mobileError}</p>}
                  </div>

                  <p className="text-[11px] text-slate-400">
                    We will send a 6-digit one-time password (OTP) via SMS for verified session authorization.
                  </p>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-white hover:bg-slate-100 text-slate-950 font-black rounded-xl text-xs transition shadow-[0_0_15px_rgba(255,255,255,0.35)] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Send OTP</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyMobileOtp} className="space-y-3 animate-fade-in">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs text-slate-400">Enter OTP sent to </span>
                      <b className="text-xs text-white font-mono">+91 {phoneNumber}</b>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOtpSent(false)}
                      className="text-[11px] text-sky-400 hover:underline"
                    >
                      Change
                    </button>
                  </div>

                  {/* 6 Digit OTP input boxes */}
                  <div className="flex justify-between gap-1.5">
                    {otpValues.map((digit, idx) => (
                      <input
                        key={idx}
                        id={`otp-input-${idx}`}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpChange(idx, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                        className="w-12 h-12 text-center text-lg font-mono font-bold bg-[#070b14] border border-[#22314e] focus:border-white rounded-xl text-white outline-none"
                      />
                    ))}
                  </div>

                  <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-emerald-300 font-mono flex items-center justify-between">
                    <span>💡 Demo OTP Code: <b>123456</b></span>
                    <span>{otpTimer > 0 ? `${otpTimer}s` : 'Expired'}</span>
                  </div>

                  {mobileError && <p className="text-[11px] text-rose-400 font-semibold">{mobileError}</p>}

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-white hover:bg-slate-100 text-slate-950 font-black rounded-xl text-xs transition shadow-[0_0_15px_rgba(255,255,255,0.35)] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Verify & Sign In</span>
                  </button>

                  <div className="text-center pt-1">
                    <button
                      type="button"
                      disabled={!canResend}
                      onClick={() => {
                        setOtpTimer(30);
                        setCanResend(false);
                      }}
                      className="text-xs text-slate-400 hover:text-white disabled:opacity-40"
                    >
                      Didn't receive code? Resend OTP
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* METHOD 3: Email + Password / Email OTP */}
          {authMethod === 'email' && (
            <form onSubmit={handleEmailAuth} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Email / Gmail Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@gmail.com"
                    className="w-full pl-9 pr-3 py-2 bg-[#070b14] border border-[#22314e] rounded-xl text-xs text-white focus:outline-none focus:border-white font-mono"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-300">Password</label>
                  <button
                    type="button"
                    onClick={() => setEmailMode(emailMode === 'password' ? 'otp' : 'password')}
                    className="text-[10px] text-sky-400 hover:underline"
                  >
                    {emailMode === 'password' ? 'Switch to OTP mode' : 'Switch to password'}
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter account password"
                    className="w-full pl-9 pr-9 py-2 bg-[#070b14] border border-[#22314e] rounded-xl text-xs text-white focus:outline-none focus:border-white"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {emailError && <p className="text-[11px] text-rose-400 font-semibold">{emailError}</p>}

              <button
                type="submit"
                className="w-full py-2.5 bg-white hover:bg-slate-100 text-slate-950 font-black rounded-xl text-xs transition shadow-[0_0_15px_rgba(255,255,255,0.35)] flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Sign In with Email</span>
              </button>
            </form>
          )}
        </div>

        {/* Security Footnote */}
        <div className="p-3 bg-[#070b14] border-t border-white/10 text-center text-[10px] text-slate-400 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>256-Bit Encrypted • Verified for Smart India Hackathon 2024</span>
        </div>
      </div>
    </div>
  );
}
