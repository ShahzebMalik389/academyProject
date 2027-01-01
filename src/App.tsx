
import { useEffect, useState } from 'react';
import {
  BookOpen,
  GraduationCap,
  Users,
  LayoutDashboard,
  Send,
  Menu,
  X,
  UserCog,
  LogIn,
  LogOut,
  ChevronRight,
} from 'lucide-react';

import Home from './components/Home';
import Courses from './components/Courses';
import Dashboard from './components/Dashboard';
import StudentPortal from './components/StudentPortal';
import TeacherDashboard from './components/TeacherDashboard';
import Contact from './components/Contact';
import Login from './components/Login';
import ChangeStudentPassword from './components/ChangeStudentPassword';
import StaffMember from './components/StaffMember';
import logo2 from './assests/logo.png';

import type { AuthUser } from './types';
import {
  AUTH_EXPIRED_EVENT,
  authFetch,
  clearAuthSession,
  readAuthSession,
  saveAuthSession,
} from './utils/auth';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '');

interface AuthProfileResponse {
  success: boolean;
  message?: string;
  user?: AuthUser;
}

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authNotice, setAuthNotice] = useState('');
  const [authLoading, setAuthLoading] = useState(() => Boolean(readAuthSession()));
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    const expireSession = () => {
      clearAuthSession();
      setAuthUser(null);
      setSessionExpiresAt(null);
      setAuthNotice('Your session expired. Please sign in again.');
      setActiveTab('login');
      setAuthLoading(false);
    };

    window.addEventListener(AUTH_EXPIRED_EVENT, expireSession);

    const session = readAuthSession();

    if (!session) {
      setAuthLoading(false);
      return () => window.removeEventListener(AUTH_EXPIRED_EVENT, expireSession);
    }

    const validateSession = async () => {
      let invalidSession = false;

      try {
        const response = await authFetch(`${API_BASE_URL}/api/auth/me`);
        const data: AuthProfileResponse = await response.json();

        if (response.status === 401) {
          invalidSession = true;
          throw new Error(data.message || 'Session expired. Please sign in again.');
        }

        if (!response.ok || !data.success || !data.user) {
          throw new Error(data.message || 'Unable to validate your session.');
        }

        if (
          data.user.role !== 'admin' &&
          data.user.role !== 'teacher' &&
          data.user.role !== 'student'
        ) {
          invalidSession = true;
          throw new Error('This portal currently supports Admin, Teacher, and Student accounts.');
        }

        if (!active) return;

        saveAuthSession({ ...session, user: data.user });
        setAuthUser(data.user);
        setSessionExpiresAt(session.expiresAt);

        setActiveTab(
          data.user.role === 'admin' || data.user.role === 'teacher'
            ? 'dashboard'
            : 'studentPortal'
        );
      } catch (error) {
        if (!active) return;

        if (invalidSession) clearAuthSession();

        setAuthUser(null);
        setSessionExpiresAt(null);
        setAuthNotice(
          error instanceof Error
            ? error.message
            : 'Session expired. Please sign in again.'
        );
        setActiveTab('login');
      } finally {
        if (active) setAuthLoading(false);
      }
    };

    void validateSession();

    return () => {
      active = false;
      window.removeEventListener(AUTH_EXPIRED_EVENT, expireSession);
    };
  }, []);

  useEffect(() => {
    if (!authUser || !sessionExpiresAt) return;

    const timer = setTimeout(() => {
      clearAuthSession();
      setAuthUser(null);
      setSessionExpiresAt(null);
      setAuthNotice('Your session expired. Please sign in again.');
      setActiveTab('login');
    }, Math.max(0, sessionExpiresAt - Date.now()));

    return () => clearTimeout(timer);
  }, [authUser, sessionExpiresAt]);

  const handleLogin = (token: string, user: AuthUser, expiresAt: number) => {
    saveAuthSession({ token, user, expiresAt });
    setAuthUser(user);
    setSessionExpiresAt(expiresAt);
    setAuthNotice('');

    setActiveTab(
      user.role === 'admin' || user.role === 'teacher'
        ? 'dashboard'
        : 'studentPortal'
    );
  };

  const handleStudentPasswordChanged = () => {
    if (!authUser) return;

    const updatedUser = { ...authUser, mustChangePassword: false };
    const session = readAuthSession();

    if (session) saveAuthSession({ ...session, user: updatedUser });

    setAuthUser(updatedUser);
    setActiveTab('studentPortal');
  };

  const handleLogout = () => {
    clearAuthSession();
    setAuthUser(null);
    setSessionExpiresAt(null);
    setAuthNotice('');
    setActiveTab('home');
    setMobileOpen(false);
  };

  const navigateTo = (tab: string, _emailOrId?: string) => {
    if (tab === 'dashboard' || tab === 'studentPortal') {
      if (!authUser) {
        setActiveTab('login');
      } else if (
        tab === 'dashboard' &&
        authUser.role !== 'admin' &&
        authUser.role !== 'teacher'
      ) {
        setActiveTab(authUser.role === 'student' ? 'studentPortal' : 'home');
      } else if (tab === 'studentPortal' && authUser.role !== 'student') {
        setActiveTab(authUser.role === 'admin' ? 'dashboard' : 'home');
      } else {
        setActiveTab(tab);
      }
    } else {
      setActiveTab(tab);
    }

    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems = [
    { id: 'home', name: 'Home', icon: BookOpen },
    { id: 'courses', name: 'Courses', icon: GraduationCap },
    { id: 'studentPortal', name: 'Student Portal', icon: Users },
    {
      id: 'dashboard',
      name: authUser?.role === 'teacher' ? 'Teacher Dashboard' : 'Dashboard',
      icon: LayoutDashboard,
    },
    { id: 'contact', name: 'Admissions', icon: Send },
    { id: 'staffMember', name: 'Our Staff', icon: UserCog },
  ];

  const visibleNavItems = navItems.filter((item) => {
    if (authUser?.mustChangePassword) return false;
    if (!authUser) return true;

    if (item.id === 'dashboard') {
      return authUser.role === 'admin' || authUser.role === 'teacher';
    }

    if (item.id === 'studentPortal') {
      return authUser.role === 'student';
    }

    return true;
  });

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-800">

      {/* Public-site header is hidden inside the full-screen admin workspace. */}
      {!(activeTab === 'dashboard' && authUser?.role === 'admin') && <>
      {/* Top Information Bar */}
      <div className="hidden sm:block bg-[#102A56] text-white">
        <div className="max-w-[1440px] mx-auto px-6 xl:px-10 h-9 flex items-center justify-between">
          <p className="text-[10px] font-semibold tracking-[1.5px] uppercase text-blue-100">
            Muslim English Language & Computer Academy
          </p>
          <p className="text-[10px] font-medium tracking-wide text-blue-100">
            Learn • Grow • Succeed
          </p>
        </div>
      </div>

      {/* Professional Navbar */}
      <header className="sticky top-0 z-50 bg-white border-b border-slate-200 shadow-[0_4px_20px_rgba(15,23,42,0.045)]">

        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 xl:px-10">

          <div className="h-[76px] flex items-center justify-between gap-5">

            {/* Academy Logo */}
            <button
              type="button"
              onClick={() => navigateTo('home')}
              aria-label="Go to MELCA homepage"
              className="flex items-center gap-2.5 shrink-0 text-left group"
            >
              <div className="h-12 w-12 sm:h-[54px] sm:w-[54px] rounded-xl flex items-center justify-center overflow-hidden bg-white border border-slate-100 group-hover:border-blue-200 transition-all">
                <img
                  src={logo2}
                  alt="MELCA Academy Logo"
                  className="h-full w-full object-contain p-1 group-hover:scale-105 transition-transform"
                />
              </div>

              <div className="leading-none">
                <span className="block text-[23px] sm:text-[25px] font-black tracking-tight text-[#102A56]">
                  MELCA
                </span>
                <span className="block mt-1.5 text-[8px] sm:text-[9px] font-bold tracking-[1.8px] uppercase text-slate-500">
                  Academy
                </span>
              </div>
            </button>

            {/* Desktop Navigation */}
            <nav
              aria-label="Main navigation"
              className="hidden lg:flex items-center gap-1 bg-slate-50 border border-slate-100 rounded-xl p-1"
            >
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex items-center gap-2 px-3 xl:px-3.5 py-2.5 rounded-lg text-[12px] xl:text-[13px] font-semibold whitespace-nowrap transition-all duration-200 ${
                      isActive
                        ? 'bg-[#102A56] text-white shadow-sm'
                        : 'text-slate-600 hover:bg-white hover:text-[#102A56]'
                    }`}
                  >
                    <Icon size={15} strokeWidth={2.2} />
                    {item.name}
                  </button>
                );
              })}
            </nav>

            {/* Account Action */}
            <div className="hidden lg:flex items-center shrink-0">
              {authUser ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2 px-5 py-3 rounded-lg bg-[#102A56] text-white text-sm font-bold hover:bg-[#1D427B] transition-all shadow-sm"
                >
                  <LogOut size={16} />
                  Logout
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigateTo('login')}
                  className={`flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-bold transition-all ${
                    activeTab === 'login'
                      ? 'bg-blue-50 text-[#102A56] border border-blue-100'
                      : 'bg-[#102A56] text-white hover:bg-[#1D427B] shadow-sm'
                  }`}
                >
                  <LogIn size={16} />
                  Login
                  <ChevronRight size={15} />
                </button>
              )}
            </div>

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMobileOpen((previous) => !previous)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              className="lg:hidden h-11 w-11 flex items-center justify-center rounded-xl border border-slate-200 text-[#102A56] hover:bg-blue-50 transition-colors"
            >
              {mobileOpen ? <X size={23} /> : <Menu size={23} />}
            </button>

          </div>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="lg:hidden bg-white border-t border-slate-100 shadow-lg">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4">

              <p className="px-3 mb-3 text-[10px] font-bold uppercase tracking-[2px] text-slate-400">
                Main Menu
              </p>

              <nav aria-label="Mobile navigation" className="space-y-1">
                {visibleNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-left transition-all ${
                        isActive
                          ? 'bg-[#102A56] text-white'
                          : 'text-slate-600 hover:bg-slate-50 hover:text-[#102A56]'
                      }`}
                    >
                      <Icon size={18} />
                      <span className="flex-1">{item.name}</span>
                      {isActive && <span className="h-2 w-2 rounded-full bg-white" />}
                    </button>
                  );
                })}
              </nav>

              <div className="mt-4 pt-4 border-t border-slate-100">
                {authUser ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#102A56] px-4 py-3.5 text-sm font-bold text-white hover:bg-[#1D427B] transition-colors"
                  >
                    <LogOut size={18} />
                    Logout
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigateTo('login')}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#102A56] px-4 py-3.5 text-sm font-bold text-white hover:bg-[#1D427B] transition-colors"
                  >
                    <LogIn size={18} />
                    Login to Portal
                    <ChevronRight size={16} />
                  </button>
                )}
              </div>

            </div>
          </div>
        )}

      </header>
      </>}

      {/* Main Content */}
      <main className={activeTab === 'dashboard' && authUser?.role === 'admin' ? 'h-screen w-full flex-1 overflow-hidden p-0' : 'flex-grow w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'}>

        {authLoading ? (
          <div className="py-16 text-center text-slate-500">
            Checking secure session...
          </div>
        ) : authUser?.role === 'student' && authUser.mustChangePassword ? (
          <ChangeStudentPassword
            onComplete={handleStudentPasswordChanged}
            onLogout={handleLogout}
          />
        ) : (
          <>
            {activeTab === 'home' && <Home onNavigate={navigateTo} />}

            {activeTab === 'courses' && <Courses onNavigate={navigateTo} />}

            {activeTab === 'studentPortal' && authUser?.role === 'student' && (
              <StudentPortal onLogout={handleLogout} />
            )}

            {activeTab === 'dashboard' && authUser?.role === 'admin' && (
              <Dashboard role="admin" onLogout={handleLogout} />
            )}

            {activeTab === 'dashboard' && authUser?.role === 'teacher' && (
            <TeacherDashboard onLogout={handleLogout} />
            )}

            {activeTab === 'contact' && <Contact />}

            {activeTab === 'staffMember' && <StaffMember />}

            {activeTab === 'login' && (
              <Login onLogin={handleLogin} notice={authNotice} />
            )}
          </>
        )}

      </main>

      {/* Public-site footer is hidden inside the full-screen admin workspace. */}
      ```tsx
{!(activeTab === 'dashboard' && authUser?.role === 'admin') && (
  <footer className="relative mt-12 overflow-hidden bg-[#07172E] text-slate-300">

    {/* Decorative Background */}
    <div className="pointer-events-none absolute -top-32 -right-32 h-72 w-72 rounded-full bg-blue-500/10 blur-[100px]" />
    <div className="pointer-events-none absolute -bottom-32 -left-32 h-72 w-72 rounded-full bg-amber-400/10 blur-[100px]" />

    <div className="relative mx-auto grid max-w-7xl grid-cols-1 gap-12 px-5 py-14 sm:grid-cols-2 sm:px-8 lg:grid-cols-4 lg:gap-10 lg:px-12">

      {/* Academy Information */}
      <div className="space-y-5 sm:col-span-2 lg:col-span-1">

        <button
          onClick={() => navigateTo('home')}
          className="group flex items-center gap-3 text-left"
        >
          <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-white p-1 shadow-lg transition duration-300 group-hover:scale-105">
            <img
              src={logo2}
              alt="MELCA Academy Logo"
              className="h-full w-full object-contain"
            />
          </div>

          <div>
            <h3 className="text-2xl font-black tracking-wide text-white">
              MELCA
            </h3>
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-amber-400">
              Academy
            </p>
          </div>
        </button>

        <p className="max-w-sm text-sm leading-7 text-slate-400">
          Muslim English Language & Computer Academy provides quality English language and computer education to empower students and build a brighter future.
        </p>

        <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/5 px-4 py-2">
          <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
          <span className="text-xs font-semibold text-amber-300">
            Empowering Education Since 2020
          </span>
        </div>
      </div>

      {/* Programs */}
      <div>
        <h4 className="mb-6 text-sm font-extrabold uppercase tracking-[0.18em] text-white">
          Our Programs
        </h4>

        <ul className="space-y-4 text-sm text-slate-400">
          {[
            'Beginner to Advanced English',
            'Academic IELTS & PTE Preparation',
            'CIT & DIT Diplomas',
            'Full-Stack Web Development',
            'Programming & Computer Skills',
          ].map((program) => (
            <li
              key={program}
              className="flex items-start gap-3 transition-colors hover:text-amber-300"
            >
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
              {program}
            </li>
          ))}
        </ul>
      </div>

      {/* Quick Links */}
      <div>
        <h4 className="mb-6 text-sm font-extrabold uppercase tracking-[0.18em] text-white">
          Quick Links
        </h4>

        <ul className="space-y-4 text-sm">
          {[
            { label: 'Home', id: 'home' },
            { label: 'Explore Courses', id: 'courses' },
            { label: 'Student Portal', id: 'studentPortal' },
            { label: 'Contact & Admissions', id: 'contact' },
            { label: 'Account Login', id: 'login' },
          ].map((link) => (
            <li key={link.id}>
              <button
                onClick={() => navigateTo(link.id)}
                className="group flex items-center gap-2 text-slate-400 transition-all duration-300 hover:translate-x-1 hover:text-amber-300"
              >
                <span className="text-amber-400 opacity-0 transition-opacity group-hover:opacity-100">
                  →
                </span>
                {link.label}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Contact */}
      <div>
        <h4 className="mb-6 text-sm font-extrabold uppercase tracking-[0.18em] text-white">
          Get In Touch
        </h4>

        <p className="mb-5 text-sm leading-7 text-slate-400">
          Have questions about admissions or courses? Our team is ready to help.
        </p>

        <button
          onClick={() => navigateTo('contact')}
          className="group inline-flex items-center gap-3 rounded-xl border border-amber-400/40 bg-amber-400/10 px-5 py-3 text-sm font-bold text-amber-300 transition-all duration-300 hover:-translate-y-1 hover:bg-amber-400 hover:text-[#07172E] hover:shadow-lg hover:shadow-amber-400/10"
        >
          Contact Academy
          <span className="transition-transform group-hover:translate-x-1">
            →
          </span>
        </button>
      </div>

    </div>

    {/* Bottom Footer */}
    <div className="relative border-t border-white/10">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 py-6 text-center sm:flex-row sm:px-8 sm:text-left lg:px-12">

        <p className="text-xs leading-6 text-slate-500">
          © {new Date().getFullYear()} Muslim English Language & Computer Academy.
          <span className="block sm:inline"> All rights reserved.</span>
        </p>

        <button
          onClick={() => navigateTo('home')}
          className="text-xs font-semibold text-slate-400 transition-colors hover:text-amber-300"
        >
          Designed for a Better Future
        </button>

      </div>
    </div>

  </footer>
)}
    </div>
  );
}
