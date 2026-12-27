import { useEffect, useState } from 'react';
import Home from './components/Home';
import Courses from './components/Courses';
import Dashboard from './components/Dashboard';
import StudentPortal from './components/StudentPortal';
import TeacherDashboard from './components/TeacherDashboard';
import Contact from './components/Contact';
import Login from './components/Login';
import ChangeStudentPassword from './components/ChangeStudentPassword';
import StaffMember from './components/StaffMember';
import AcademyLogo from './components/AcademyLogo';
import logo2 from './assests/logo.png'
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
} from 'lucide-react';
import type { AuthUser } from './types';
import {
  AUTH_EXPIRED_EVENT,
  authFetch,
  clearAuthSession,
  readAuthSession,
  saveAuthSession,
} from './utils/auth';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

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
        setAuthNotice(error instanceof Error ? error.message : 'Session expired. Please sign in again.');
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
    { id: 'courses', name: 'Explore Courses', icon: GraduationCap },
    { id: 'studentPortal', name: 'Student Portal', icon: Users },
    {
      id: 'dashboard',
      name: authUser?.role === 'teacher' ? 'Teacher Dashboard' : 'Management DB',
      icon: LayoutDashboard,
    },
    { id: 'contact', name: 'Admissions Desk', icon: Send },
    { id: 'staffMember', name: 'Staff Member', icon: UserCog },
  ];

  const visibleNavItems = navItems.filter((item) => {
    if (authUser?.mustChangePassword) return false;
    if (!authUser) return true;
    if (item.id === 'dashboard') {
      return authUser.role === 'admin' || authUser.role === 'teacher';
    }
    if (item.id === 'studentPortal') return authUser.role === 'student';
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col justify-between text-slate-800">
      {/* Top Professional Header Bar */}
      <header className="sticky top-0 bg-white/80 backdrop-blur-md border-b border-slate-200/60 z-40">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          <div
            onClick={() => navigateTo('home')}
            className="flex items-center gap-3 cursor-pointer select-none group"
          >
          <img src={logo2} alt=""  className="h-16 w-16 shrink-0 drop-shadow-md group-hover:scale-105 transition-transform duration-100"/>
            {/* <AcademyLogo className="h-12 w-12 shrink-0 drop-shadow-md group-hover:scale-105 transition-transform duration-200" /> */}
            <div>
              <h1 className="text-lg md:text-xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-700 to-indigo-800 leading-tight">
                MELCA
              </h1>
              <p className="text-[10px] font-bold tracking-widest text-slate-400 uppercase leading-none mt-0.5">
                Muslim English Language & Computer Academy
              </p>
            </div>
          </div>

          {/* Desktop Links */}
          <nav className="hidden md:flex items-center ">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => navigateTo(item.id)}
                  className={`flex items-center gap-1 px-4 py-2.5 rounded-xl text-sm font-bold transition-all duration-200 ${
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'hover:bg-slate-50 hover:text-slate-900 text-slate-500'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.name}
                </button>
              );
            })}
            {authUser ? (
              <button
                onClick={handleLogout}
                className="flex items-center gap-1 px-4 py-2.5 rounded-xl text-sm font-bold text-slate-500 hover:bg-slate-50 hover:text-slate-900"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            ) : (
              <button
                onClick={() => navigateTo('login')}
                className="flex items-center gap-1 px-4 py-2.5 rounded-xl text-sm font-bold text-slate-500 hover:bg-slate-50 hover:text-slate-900"
              >
                <LogIn className="h-4 w-4" />
                Login
              </button>
            )}
          </nav>

          {/* Mobile Navigation Burger/X */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden h-10 w-10 border border-slate-200 rounded-xl text-slate-500 hover:bg-slate-50 transition-all flex items-center justify-center"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Navigation Options Menu */}
        {mobileOpen && (
          <div className="md:hidden bg-white border-b border-slate-200 p-4 space-y-1.5 shadow-xl animate-fadeIn">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => navigateTo(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'hover:bg-slate-50 text-slate-500'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  {item.name}
                </button>
              );
            })}
            {authUser ? (
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-slate-500 hover:bg-slate-50"
              >
                <LogOut className="h-5 w-5" />
                Logout
              </button>
            ) : (
              <button
                onClick={() => navigateTo('login')}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-slate-500 hover:bg-slate-50"
              >
                <LogIn className="h-5 w-5" />
                Login
              </button>
            )}
          </div>
        )}
      </header>

      {/* Main Container Contents */}
      <main className="flex-grow mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 w-full">
        {authLoading ? (
          <div className="py-16 text-center text-slate-500">Checking secure session...</div>
        ) : (
          authUser?.role === 'student' && authUser.mustChangePassword ? (
            <ChangeStudentPassword
              onComplete={handleStudentPasswordChanged}
              onLogout={handleLogout}
            />
          ) : <>
            {activeTab === 'home' && <Home onNavigate={navigateTo} />}
            {activeTab === 'courses' && <Courses onNavigate={navigateTo} />}
            {activeTab === 'studentPortal' && authUser?.role === 'student' && (
              <StudentPortal onLogout={handleLogout} />
            )}
            {activeTab === 'dashboard' &&
              authUser?.role === 'admin' && (
                <Dashboard role="admin" />
              )}
            {activeTab === 'dashboard' && authUser?.role === 'teacher' && (
                <TeacherDashboard />
              )}
            {activeTab === 'contact' && <Contact />}
            {activeTab === 'staffMember' && <StaffMember />}
            {activeTab === 'login' && (
              <Login onLogin={handleLogin} notice={authNotice} />
            )}
          </>
        )}
      </main>

      {/* Beautiful Branded Footer */}
      <footer className="bg-slate-900 border-t border-slate-800 text-slate-400 py-10 mt-12 text-sm leading-relaxed">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid md:grid-cols-3 gap-8 md:gap-12">
          <div className="space-y-3">
            <div className="flex items-center gap-2 cursor-pointer select-none">
              <AcademyLogo className="h-10 w-10 shrink-0" />
              <div>
                <h3 className="text-base font-bold text-white tracking-tight leading-none">MELCA</h3>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mt-1">Muslim English Language & Computer Academy</p>
              </div>
            </div>
            <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
              Muslim English Language & Computer Academy provides comprehensive English Language and Computer education tracks.
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-widest">Our Programs</h4>
            <ul className="space-y-1.5 text-xs">
              <li>• Beginner, Intermediate, & Advanced English</li>
              <li>• Academic IELTS & PTE Test Preparation</li>
              <li>• CIT & DIT Certified Diplomas</li>
              <li>• Advanced Full-Stack Web Development</li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-widest">Quick Portals</h4>
            <ul className="space-y-1.5 text-xs">
              <li>
                <button onClick={() => navigateTo('courses')} className="hover:text-blue-400 transition-colors">
                  Explore Courses & Fees
                </button>
              </li>

              <li>
                <button onClick={() => navigateTo('studentPortal')} className="hover:text-blue-400 transition-colors">
                  Student Learning Materials
                </button>
              </li>
              <li>
                <button onClick={() => navigateTo('dashboard')} className="hover:text-blue-400 transition-colors">
                  Admissions Database
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 border-t border-slate-800/80 mt-8 pt-6 flex flex-col md:flex-row justify-between items-center text-xs gap-4">
          <p>© {new Date().getFullYear()} Muslim English Language & Computer Academy. All rights reserved.</p>
          <div className="flex gap-4">
            <button onClick={() => navigateTo('contact')} className="hover:text-white transition-colors">Contact Center</button>
            <button onClick={() => navigateTo('home')} className="hover:text-white transition-colors">Support & Privacy</button>
          </div>
        </div>
      </footer>
    </div>
  );
}
