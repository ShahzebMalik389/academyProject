import { useState } from 'react';
import type { FormEvent } from 'react';
import { CiLogin } from 'react-icons/ci';
import type { AuthUser } from '../types';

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

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function Login({ onLogin, notice }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
        body: JSON.stringify({ email: email.trim(), password }),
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
        throw new Error('The server returned an incomplete authentication response.');
      }

      if (
        data.user.role !== 'admin' &&
        data.user.role !== 'student' &&
        data.user.role !== 'teacher'
      ) {
        throw new Error('This portal currently supports Admin, Teacher, and Student accounts only.');
      }

      onLogin(data.token, data.user, data.expiresAt);
      setPassword('');
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Unable to sign in.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-md">
        <h2 className="text-2xl font-bold text-center mb-6 text-slate-800">Login</h2>
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label htmlFor="login-email" className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              Email
            </label>
            <input
              type="email"
              id="login-email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 focus:border-blue-500 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all font-medium text-slate-700"
              required
            />
          </div>
          <div className="mb-6">
            <label htmlFor="login-password" className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              Password
            </label>
            <input
              type="password"
              id="login-password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 focus:border-blue-500 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all font-medium text-slate-700"
              required
            />
          </div>
          {(notice || error) && (
            <p role="alert" className="text-red-600 text-sm mb-4">{error || notice}</p>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full flex gap-1 items-center justify-center text-center bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-xl transition-all duration-200 text-sm shadow-md shadow-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <CiLogin size={20} />
            {isSubmitting ? 'Signing in...' : 'Login'}
          </button>
        </form>
      </div>
    </div>
  );
}
