import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowRight,
  AtSign,
  Building2,
  CalendarDays,
  CheckCircle,
  ChevronDown,
  Clock3,
  GraduationCap,
  LoaderCircle,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '');

const courses: Record<string, string[]> = {
  IT: ['CIT', 'DIT', 'Web Design'],
  English: [
    'Begginers',
    'Level 1',
    'level 2',
    'Level 3',
    'Level 4',
    'Special Grammer',
    'PT',
    'Special Conversition Class',
  ],
};

export default function Contact() {
  const sectionRef = useRef<HTMLElement>(null);
  const [name, setName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [number, setNumber] = useState('');
  const [gender, setGender] = useState('');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState('');
  const [course, setCourse] = useState('');
  const [isSent, setIsSent] = useState(false);
  const [result, setResult] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const elements = section.querySelectorAll<HTMLElement>('.admission-reveal');
    if (!('IntersectionObserver' in window)) {
      elements.forEach((element) => element.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  const resetForm = () => {
    setName('');
    setLastName('');
    setEmail('');
    setNumber('');
    setGender('');
    setCity('');
    setCategory('');
    setCourse('');
    setResult('');
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setIsSubmitting(true);
    setResult('Submitting admission application...');

    const admissionData = {
      firstName: name.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      phone: number.trim(),
      courseType: category,
      course,
      city: city.trim(),
      gender,
    };

    try {
      const response = await fetch(`${API_BASE_URL}/api/admissions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(admissionData),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Admission submission failed.');
      }

      setResult('');
      setIsSent(true);
      resetForm();
    } catch (error) {
      console.error('Admission submission error:', error);

      setResult(
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      ref={sectionRef}
      className="melca-admission-gradient relative isolate mx-auto my-5 w-full max-w-[1480px] overflow-hidden rounded-[2rem] bg-[linear-gradient(125deg,#07152d_0%,#102544_38%,#142b4b_68%,#09172e_100%)] px-4 py-8 shadow-[0_35px_110px_-45px_rgba(4,14,32,0.75)] sm:my-8 sm:px-6 sm:py-12 lg:px-10 lg:py-16"
    >
      <style>{`
        @keyframes melca-gradient-drift {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        @keyframes melca-orbit {
          from { transform: rotate(0deg) translateX(10px) rotate(0deg); }
          to { transform: rotate(360deg) translateX(10px) rotate(-360deg); }
        }
        @keyframes melca-float {
          0%, 100% { translate: 0 0; }
          50% { translate: 0 -12px; }
        }
        @keyframes melca-orb-drift {
          0%, 100% { transform: translate3d(0, 0, 0) rotateX(0deg) rotateY(0deg) rotateZ(0deg); }
          35% { transform: translate3d(34px, -24px, 42px) rotateX(18deg) rotateY(-16deg) rotateZ(8deg); }
          70% { transform: translate3d(-18px, 28px, -18px) rotateX(-12deg) rotateY(20deg) rotateZ(-6deg); }
        }
        @keyframes melca-rise {
          from { opacity: 0; translate: 0 18px; }
          to { opacity: 1; translate: 0 0; }
        }
        .melca-admission-gradient {
          background-size: 180% 180%;
          animation: melca-gradient-drift 13s ease-in-out infinite;
        }
        .melca-admission-orbit { animation: melca-orbit 22s linear infinite; }
        .melca-admission-float { animation: melca-float 7s ease-in-out infinite; }
        .melca-orb-drift { transform-style: preserve-3d; animation: melca-orb-drift 18s ease-in-out infinite; }
        .melca-orb-drift-reverse { transform-style: preserve-3d; animation: melca-orb-drift 23s ease-in-out -8s infinite reverse; }
        .admission-reveal {
          opacity: 0;
          translate: 0 18px;
          transition: opacity 650ms ease, translate 650ms cubic-bezier(.2,.7,.2,1);
        }
        .admission-reveal.is-visible { opacity: 1; translate: 0 0; }
        @media (prefers-reduced-motion: reduce) {
          .melca-admission-gradient,
          .melca-admission-orbit,
          .melca-admission-float,
          .melca-orb-drift,
          .melca-orb-drift-reverse { animation: none !important; }
          .admission-reveal,
          .admission-reveal.is-visible {
            opacity: 1;
            translate: none;
            transition: none;
          }
        }
      `}</style>

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_18%_18%,rgba(55,111,170,0.3),transparent_38%),radial-gradient(ellipse_at_86%_64%,rgba(193,156,91,0.18),transparent_34%),radial-gradient(ellipse_at_50%_100%,rgba(38,77,124,0.25),transparent_42%)]" />
        <div
          className="absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(226,200,136,0.25) 1px, transparent 1px), linear-gradient(90deg, rgba(226,200,136,0.25) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
            maskImage: 'linear-gradient(to bottom, black, transparent 90%)',
          }}
        />
        <div className="melca-orb-drift absolute -left-24 top-52 h-64 w-64 rounded-full border border-blue-200/20 bg-[radial-gradient(circle_at_35%_30%,rgba(104,160,217,0.2),rgba(22,51,88,0.03)_68%)] shadow-[inset_-18px_-18px_55px_rgba(5,16,36,0.4),0_0_70px_rgba(52,113,177,0.12)] [perspective:900px] sm:-left-28 sm:top-44 sm:h-80 sm:w-80" />
        <div className="melca-orb-drift-reverse absolute -right-20 top-[38rem] h-60 w-60 rounded-full border border-[#e2c888]/25 bg-[radial-gradient(circle_at_40%_35%,rgba(226,200,136,0.16),rgba(193,156,91,0.015)_70%)] shadow-[inset_15px_12px_55px_rgba(226,200,136,0.08),0_0_80px_rgba(193,156,91,0.1)] sm:right-[8%] sm:top-[32rem] sm:h-72 sm:w-72" />
        <div className="melca-admission-orbit absolute right-[17%] top-24 h-3 w-3 rounded-full bg-[#f2d896] shadow-[0_0_28px_8px_rgba(226,200,136,0.3)]" />
        <div className="melca-admission-float absolute bottom-24 left-[38%] h-7 w-7 rotate-45 border border-blue-100/25" />
      </div>

      <header className="admission-reveal relative z-10 mx-auto mb-10 max-w-4xl text-center sm:mb-14">
        <div className="melca-admission-orbit pointer-events-none absolute -left-5 top-6 hidden h-3 w-3 rounded-full bg-[#d7b979] shadow-[0_0_24px_rgba(215,185,121,0.8)] sm:block" />
        <div className="melca-admission-float pointer-events-none absolute -right-2 top-0 hidden h-5 w-5 rotate-45 border border-[#d7b979]/60 sm:block" />

        <span className="inline-flex items-center gap-2 rounded-full border border-[#d7b979]/35 bg-white/80 px-4 py-2 text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#92713a] shadow-sm backdrop-blur">
          <Sparkles size={14} className="text-[#b89350]" />
          Admissions Open
        </span>
        <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.3em] text-blue-100/65">
          MELCA Academy · Learn · Grow · Succeed
        </p>
        <h1 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-5xl lg:text-[3.5rem]">
          Start Your Learning
          <span className="mt-1 block bg-gradient-to-r from-[#d6b66f] via-[#fff0c1] to-[#c79b50] bg-clip-text text-transparent">
            Journey
          </span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-blue-50/75 sm:text-base">
          Take the next step toward your goals with expert-led English and IT
          programs. Share your details and our admissions team will help you
          find the right path.
        </p>
      </header>

      <div className="relative z-10 grid items-stretch gap-6 lg:grid-cols-[minmax(290px,0.78fr)_minmax(0,1.42fr)] lg:gap-8">
        <aside className="admission-reveal flex flex-col gap-5">
          <div className="relative flex-1 overflow-hidden rounded-[1.75rem] border border-white/15 bg-gradient-to-br from-[#0c1d3a] via-[#142d52] to-[#1d3b63] p-6 text-white shadow-[0_30px_90px_-40px_rgba(11,29,58,0.8)] transition duration-500 hover:-translate-y-1 hover:shadow-[0_36px_100px_-40px_rgba(11,29,58,0.9)] motion-reduce:transition-none [transform:perspective(1400px)_rotateY(0deg)] hover:[transform:perspective(1400px)_rotateY(1deg)] sm:p-8">
            <div className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full border border-[#e2c888]/20 bg-[#e2c888]/[0.04]" />
            <div className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full border border-[#e2c888]/15" />
            <div className="relative">
              <span className="grid h-12 w-12 place-items-center rounded-2xl border border-[#dfc27e]/25 bg-[#dfc27e]/10 text-[#e7d09a] shadow-lg shadow-black/10">
                <Building2 size={21} />
              </span>
              <p className="mt-7 text-[10px] font-bold uppercase tracking-[0.24em] text-[#e7d09a]">
                We are here to help
              </p>
              <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-[1.7rem]">
                Main Campus Contact
              </h2>
              <p className="mt-3 text-sm leading-6 text-blue-100/70">
                Reach out to MELCA Academy for course guidance, admissions
                assistance, or a campus visit.
              </p>

              <div className="mt-8 space-y-6">
                <div className="flex gap-4">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.07] text-[#e7d09a]">
                    <MapPin size={19} />
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <p className="text-[9px] font-bold uppercase tracking-[0.19em] text-blue-100/55">
                      Our location
                    </p>
                    <p className="mt-1.5 text-sm font-medium leading-6 text-white/90">
                      Line Near Damam Hostel KingsHall School Building Board
                      Bazar,Peshawar
                    </p>
                  </div>
                </div>

                <a
                  href="tel:+923130409812"
                  className="group flex gap-4 rounded-xl outline-none transition focus-visible:ring-2 focus-visible:ring-[#dfc27e]"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.07] text-[#e7d09a] transition group-hover:border-[#dfc27e]/40 group-hover:bg-[#dfc27e]/10">
                    <Phone size={18} />
                  </span>
                  <span className="pt-0.5">
                    <span className="block text-[9px] font-bold uppercase tracking-[0.19em] text-blue-100/55">
                      Phone contacts
                    </span>
                    <span className="mt-1.5 block text-sm font-semibold text-white/90 transition group-hover:text-[#f1dda9]">
                      +92 3130409812
                    </span>
                  </span>
                </a>

                <a
                  href="mailto:jundkhan43@gmail.com"
                  className="group flex gap-4 rounded-xl outline-none transition focus-visible:ring-2 focus-visible:ring-[#dfc27e]"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.07] text-[#e7d09a] transition group-hover:border-[#dfc27e]/40 group-hover:bg-[#dfc27e]/10">
                    <Mail size={18} />
                  </span>
                  <span className="min-w-0 pt-0.5">
                    <span className="block text-[9px] font-bold uppercase tracking-[0.19em] text-blue-100/55">
                      Official email
                    </span>
                    <span className="mt-1.5 block break-all text-sm font-semibold text-white/90 transition group-hover:text-[#f1dda9]">
                      jundkhan43@gmail.com
                    </span>
                  </span>
                </a>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#d7bd85]/30 bg-white/75 p-5 shadow-[0_16px_45px_-35px_rgba(15,35,65,0.35)] backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:shadow-lg motion-reduce:transition-none">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#f7f1e4] text-[#9b783f]">
                <Clock3 size={18} />
              </span>
              <div>
                <h3 className="text-sm font-extrabold text-[#102544]">Office Timings</h3>
                <p className="text-[10px] text-slate-500">Visit or call during office hours</p>
              </div>
            </div>
            <div className="mt-4 space-y-2 border-t border-slate-200/80 pt-4 text-xs text-slate-600">
              <p className="flex items-center justify-between gap-3">
                <span>Monday - Friday</span>
                <span className="font-bold text-[#102544]">08:00 AM - 08:30 PM</span>
              </p>
              <p className="flex items-center justify-between gap-3">
                <span>Saturday - Sunday</span>
                <span className="font-bold text-[#102544]">09:00 AM - 04:00 PM</span>
              </p>
            </div>
          </div>
        </aside>

        <div className="admission-reveal rounded-[1.85rem] border-2 border-[#e4c77f]/75 bg-white p-1.5 shadow-[0_35px_100px_-48px_rgba(0,0,0,0.8)] transition duration-500 hover:shadow-[0_40px_110px_-45px_rgba(0,0,0,0.85)] motion-reduce:transition-none [transform:perspective(1600px)_rotateY(0deg)] hover:[transform:perspective(1600px)_rotateY(-0.5deg)]">
          <div className="h-full rounded-[1.55rem] border border-slate-200 bg-white p-5 sm:p-8 lg:p-9">
            {isSent ? (
              <div className="flex min-h-[620px] flex-col items-center justify-center py-10 text-center">
                <div className="relative">
                  <div className="absolute inset-0 scale-150 rounded-full bg-emerald-100/60 blur-2xl" />
                  <span className="relative grid h-20 w-20 place-items-center rounded-[1.7rem] border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white text-emerald-600 shadow-[0_20px_50px_-25px_rgba(16,185,129,0.45)]">
                    <CheckCircle size={38} strokeWidth={1.7} />
                  </span>
                </div>
                <span className="mt-7 inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-[0.2em] text-emerald-700">
                  <Sparkles size={12} /> Application received
                </span>
                <h2 className="mt-4 max-w-lg text-2xl font-black tracking-tight text-[#102544] sm:text-3xl">
                  Your learning journey starts here.
                </h2>
                <p className="mt-3 max-w-md text-sm leading-7 text-slate-600">
                  Your admission application has been submitted successfully
                  and is waiting for academy review. Our team will contact you
                  shortly.
                </p>
                <div className="mt-7 flex items-center gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3 text-left shadow-sm">
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#f7f1e4] text-[#98763e]">
                    <ShieldCheck size={17} />
                  </span>
                  <span>
                    <span className="block text-xs font-bold text-[#102544]">What happens next?</span>
                    <span className="mt-0.5 block text-[10px] text-slate-500">Our admissions team will review your details.</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSent(false)}
                  className="mt-8 inline-flex items-center gap-2 rounded-xl bg-[#102544] px-5 py-3 text-xs font-bold text-white shadow-lg shadow-[#102544]/15 transition duration-300 hover:-translate-y-0.5 hover:bg-[#183960] hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d7bd85] focus-visible:ring-offset-2 motion-reduce:transition-none"
                >
                  Send another application <ArrowRight size={15} />
                </button>
              </div>
            ) : (
              <>
                <div className="mb-7 flex flex-col gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <span className="inline-flex items-center gap-2 text-[9px] font-extrabold uppercase tracking-[0.22em] text-[#a17d42]">
                      <span className="h-px w-5 bg-[#d7bd85]" /> Begin with MELCA
                    </span>
                    <h2 className="mt-2 text-2xl font-black tracking-tight text-[#102544] sm:text-[1.8rem]">
                      Admission Application
                    </h2>
                    <p className="mt-2 text-xs leading-5 text-slate-500">
                      Complete the form and our team will be in touch.
                    </p>
                  </div>
                  <div className="hidden h-12 w-12 shrink-0 place-items-center rounded-2xl border border-[#e7dcc2] bg-[#faf7ef] text-[#a17d42] sm:grid">
                    <GraduationCap size={22} />
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block space-y-2">
                      <span className="text-[11px] font-extrabold text-slate-900">First Name</span>
                      <span className="group relative block">
                        <UserRound size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition group-focus-within:text-[#a17d42]" />
                        <input
                          type="text"
                          name="firstName"
                          autoComplete="given-name"
                          required
                          placeholder="e.g. John"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full rounded-xl border-2 border-slate-400 bg-white py-3 pl-10 pr-3.5 text-sm font-medium text-slate-950 shadow-sm outline-none transition duration-200 placeholder:font-normal placeholder:text-slate-500 hover:border-slate-600 focus:border-[#a47b35] focus:ring-4 focus:ring-[#d7bd85]/35"
                        />
                      </span>
                    </label>

                    <label className="block space-y-2">
                      <span className="text-[11px] font-extrabold text-slate-900">Last Name</span>
                      <span className="group relative block">
                        <UserRound size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition group-focus-within:text-[#a17d42]" />
                        <input
                          type="text"
                          name="lastName"
                          autoComplete="family-name"
                          required
                          placeholder="e.g. Khan"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          className="w-full rounded-xl border-2 border-slate-400 bg-white py-3 pl-10 pr-3.5 text-sm font-medium text-slate-950 shadow-sm outline-none transition duration-200 placeholder:font-normal placeholder:text-slate-500 hover:border-slate-600 focus:border-[#a47b35] focus:ring-4 focus:ring-[#d7bd85]/35"
                        />
                      </span>
                    </label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block space-y-2">
                      <span className="text-[11px] font-extrabold text-slate-900">Email Address</span>
                      <span className="group relative block">
                        <AtSign size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition group-focus-within:text-[#a17d42]" />
                        <input
                          type="email"
                          name="email"
                          autoComplete="email"
                          required
                          placeholder="you@example.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full rounded-xl border-2 border-slate-400 bg-white py-3 pl-10 pr-3.5 text-sm font-medium text-slate-950 shadow-sm outline-none transition duration-200 placeholder:font-normal placeholder:text-slate-500 hover:border-slate-600 focus:border-[#a47b35] focus:ring-4 focus:ring-[#d7bd85]/35"
                        />
                      </span>
                    </label>

                    <label className="block space-y-2">
                      <span className="text-[11px] font-extrabold text-slate-900">Phone Number</span>
                      <span className="group relative block">
                        <Phone size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition group-focus-within:text-[#a17d42]" />
                        <input
                          type="tel"
                          name="phone"
                          autoComplete="tel"
                          required
                          placeholder="Enter your phone number"
                          value={number}
                          onChange={(e) => setNumber(e.target.value)}
                          className="w-full rounded-xl border-2 border-slate-400 bg-white py-3 pl-10 pr-3.5 text-sm font-medium text-slate-950 shadow-sm outline-none transition duration-200 placeholder:font-normal placeholder:text-slate-500 hover:border-slate-600 focus:border-[#a47b35] focus:ring-4 focus:ring-[#d7bd85]/35"
                        />
                      </span>
                    </label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block space-y-2">
                      <span className="text-[11px] font-extrabold text-slate-900">Course Type</span>
                      <span className="group relative block">
                        <GraduationCap size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition group-focus-within:text-[#a17d42]" />
                        <select
                          name="courseType"
                          value={category}
                          onChange={(e) => {
                            setCategory(e.target.value);
                            setCourse('');
                          }}
                          required
                          className="w-full appearance-none rounded-xl border-2 border-slate-400 bg-white py-3 pl-10 pr-10 text-sm font-semibold text-slate-950 shadow-sm outline-none transition duration-200 hover:border-slate-600 focus:border-[#a47b35] focus:ring-4 focus:ring-[#d7bd85]/35"
                        >
                          <option value="">Select a program</option>
                          <option value="IT">IT</option>
                          <option value="English">English</option>
                        </select>
                        <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      </span>
                    </label>

                    <label className="block space-y-2">
                      <span className="text-[11px] font-extrabold text-slate-900">Course Selection</span>
                      <span className="group relative block">
                        <BookOpenIcon />
                        <select
                          name="course"
                          value={course}
                          onChange={(e) => setCourse(e.target.value)}
                          required
                          disabled={!category}
                          className="w-full appearance-none rounded-xl border-2 border-slate-400 bg-white py-3 pl-10 pr-10 text-sm font-semibold text-slate-950 shadow-sm outline-none transition duration-200 hover:border-slate-600 focus:border-[#a47b35] focus:ring-4 focus:ring-[#d7bd85]/35 disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-slate-100 disabled:text-slate-600"
                        >
                          <option value="">
                            {category ? 'Choose your course' : 'Select course type first'}
                          </option>
                          {(courses[category] || []).map((courseOption) => (
                            <option key={courseOption} value={courseOption}>
                              {courseOption}
                            </option>
                          ))}
                        </select>
                        <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      </span>
                    </label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block space-y-2">
                      <span className="text-[11px] font-extrabold text-slate-900">City</span>
                      <span className="group relative block">
                        <MapPin size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition group-focus-within:text-[#a17d42]" />
                        <input
                          type="text"
                          name="city"
                          autoComplete="address-level2"
                          required
                          placeholder="Enter your city"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full rounded-xl border-2 border-slate-400 bg-white py-3 pl-10 pr-3.5 text-sm font-medium text-slate-950 shadow-sm outline-none transition duration-200 placeholder:font-normal placeholder:text-slate-500 hover:border-slate-600 focus:border-[#a47b35] focus:ring-4 focus:ring-[#d7bd85]/35"
                        />
                      </span>
                    </label>

                    <fieldset className="space-y-2">
                      <legend className="text-[11px] font-extrabold text-slate-900">Gender</legend>
                      <div className="grid grid-cols-2 gap-3">
                        {['Male', 'Female'].map((option) => (
                          <label key={option} className="cursor-pointer">
                            <input
                              className="peer sr-only"
                              type="radio"
                              name="gender"
                              value={option}
                              checked={gender === option}
                              onChange={(e) => setGender(e.target.value)}
                              required
                            />
                            <span className="flex min-h-11 items-center justify-center rounded-xl border-2 border-slate-400 bg-white px-3 text-xs font-bold text-slate-800 shadow-sm transition duration-200 hover:border-slate-600 peer-checked:border-[#a47b35] peer-checked:bg-[#fbf7ed] peer-checked:text-[#74572d] peer-checked:shadow-[0_0_0_3px_rgba(215,189,133,0.22)] peer-focus-visible:ring-2 peer-focus-visible:ring-[#b18d50]">
                              {option}
                            </span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  </div>

                  {result && !isSubmitting && (
                    <div
                      role="alert"
                      className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-5 text-rose-800"
                    >
                      <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-rose-100 font-bold">!</span>
                      <p>{result}</p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="group relative mt-1 flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-[#102544] via-[#18385e] to-[#102544] bg-[length:200%_100%] px-5 py-3.5 text-sm font-extrabold text-white shadow-[0_16px_35px_-18px_rgba(16,37,68,0.65)] transition duration-300 hover:-translate-y-0.5 hover:bg-right hover:shadow-[0_22px_45px_-18px_rgba(16,37,68,0.75)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d7bd85] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70 motion-reduce:transition-none"
                  >
                    {isSubmitting ? (
                      <>
                        <LoaderCircle size={17} className="animate-spin motion-reduce:animate-none" />
                        Submitting application…
                      </>
                    ) : (
                      <>
                        Submit Admission Application
                        <ArrowRight size={17} className="transition-transform duration-300 group-hover:translate-x-1" />
                      </>
                    )}
                  </button>

                  <p className="flex items-center justify-center gap-1.5 text-center text-[10px] text-slate-400">
                    <ShieldCheck size={13} className="text-[#a17d42]" />
                    Your information is shared securely with our admissions team.
                  </p>
                </form>
              </>
            )}
          </div>
        </div>
      </div>

      <footer className="admission-reveal relative z-10 mt-8 flex flex-col items-center justify-center gap-2 text-center text-[10px] text-blue-100/65 sm:flex-row sm:gap-3">
        <CalendarDays size={13} className="text-[#e7d09a]" />
        <span>Our admissions team will contact you after reviewing your application.</span>
      </footer>
    </section>
  );
}

function BookOpenIcon() {
  return (
    <GraduationCap
      size={17}
      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition group-focus-within:text-[#a17d42]"
    />
  );
}
