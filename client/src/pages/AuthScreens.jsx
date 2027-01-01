import React, { useState, useEffect } from 'react';
import { apiFetch } from '../api';

const ROLES = ['Customer', 'Seller', 'Sales Rep', 'Officer', 'Admin'];
const SIGNUP_ROLES = ROLES.filter((role) => role !== 'Admin');

export default function AuthScreens({ onAuthSuccess }) {
  const [screen, setScreen] = useState('login');
  const [selectedRole, setSelectedRole] = useState('Customer');
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', confirmPassword: '', officerId: '' });
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleLogin = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: form.email, password: form.password, role: selectedRole, officerId: form.officerId }),
      });
      localStorage.setItem('et_token', data.token);
      localStorage.setItem('et_user', JSON.stringify(data.user));
      onAuthSuccess(data.user);
    } catch (err) {
      if (err.status === 403 && err.data?.requiresVerification) {
        setForm((current) => ({ ...current, email: err.data.email || current.email }));
        setOtp(Array(6).fill(''));
        setError('');
        setInfo('We’ve sent a 6-digit verification code to your email.');
        setScreen('verify');
      } else {
        setError(err.message);
      }
    } finally { setLoading(false); }
  };

  const handleRegister = async (e) => {
    e.preventDefault(); setError('');
    if (form.password !== form.confirmPassword) return setError('Passwords do not match');
    setLoading(true);
    try {
      const data = await apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ ...form, role: selectedRole }),
      });
      if (!data.requiresVerification) throw new Error(data.message || 'Could not start email verification.');
      setForm((current) => ({ ...current, email: data.email || current.email }));
      setInfo(data.message || 'Verification code sent to your email.');
      setOtp(Array(6).fill(''));
      setScreen('verify');
    } catch (err) {
      if (err.data?.requiresVerification) {
        setForm((current) => ({ ...current, email: err.data.email || current.email }));
        setOtp(Array(6).fill(''));
        setInfo(err.message);
        setScreen('verify');
      } else {
        setError(err.message);
      }
    } finally { setLoading(false); }
  };

  const handleVerify = async (e) => {
    e.preventDefault(); setError('');
    if (otp.join('').length !== 6) return setError('Enter the complete 6-digit verification code.');
    setLoading(true);
    try {
      const data = await apiFetch('/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ email: form.email, code: otp.join('') }),
      });
      localStorage.setItem('et_token', data.token);
      localStorage.setItem('et_user', JSON.stringify(data.user));
      onAuthSuccess(data.user);
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  };
  const handleResend = async () => {
    if (cooldown > 0) return;
    try {
      const data = await apiFetch('/auth/resend-code', { method: 'POST', body: JSON.stringify({ email: form.email }) });
      setInfo(data.message || 'A new verification code was sent.');
      setOtp(Array(6).fill(''));
      setCooldown(30);
      setError('');
    } catch (err) { setError(err.message); }
  };

  const handleForgot = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const data = await apiFetch('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email: form.email }) });
      setInfo(data.devCode ? `Reset code sent to ${form.email} (Demo code: ${data.devCode})` : `A reset code was sent to ${form.email}.`);
      setResetCode(data.devCode || ''); setScreen('reset');
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  };

  const handleReset = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const data = await apiFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ email: form.email, code: resetCode, newPassword }),
      });
      setInfo(data.message); setScreen('login');
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  };

  const quickFill = (role, email, officerId = '') => {
    setSelectedRole(role); setForm({ ...form, email, password: 'Password123', officerId });
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col items-center justify-center overflow-x-hidden p-3 sm:p-4 auth-screen">
      <div className="auth-card auth-entrance w-full max-w-md p-6 sm:p-8">
        <div className="text-center mb-5">
          <div className="mb-3 flex justify-center">
            <img src="/logo.png" alt="EstateTrust Real Estate" className="h-28 w-44 object-contain drop-shadow-sm sm:h-32 sm:w-52" />
          </div>
          <h1 className="screen-title mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
            {screen === 'login' ? 'Welcome back' : screen === 'signup' ? 'Create account' : screen === 'verify' ? 'Verify Your Email' : screen === 'forgot' ? 'Forgot password' : 'Change password'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {screen === 'login' ? 'Choose how you want to sign in.' : screen === 'signup' ? "We'll send a code to verify your email." : screen === 'verify' ? 'Enter the 6-digit code sent to your email address.' : 'Enter your email and reset details.'}
          </p>
        </div>
        {error && <div className="mb-3 p-3 rounded-xl bg-rose-50 text-rose-700 text-xs">{error}</div>}
        {info && <div className="mb-3 p-3 rounded-xl bg-amber-50 text-amber-900 text-xs">{info}</div>}

        {screen === 'login' && (
          <form onSubmit={handleLogin} className="space-y-3.5">
            <div className="flex flex-wrap gap-1.5" aria-label="Choose sign-in role">
              {ROLES.map((r) => (
                <button type="button" key={r} onClick={() => setSelectedRole(r)} aria-pressed={selectedRole === r} className={`role-option px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer ${selectedRole === r ? 'is-selected' : ''}`}>
                  {r === 'Sales Rep' ? 'Sales rep' : r}
                </button>
              ))}
            </div>
            <input type="email" required placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="form-control w-full px-3.5 py-2.5 text-sm" />
            <input type="password" required placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="form-control w-full px-3.5 py-2.5 text-sm" />
            {selectedRole === 'Officer' && <input type="text" required placeholder="Officer ID (e.g. LAG-0041)" value={form.officerId} onChange={(e) => setForm({ ...form, officerId: e.target.value })} className="form-control w-full px-3.5 py-2.5 text-sm" />}
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Remember me</span>
              <button type="button" onClick={() => setScreen('forgot')} className="text-[#5B5BD6] underline cursor-pointer">Forgot password?</button>
            </div>
            <button type="submit" disabled={loading} className="primary-action w-full py-3 rounded-xl text-sm cursor-pointer">{loading ? 'Signing in...' : 'Sign in'}</button>
            <p className="text-center text-xs text-slate-600">New here? <button type="button" onClick={() => { if (selectedRole === 'Admin') setSelectedRole('Customer'); setScreen('signup'); }} className="text-[#9A7415] underline cursor-pointer">Create an account</button></p>
            <div className="pt-2 border-t border-slate-100 flex flex-wrap justify-center gap-1.5">
              <button type="button" onClick={() => quickFill('Customer', 'amaka@example.com')} className="text-[11px] px-2 py-1 rounded-lg bg-slate-100 text-slate-600 cursor-pointer">Customer</button>
              <button type="button" onClick={() => quickFill('Seller', 'adebayo@example.com')} className="text-[11px] px-2 py-1 rounded-lg bg-slate-100 text-slate-600 cursor-pointer">Seller</button>
              <button type="button" onClick={() => quickFill('Sales Rep', 'chioma@estatetrust.ng')} className="text-[11px] px-2 py-1 rounded-lg bg-slate-100 text-slate-600 cursor-pointer">Sales rep</button>
              <button type="button" onClick={() => quickFill('Officer', 'officer@estatetrust.ng', 'LAG-0041')} className="text-[11px] px-2 py-1 rounded-lg bg-slate-100 text-slate-600 cursor-pointer">Officer</button>
              <button type="button" onClick={() => quickFill('Admin', 'admin@estatetrust.ng')} className="text-[11px] px-2 py-1 rounded-lg bg-slate-100 text-slate-600 cursor-pointer">Admin</button>
            </div>
          </form>
        )}

        {screen === 'signup' && (
          <form onSubmit={handleRegister} className="space-y-2.5">
            <div className="space-y-2" aria-label="Choose account role">
              <p className="text-xs font-semibold text-slate-600">Create an account as</p>
              <div className="flex flex-wrap gap-1.5">
                {SIGNUP_ROLES.map((role) => (
                  <button type="button" key={role} onClick={() => setSelectedRole(role)} aria-pressed={selectedRole === role} className={`role-option rounded-full px-3 py-1.5 text-xs font-medium cursor-pointer ${selectedRole === role ? 'is-selected' : ''}`}>
                    {role === 'Sales Rep' ? 'Sales rep' : role}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-500">Admin access is assigned by an existing administrator.</p>
            </div>
            <input type="text" required placeholder="Full name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="form-control w-full px-3.5 py-2 text-sm" />
            <input type="email" required placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="form-control w-full px-3.5 py-2 text-sm" />
            <input type="tel" required placeholder="Phone number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="form-control w-full px-3.5 py-2 text-sm" />
            {selectedRole === 'Officer' && <input type="text" required placeholder="Officer ID" value={form.officerId} onChange={(e) => setForm({ ...form, officerId: e.target.value })} className="w-full px-3.5 py-2 rounded-xl bg-slate-100 border border-slate-200 text-sm" />}
            <input type="password" required placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="form-control w-full px-3.5 py-2 text-sm" />
            <input type="password" required placeholder="Confirm password" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} className="form-control w-full px-3.5 py-2 text-sm" />
            <button type="submit" disabled={loading} className="primary-action w-full py-3 rounded-xl text-sm cursor-pointer">Create account</button>
            <p className="text-center text-xs"><button type="button" onClick={() => setScreen('login')} className="text-[#9A7415] underline cursor-pointer">Already registered? Sign in</button></p>
          </form>
        )}

        {screen === 'verify' && (
          <form onSubmit={handleVerify} className="space-y-4">
            <div className="rounded-xl border border-[#C59B27]/30 bg-[#FAF5E8] px-3 py-2.5 text-center text-sm font-semibold text-[#0B1F3A]">
              {form.email}
            </div>
            <div className="otp-inputs flex justify-center gap-2">
              {otp.map((d, i) => (
                <input
                  key={i}
                  aria-label={`Verification digit ${i + 1}`}
                  inputMode="numeric"
                  maxLength={1}
                  value={d}
                  onPaste={(e) => {
                    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
                    if (!pasted) return;
                    e.preventDefault();
                    const digits = Array(6).fill('');
                    [...pasted].forEach((digit, index) => { digits[index] = digit; });
                    setOtp(digits);
                    e.currentTarget.parentElement?.querySelectorAll('input')[Math.min(pasted.length, 5)]?.focus();
                  }}
                  onChange={(e) => {
                    const n = [...otp];
                    const digits = e.target.value.replace(/\D/g, '');
                    if (digits.length > 1) {
                      [...digits.slice(0, otp.length)].forEach((digit, index) => { n[index] = digit; });
                    } else {
                      n[i] = digits;
                    }
                    setOtp(n);
                    if (digits && i < otp.length - 1) {
                      const nextIndex = digits.length > 1 ? Math.min(digits.length, otp.length - 1) : i + 1;
                      e.currentTarget.parentElement?.querySelectorAll('input')[nextIndex]?.focus();
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Backspace' && !otp[i] && i > 0) e.currentTarget.previousElementSibling?.focus();
                  }}
                  className="form-control w-10 h-11 text-center font-bold"
                />
              ))}
            </div>
            <button type="submit" disabled={loading || otp.join('').length !== 6} className="primary-action w-full py-3 rounded-xl text-sm cursor-pointer">{loading ? 'Verifying…' : 'Verify & Continue'}</button>
            <p className="text-center text-xs"><button type="button" disabled={loading || cooldown > 0} onClick={handleResend} className="font-semibold text-[#85630F] underline disabled:cursor-not-allowed disabled:opacity-60">{cooldown > 0 ? `Resend Code in ${cooldown}s` : 'Resend Code'}</button></p>
          </form>
        )}

        {screen === 'forgot' && (
          <form onSubmit={handleForgot} className="space-y-3">
            <input type="email" required placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="form-control w-full px-3.5 py-2.5 text-sm" />
            <button type="submit" className="primary-action w-full py-3 rounded-xl text-sm cursor-pointer">Send reset code</button>
            <p className="text-center text-xs"><button type="button" onClick={() => setScreen('login')} className="text-[#5B5BD6] underline cursor-pointer">Back to sign in</button></p>
          </form>
        )}

        {screen === 'reset' && (
          <form onSubmit={handleReset} className="space-y-3">
            <input type="text" required placeholder="Reset code" value={resetCode} onChange={(e) => setResetCode(e.target.value)} className="form-control w-full px-3.5 py-2.5 text-sm" />
            <input type="password" required placeholder="New password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="form-control w-full px-3.5 py-2.5 text-sm" />
            <button type="submit" className="primary-action w-full py-3 rounded-xl text-sm cursor-pointer">Change password</button>
          </form>
        )}
      </div>
    </div>
  );
}
