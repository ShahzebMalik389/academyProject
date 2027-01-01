
import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  GraduationCap,
  UserRound,
} from 'lucide-react';

import type { AuthUser } from '../types';
import logo2 from '../assests/logo.png';

interface LoginProps {
  onLogin: (token: string, user: AuthUser, expiresAt: number) => void;
  notice?: string;
}

interface LoginResponse {
  success?: boolean;
  message?: string;
  token?: string;
  expiresAt?: number;
  user?: AuthUser;
}

function isSupportedUser(value: unknown): value is AuthUser {
  if (!value || typeof value !== 'object') return false;

  const user = value as Record<string, unknown>;

  return (
    typeof user.id === 'string' &&
    typeof user.name === 'string' &&
    typeof user.email === 'string' &&
    typeof user.mustChangePassword === 'boolean' &&
    (user.role === 'admin' ||
      user.role === 'student' ||
      user.role === 'teacher' ||
      user.role === 'accountant')
  );
}

const API_BASE_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '');

export default function Login({ onLogin, notice }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    try {
      setIsSubmitting(true);

      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data: LoginResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Unable to sign in.');
      }

      if (
        typeof data.token !== 'string' ||
        !data.token ||
        !isSupportedUser(data.user) ||
        typeof data.expiresAt !== 'number' ||
        !Number.isFinite(data.expiresAt)
      ) {
        throw new Error(
          'The server returned an incomplete authentication response.'
        );
      }

      if (
        data.user.role !== 'admin' &&
        data.user.role !== 'student' &&
        data.user.role !== 'teacher'
      ) {
        throw new Error(
          'This portal currently supports Admin, Teacher, and Student accounts only.'
        );
      }

      onLogin(data.token, data.user, data.expiresAt);
      setPassword('');
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : 'Unable to sign in.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-[750px] flex items-center justify-center overflow-hidden bg-[#F1F3F6] px-4 py-10 sm:px-6 lg:py-14">

      {/* Background */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_#e1e8f1,_transparent_40%),radial-gradient(circle_at_bottom_right,_#eee5d5,_transparent_38%)]" />

      <div className="relative z-10 w-full max-w-[1120px] overflow-hidden rounded-[26px] bg-white shadow-[0_25px_90px_rgba(15,23,42,0.13)]">

        <div className="grid lg:grid-cols-[0.9fr_1.1fr] min-h-[650px]">

          {/* LEFT BRANDING */}
        <section className="relative hidden flex-col justify-between overflow-hidden bg-[#0B1930] px-7 py-9 sm:px-11 sm:py-12 lg:flex lg:px-12">

            <div className="absolute -right-36 top-20 h-96 w-96 rounded-full border border-[#D5B77A]/20" />
            <div className="absolute -right-24 top-32 h-72 w-72 rounded-full border border-[#D5B77A]/20" />
            <div className="absolute -left-32 -bottom-32 h-80 w-80 rounded-full bg-[#18365D]/50 blur-3xl" />

            <div className="relative z-10 flex items-center gap-4">
              <div className="h-[62px] w-[62px] rounded-2xl bg-white p-1.5 shadow-xl">
                <img
                  src={logo2}
                  alt="MELCA Academy"
                  className="h-full w-full object-contain"
                />
              </div>

              <div>
                <h1 className="text-2xl font-black tracking-[2px] text-white">
                  MELCA
                </h1>
                <p className="mt-1 text-[9px] font-bold uppercase tracking-[2px] text-[#D5B77A]">
                  Academy
                </p>
              </div>
            </div>

            <div className="relative z-10 my-14 lg:my-0">
              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#D5B77A]/30 bg-white/5 px-4 py-2">
                <Sparkles size={14} className="text-[#D5B77A]" />
                <span className="text-[10px] font-semibold uppercase tracking-[2px] text-[#E7D4AD]">
                  Excellence in Education
                </span>
              </div>

              <h2 className="text-4xl font-bold leading-[1.2] tracking-tight text-white sm:text-5xl">
                Your Journey.
                <span className="mt-2 block text-[#D5B77A]">
                  Your Success.
                </span>
              </h2>

              <div className="mt-7 h-[2px] w-16 bg-[#D5B77A]" />

              <p className="mt-7 max-w-md text-sm leading-8 text-slate-300">
                A smarter way to stay connected with your education.
                Manage your academic activities and achieve more with
                the MELCA Academy Digital Portal.
              </p>

              <div className="mt-10 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-white/10 bg-white/[0.05] p-4">
                  <GraduationCap className="mb-3 text-[#D5B77A]" size={23} />
                  <p className="text-sm font-semibold text-white">
                    Learning
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Grow your knowledge
                  </p>
                </div>

                <div className="rounded-xl border border-white/10 bg-white/[0.05] p-4">
                  <ShieldCheck className="mb-3 text-[#D5B77A]" size={23} />
                  <p className="text-sm font-semibold text-white">
                    Security
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Protected access
                  </p>
                </div>
              </div>
            </div>

            <div className="relative z-10 border-t border-white/10 pt-6">
              <p className="text-[10px] font-semibold uppercase tracking-[2px] text-[#D5B77A]">
                Learn • Grow • Succeed
              </p>
              <p className="mt-2 text-xs text-slate-400">
                © {new Date().getFullYear()} MELCA Academy. All rights reserved.
              </p>
            </div>
          </section>

          {/* RIGHT LOGIN FORM */}
          <section className="flex items-center justify-center bg-white px-6 py-12 sm:px-12 lg:px-16">

            <div className="mx-auto w-full max-w-[430px]">

              {/* Form Header */}
              <div className="mb-9">
                <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-[#F8F4EB] text-[#A9874E]">
                  <UserRound size={23} />
                </div>

                <p className="text-[10px] font-bold uppercase tracking-[3px] text-[#A9874E]">
                  Official Academy Portal
                </p>

                <h2 className="mt-3 text-[32px] font-bold tracking-tight text-[#10233F] sm:text-[38px]">
                  Login  your dashboard
                </h2>

                <p className="mt-3 text-sm leading-7 text-slate-500">
                  Welcome back! Enter your credentials below to access
                  your personalized academy workspace.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">

                {/* Email */}
                <div>
                  <label
                    htmlFor="login-email"
                    className="mb-2.5 block text-[12px] font-bold text-[#263B57]"
                  >
                    Email Address
                  </label>

                  <div className="group relative">
                    <Mail
                      size={19}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-[#A9874E]"
                    />

                    <input
                      type="email"
                      id="login-email"
                      autoComplete="username"
                      placeholder="Enter your registered email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      className="h-[56px] w-full rounded-xl border border-slate-200 bg-[#F9FAFC] pl-12 pr-4 text-[14px] font-medium text-[#10233F] outline-none transition-all placeholder:font-normal placeholder:text-slate-400 hover:border-slate-300 focus:border-[#B99A65] focus:bg-white focus:ring-4 focus:ring-[#B99A65]/10"
                      required
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label
                    htmlFor="login-password"
                    className="mb-2.5 block text-[12px] font-bold text-[#263B57]"
                  >
                    Password
                  </label>

                  <div className="group relative">
                    <LockKeyhole
                      size={19}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-[#A9874E]"
                    />

                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="login-password"
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className="h-[56px] w-full rounded-xl border border-slate-200 bg-[#F9FAFC] pl-12 pr-12 text-[14px] font-medium text-[#10233F] outline-none transition-all placeholder:font-normal placeholder:text-slate-400 hover:border-slate-300 focus:border-[#B99A65] focus:bg-white focus:ring-4 focus:ring-[#B99A65]/10"
                      required
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((previous) => !previous)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition-colors hover:text-[#A9874E]"
                    >
                      {showPassword ? (
                        <EyeOff size={19} />
                      ) : (
                        <Eye size={19} />
                      )}
                    </button>
                  </div>
                </div>

                {/* Error / Notice */}
                {(notice || error) && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
                  >
                    {error || notice}
                  </div>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="group flex h-[56px] w-full items-center justify-center gap-3 rounded-xl bg-[#10233F] px-6 text-sm font-bold tracking-wide text-white shadow-lg shadow-[#10233F]/15 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#18365D] hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 focus:outline-none focus:ring-4 focus:ring-[#B99A65]/25"
                >
                  <span>
                    {isSubmitting ? 'Signing in...' : 'Access Dashboard'}
                  </span>

                  {!isSubmitting && (
                    <ArrowRight
                      size={18}
                      className="transition-transform duration-300 group-hover:translate-x-1"
                    />
                  )}
                </button>
              </form>

              {/* Security */}
              <div className="mt-8 flex items-start gap-3 border-t border-slate-100 pt-6">
                <ShieldCheck
                  size={19}
                  className="mt-0.5 shrink-0 text-[#A9874E]"
                />
                <div>
                  <p className="text-xs font-semibold text-[#263B57]">
                    Secure Account Access
                  </p>
                  <p className="mt-1 text-xs leading-6 text-slate-500">
                    Your account is protected. Never share your password
                    with anyone.
                  </p>
                </div>
              </div>

              <p className="mt-8 text-center text-[10px] font-semibold uppercase tracking-[2px] text-slate-400">
                MELCA Academy • Official Digital Portal
              </p>

            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
