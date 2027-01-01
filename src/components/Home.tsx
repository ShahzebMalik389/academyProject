
import { useState } from 'react';
import type { MouseEvent } from 'react';

import logo1 from '../assests/logo.png';
import aghaImage from '../Agha-re2.png';
import heroImage from '../Hero-img1.jpg';

import {
  BookOpen,
  Award,
  ShieldCheck,
  Users,
  Code,
  Globe,
  PenTool,
  Sparkles,
  ArrowRight,
  GraduationCap,
  CheckCircle2,
  Star,
  MousePointer2,
} from 'lucide-react';

interface HomeProps {
  onNavigate: (tab: string) => void;
}

export default function Home({ onNavigate }: HomeProps) {
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [isHovering, setIsHovering] = useState(false);

  const handleMouseMove = (event: MouseEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();

    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;

    setPointer({
      x: (x - 0.5) * 2,
      y: (y - 0.5) * 2,
    });
  };

  const handleMouseLeave = () => {
    setPointer({ x: 0, y: 0 });
    setIsHovering(false);
  };

  return (
    <div className="space-y-16 py-4">

      <style>{`
        @keyframes heroFadeUp {
          from { opacity: 0; transform: translateY(35px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes heroFadeRight {
          from { opacity: 0; transform: translateX(45px); }
          to { opacity: 1; transform: translateX(0); }
        }

        @keyframes floatOrb {
          0%, 100% { transform: translate3d(0, 0, 0); }
          50% { transform: translate3d(0, -25px, 0); }
        }

        @keyframes floatParticle {
          0%, 100% { transform: translateY(0) scale(1); opacity: .3; }
          50% { transform: translateY(-25px) scale(1.5); opacity: .9; }
        }

        @keyframes rotateRing {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes shine {
          0% { background-position: -200% center; }
          100% { background-position: 200% center; }
        }

        @keyframes pulseGlow {
          0%, 100% { box-shadow: 0 0 20px rgba(213,183,122,.08); }
          50% { box-shadow: 0 0 45px rgba(213,183,122,.24); }
        }

        .hero-enter {
          animation: heroFadeUp .9s cubic-bezier(.2,.8,.2,1) both;
        }

        .hero-enter-delay-1 { animation-delay: .15s; }
        .hero-enter-delay-2 { animation-delay: .3s; }
        .hero-enter-delay-3 { animation-delay: .45s; }

        .hero-ceo-enter {
          animation: heroFadeRight 1.1s cubic-bezier(.2,.8,.2,1) .2s both;
        }

        .hero-orb {
          animation: floatOrb 7s ease-in-out infinite;
        }

        .hero-ring {
          animation: rotateRing 35s linear infinite;
        }

        .hero-particle {
          animation: floatParticle 4s ease-in-out infinite;
        }

        .hero-shine {
          background-size: 200% auto;
          animation: shine 5s linear infinite;
        }

        .hero-ceo-glow {
          animation: pulseGlow 4s ease-in-out infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .hero-enter, .hero-ceo-enter, .hero-orb,
          .hero-ring, .hero-particle, .hero-shine,
          .hero-ceo-glow {
            animation: none !important;
          }
        }
      `}</style>

      {/* =========================================
          3D ANIMATED HERO SECTION
      ========================================= */}

      <section
        onMouseMove={handleMouseMove}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={handleMouseLeave}
        className="group/hero relative isolate min-h-[690px] overflow-hidden rounded-[28px] bg-[#050F20] text-white shadow-2xl"
        style={{ perspective: '1200px' }}
      >

        {/* Background Image */}
        <div
          className="absolute inset-0 -z-30 scale-110 bg-cover bg-center transition-transform duration-200 ease-out"
          style={{
            backgroundImage: `url(${heroImage})`,
            transform: `scale(1.12) translate3d(${pointer.x * -10}px, ${pointer.y * -10}px, 0)`,
          }}
        />

        {/* Dark Cinematic Overlay */}
        <div className="absolute inset-0 -z-20 bg-gradient-to-r from-[#030B19]/95 via-[#071A35]/85 to-[#071A35]/55" />
        <div className="absolute inset-0 -z-20 bg-gradient-to-t from-[#030B19]/80 via-transparent to-[#06152A]/30" />

        {/* Cursor Following Spotlight */}
        <div
          className="pointer-events-none absolute inset-0 -z-10 transition-opacity duration-300"
          style={{
            opacity: isHovering ? 1 : 0,
            background: `radial-gradient(550px circle at ${50 + pointer.x * 50}% ${50 + pointer.y * 50}%, rgba(213,183,122,.15), transparent 65%)`,
          }}
        />

        {/* 3D Background Orbs */}
        <div
          className="hero-orb pointer-events-none absolute -right-20 top-10 -z-10 h-80 w-80 rounded-full bg-blue-500/20 blur-[90px]"
          style={{
            transform: `translate3d(${pointer.x * -25}px, ${pointer.y * -25}px, 0)`,
          }}
        />

        <div
          className="hero-orb pointer-events-none absolute -bottom-28 left-1/4 -z-10 h-96 w-96 rounded-full bg-cyan-500/10 blur-[100px]"
          style={{
            animationDelay: '-3s',
            transform: `translate3d(${pointer.x * 20}px, ${pointer.y * 15}px, 0)`,
          }}
        />

        <div
          className="pointer-events-none absolute right-[12%] top-[12%] -z-10 h-64 w-64 rounded-full border border-[#D5B77A]/15"
          style={{
            transform: `rotateX(${pointer.y * 8}deg) rotateY(${pointer.x * 8}deg)`,
          }}
        >
          <div className="hero-ring absolute inset-5 rounded-full border border-dashed border-white/10" />
        </div>

        {/* Floating Particles */}
        {[
          ['12%', '20%', '3s'],
          ['32%', '75%', '4s'],
          ['58%', '15%', '5s'],
          ['78%', '65%', '3.5s'],
          ['90%', '28%', '4.5s'],
          ['48%', '88%', '5.5s'],
          ['68%', '40%', '3.8s'],
          ['20%', '55%', '4.8s'],
        ].map(([left, top, duration], index) => (
          <div
            key={index}
            className="hero-particle pointer-events-none absolute -z-10 h-1.5 w-1.5 rounded-full bg-[#E8C77F] shadow-[0_0_15px_#D5B77A]"
            style={{
              left,
              top,
              animationDuration: duration,
              animationDelay: `${index * -0.5}s`,
            }}
          />
        ))}

        {/* Main Content */}
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-6 py-16 sm:px-10 lg:min-h-[690px] lg:grid-cols-[1.08fr_.92fr] lg:px-14 lg:py-16">

          {/* LEFT CONTENT */}
          <div className="relative z-10 space-y-7">

            {/* Logo */}
            <div className="hero-enter flex items-center gap-4">
              <div className="relative h-20 w-20 shrink-0 rounded-2xl bg-white p-2 shadow-[0_15px_50px_rgba(0,0,0,.3)]">
                <img
                  src={logo1}
                  alt="MELCA Academy Logo"
                  className="h-full w-full object-contain"
                />
              </div>

              <div>
                <p className="text-3xl font-black tracking-[3px] text-white">
                  MELCA
                </p>
                <p className="mt-1 max-w-xs text-[10px] font-bold uppercase leading-5 tracking-[1.5px] text-[#E8C77F]">
                  Muslim English Language & Computer Academy
                </p>
              </div>
            </div>

            {/* Badge */}
            <div className="hero-enter hero-enter-delay-1 inline-flex items-center gap-2 rounded-full border border-[#D5B77A]/40 bg-white/[0.08] px-4 py-2.5 shadow-lg backdrop-blur-xl">
              <Sparkles size={15} className="text-[#E8C77F]" />
              <span className="text-xs font-semibold tracking-wide text-[#F5E4BD]">
                Official Academy Portal
              </span>
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            </div>

            {/* Heading */}
            <div className="hero-enter hero-enter-delay-2">
              <h1 className="max-w-2xl text-4xl font-black leading-[1.15] tracking-tight sm:text-5xl lg:text-[62px]">
                Learners Today,
                <span className="hero-shine mt-2 block bg-gradient-to-r from-[#D5B77A] via-white to-[#D5B77A] bg-clip-text text-transparent">
                  Leaders Tomorrow.
                </span>
              </h1>

              <div className="mt-7 flex items-center gap-3">
                <div className="h-[3px] w-16 rounded-full bg-[#D5B77A]" />
                <div className="h-[3px] w-5 rounded-full bg-white/40" />
                <div className="h-[3px] w-2 rounded-full bg-white/20" />
              </div>

              <p className="mt-7 max-w-xl text-sm leading-8 text-slate-200 sm:text-base">
                Since 2020, MELCA Academy has been committed to providing
                quality English language and computer education. Our mission
                is to empower students, especially from underserved
                communities, with practical skills and opportunities for
                a brighter future.
              </p>
            </div>

            {/* Buttons */}
            <div className="hero-enter hero-enter-delay-3 flex flex-col gap-4 pt-2 sm:flex-row">

              <button
                onClick={() => onNavigate('courses')}
                className="group/btn relative inline-flex min-h-[56px] items-center justify-center gap-3 overflow-hidden rounded-xl bg-gradient-to-r from-[#D5B77A] to-[#F0D99E] px-7 py-4 text-sm font-extrabold text-[#10233F] shadow-[0_10px_35px_rgba(213,183,122,.2)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_15px_45px_rgba(213,183,122,.35)] active:scale-95"
              >
                <span className="absolute inset-0 -translate-x-full bg-white/30 transition-transform duration-700 group-hover/btn:translate-x-full" />
                <GraduationCap size={21} />
                Explore Courses
                <ArrowRight
                  size={17}
                  className="transition-transform duration-300 group-hover/btn:translate-x-1"
                />
              </button>

              <button
                onClick={() => onNavigate('studentPortal')}
                className="group/btn inline-flex min-h-[56px] items-center justify-center gap-3 rounded-xl border border-white/30 bg-white/[0.08] px-7 py-4 text-sm font-bold text-white shadow-lg backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-[#D5B77A] hover:bg-white/[0.16] active:scale-95"
              >
                <Users size={20} />
                Student Portal
                <ArrowRight
                  size={17}
                  className="transition-transform duration-300 group-hover/btn:translate-x-1"
                />
              </button>

            </div>

            {/* Trust Points */}
            <div className="hero-enter hero-enter-delay-3 flex flex-wrap items-center gap-x-6 gap-y-3 pt-3 text-xs font-medium text-slate-300">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-[#D5B77A]" />
                Quality Education
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-[#D5B77A]" />
                Professional Training
              </span>
            </div>

          </div>

          {/* RIGHT CEO 3D CARD */}
          <div
            className="hero-ceo-enter relative mx-auto w-full max-w-[420px]"
            style={{ perspective: '1000px' }}
          >

            {/* Outer 3D Glow */}
            <div
              className="absolute -inset-5 rounded-[35px] bg-gradient-to-br from-blue-400/20 via-transparent to-[#D5B77A]/20 blur-2xl"
              style={{
                transform: `translate3d(${pointer.x * -12}px, ${pointer.y * -12}px, 0)`,
              }}
            />

            {/* Card */}
            <div
              className="hero-ceo-glow relative overflow-hidden rounded-[28px] border border-white/20 bg-white/[0.08] p-3 shadow-[0_30px_100px_rgba(0,0,0,.5)] backdrop-blur-xl transition-transform duration-200 ease-out"
              style={{
                transform: `rotateY(${pointer.x * 5}deg) rotateX(${pointer.y * -5}deg)`,
                transformStyle: 'preserve-3d',
              }}
            >

              {/* CEO Image */}
              <div className="relative h-[390px] overflow-hidden rounded-[20px] bg-[#10233F] sm:h-[450px]">

                <img
                  src={aghaImage}
                  alt="Mr Agha Jan Hamraz"
                  className="h-full w-full object-cover object-center transition-transform duration-700 hover:scale-105"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-[#030B19] via-[#030B19]/10 to-[#030B19]/20" />

                {/* Image Top Badge */}
                <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full border border-white/20 bg-[#071A35]/75 px-4 py-2.5 shadow-xl backdrop-blur-xl">
                  <Award size={17} className="text-[#E8C77F]" />
                  <span className="text-xs font-semibold text-white">
                    Academy Leadership
                  </span>
                </div>

                {/* CEO Name */}
                <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-7">
                  <div className="mb-4 h-1 w-14 rounded-full bg-[#D5B77A]" />

                  <p className="text-xs font-bold uppercase tracking-[3px] text-[#E8C77F]">
                    CEO & Founder
                  </p>

                  <h2 className="mt-2 text-2xl font-black text-white sm:text-3xl">
                    Mr Agha Jan Hamraz
                  </h2>

                  <p className="mt-3 max-w-sm text-xs leading-6 text-slate-300">
                    Leading MELCA Academy towards quality education
                    and professional excellence.
                  </p>
                </div>
              </div>

              {/* Card Footer */}
              <div className="flex items-center justify-between gap-3 px-3 py-4">
                <div>
                  <p className="text-sm font-bold tracking-wide text-white">
                    MELCA Academy
                  </p>
                  <p className="mt-1 text-[10px] text-slate-300">
                    Leadership & Vision
                  </p>
                </div>

                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D5B77A]/30 bg-[#D5B77A]/10 text-[#E8C77F]">
                  <Star size={20} />
                </div>
              </div>

            </div>

            {/* Floating Quality Badge */}
            <div
              className="hero-orb absolute -right-3 top-12 flex items-center gap-3 rounded-2xl border border-[#D5B77A]/30 bg-[#10233F]/95 px-4 py-3 shadow-2xl backdrop-blur-xl sm:-right-8"
              style={{
                transform: `translate3d(${pointer.x * 12}px, ${pointer.y * 12}px, 0)`,
              }}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D5B77A]/15">
                <ShieldCheck size={22} className="text-[#E8C77F]" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">
                  Quality Education
                </p>
                <p className="mt-1 text-[10px] text-slate-300">
                  Excellence & Trust
                </p>
              </div>
            </div>

            {/* Floating Award */}
            <div
              className="hero-orb absolute -bottom-5 -left-3 flex items-center gap-3 rounded-2xl border border-white/15 bg-[#10233F]/95 px-4 py-3 shadow-2xl backdrop-blur-xl sm:-left-8"
              style={{
                animationDelay: '-3s',
                transform: `translate3d(${pointer.x * -10}px, ${pointer.y * -10}px, 0)`,
              }}
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/20">
                <GraduationCap size={22} className="text-blue-300" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">
                  Since 2020
                </p>
                <p className="mt-1 text-[10px] text-slate-300">
                  Learning & Growth
                </p>
              </div>
            </div>

          </div>
        </div>

        {/* Mouse Indicator */}
        <div className="pointer-events-none absolute bottom-5 right-7 hidden items-center gap-2 text-[10px] font-semibold uppercase tracking-[2px] text-white/50 lg:flex">
          <MousePointer2 size={14} />
          Move your cursor
        </div>

      </section>

      {/* =========================================
          CAREER TRACKS
      ========================================= */}

      <section className="space-y-8">

        <div className="space-y-3 text-center">
          <p className="text-xs font-bold uppercase tracking-[3px] text-blue-600">
            Explore Our Programs
          </p>

          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            MELCA Career Tracks
          </h2>

          <p className="mx-auto max-w-2xl text-sm leading-7 text-slate-500">
            Choose from comprehensive training programs designed to
            develop your knowledge, confidence, and professional skills.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2">

          {/* ENGLISH */}
          <div className="group flex flex-col justify-between rounded-3xl border border-slate-100 bg-white p-8 transition-all duration-300 hover:-translate-y-2 hover:border-blue-200 hover:shadow-2xl">
            <div className="space-y-5">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110">
                <Globe size={28} />
              </div>

              <div>
                <h3 className="text-2xl font-bold text-slate-800">
                  English Language Programs
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  From absolute basics to IELTS and professional test preparation.
                </p>
              </div>

              <ul className="space-y-3">
                {[
                  'Foundation & Graded Levels (Beg to Level 4)',
                  'Prospective English & Grammar Specialization',
                  'PTE & IELTS Comprehensive Test Prep',
                  'Fluency, Accent, and Special Conversation',
                ].map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm text-slate-600">
                    <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-blue-600" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <button
              onClick={() => onNavigate('courses')}
              className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-50 px-5 py-3.5 text-sm font-bold text-blue-700 transition-all hover:bg-blue-600 hover:text-white"
            >
              View English Courses <ArrowRight size={17} />
            </button>
          </div>

          {/* IT */}
          <div className="group flex flex-col justify-between rounded-3xl border border-slate-100 bg-white p-8 transition-all duration-300 hover:-translate-y-2 hover:border-cyan-200 hover:shadow-2xl">
            <div className="space-y-5">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-600 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
                <Code size={28} />
              </div>

              <div>
                <h3 className="text-2xl font-bold text-slate-800">
                  Information Technology
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Develop practical digital skills for modern technology careers.
                </p>
              </div>

              <ul className="space-y-3">
                {[
                  'CIT & DIT Diploma Programs',
                  'Web Design & Web Development (Full-Stack)',
                  'WordPress Development & CMS e-Commerce',
                  'C++, Java, Python Programming & Graphic Design',
                ].map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm text-slate-600">
                    <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-cyan-600" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <button
              onClick={() => onNavigate('courses')}
              className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-50 px-5 py-3.5 text-sm font-bold text-cyan-700 transition-all hover:bg-cyan-600 hover:text-white"
            >
              View IT Courses <ArrowRight size={17} />
            </button>
          </div>

        </div>
      </section>

      {/* =========================================
          WHY MELCA
      ========================================= */}

      <section className="rounded-3xl border border-slate-100 bg-slate-50/70 px-6 py-14 sm:px-8">

        <div className="mx-auto mb-12 max-w-2xl space-y-3 text-center">
          <p className="text-xs font-bold uppercase tracking-[3px] text-blue-600">
            Our Strengths
          </p>

          <h2 className="text-3xl font-extrabold text-slate-900">
            Why Learn with MELCA?
          </h2>

          <p className="text-sm leading-7 text-slate-500">
            We prioritize modern learning environments, flexible timings,
            and individual student growth.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-4">
          {[
            {
              icon: BookOpen,
              color: 'text-emerald-600 bg-emerald-50',
              title: 'Practical Syllabus',
              desc: 'Step-by-step guidance, real-world case studies, and immersive labs.',
            },
            {
              icon: Users,
              color: 'text-violet-600 bg-violet-50',
              title: 'Certified Faculty',
              desc: 'Expert mentors with dedicated professional training experience.',
            },
            {
              icon: ShieldCheck,
              color: 'text-indigo-600 bg-indigo-50',
              title: 'Skill Validation',
              desc: 'Receive certificates to support your educational and career journey.',
            },
            {
              icon: PenTool,
              color: 'text-rose-600 bg-rose-50',
              title: 'Flexible Timing',
              desc: 'Morning, afternoon, and evening slots to fit your routine.',
            },
          ].map((item, idx) => (
            <div
              key={idx}
              className="group flex h-full flex-col rounded-2xl border border-slate-100 bg-white p-6 transition-all duration-300 hover:-translate-y-2 hover:shadow-xl"
            >
              <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 ${item.color}`}>
                <item.icon size={24} />
              </div>

              <h4 className="text-lg font-bold text-slate-800">
                {item.title}
              </h4>

              <p className="mt-2 flex-grow text-sm leading-7 text-slate-500">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* =========================================
          FINAL CTA
      ========================================= */}

      <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-r from-[#0B1930] via-[#142F52] to-[#0B1930] px-7 py-14 text-center shadow-xl sm:px-12">

        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full border border-white/10" />
        <div className="absolute -bottom-32 -left-20 h-72 w-72 rounded-full border border-white/10" />

        <div className="relative z-10 mx-auto max-w-2xl space-y-6">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D5B77A]/20 text-[#E8C77F]">
            <GraduationCap size={30} />
          </div>

          <h3 className="text-2xl font-extrabold text-white sm:text-3xl">
            Ready to Transform Your Future?
          </h3>

          <p className="text-sm leading-7 text-slate-300">
            Join MELCA Academy and take the next step towards your goals
            with quality education and practical learning.
          </p>

          <div className="flex flex-col justify-center gap-4 pt-2 sm:flex-row">
            <button
              onClick={() => onNavigate('courses')}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#D5B77A] px-8 py-3.5 text-sm font-bold text-[#10233F] shadow-lg transition-all hover:-translate-y-1 hover:bg-[#F0D99E]"
            >
              Explore Courses <ArrowRight size={17} />
            </button>

            <button
              onClick={() => onNavigate('contact')}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-8 py-3.5 text-sm font-bold text-white transition-all hover:-translate-y-1 hover:bg-white/20"
            >
              Contact Admissions
            </button>
          </div>

          <p className="pt-3 text-xs font-semibold uppercase tracking-[3px] text-[#D5B77A]">
            Learn • Grow • Succeed
          </p>
        </div>
      </section>

    </div>
  );
}
