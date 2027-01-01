
import { useState } from 'react';
import type { FormEvent } from 'react';
import { coursesData } from '../data/courses';
import type { Course } from '../types';

import {
  Search,
  Calendar,
  Globe,
  Award,
  Sparkles,
  X,
  CheckCircle2,
  ArrowRight,
  GraduationCap,
  BookOpen,
  Code,
  Clock3,
  ShieldCheck,
  Users,
  Star,
  Send,
  Layers3,
} from 'lucide-react';

interface CoursesProps {
  onNavigate: (tab: string, emailOrId?: string) => void;
}

const API_BASE_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '');

export default function Courses(_props: CoursesProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);

  // Admission Form States
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [gender, setGender] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [successMsg, setSuccessMsg] = useState<{
    name: string;
  } | null>(null);

  const filteredCourses = coursesData.filter((course) => {
    const matchesSearch =
      course.name.toLowerCase().includes(search.toLowerCase()) ||
      course.description.toLowerCase().includes(search.toLowerCase());

    const matchesCategory =
      selectedCategory === 'All' ||
      course.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  const handleEnrollClick = (course: Course) => {
    setSelectedCourse(course);
    setSuccessMsg(null);
    setFormError('');
  };

  const closeModal = () => {
    if (submitting) return;

    setSelectedCourse(null);
    setSuccessMsg(null);
    setFormError('');
    setFirstName('');
    setLastName('');
    setEmail('');
    setPhone('');
    setCity('');
    setGender('');
  };

  const submitEnrollment = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!selectedCourse) return;

    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !city.trim() ||
      !gender
    ) {
      setFormError('Please complete all required fields.');
      return;
    }

    const payload = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      courseType: selectedCourse.category,
      course: selectedCourse.name,
      city: city.trim(),
      gender,
    };

    try {
      setSubmitting(true);
      setFormError('');

      const response = await fetch(
        `${API_BASE_URL}/api/admissions`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Unable to submit admission request.'
        );
      }

      setSuccessMsg({
        name: `${firstName.trim()} ${lastName.trim()}`,
      });

      setFirstName('');
      setLastName('');
      setEmail('');
      setPhone('');
      setCity('');
      setGender('');
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-12 py-4">

      <style>{`
        @keyframes courseFadeUp {
          from { opacity: 0; transform: translateY(28px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes courseFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-15px); }
        }

        @keyframes courseRotate {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        @keyframes courseGlow {
          0%, 100% { opacity: .35; }
          50% { opacity: .8; }
        }

        @keyframes courseShine {
          0% { background-position: -200% center; }
          100% { background-position: 200% center; }
        }

        .course-reveal {
          animation: courseFadeUp .7s ease both;
        }

        .course-delay-1 { animation-delay: .1s; }
        .course-delay-2 { animation-delay: .2s; }
        .course-delay-3 { animation-delay: .3s; }

        .course-float {
          animation: courseFloat 6s ease-in-out infinite;
        }

        .course-rotate {
          animation: courseRotate 35s linear infinite;
        }

        .course-glow {
          animation: courseGlow 4s ease-in-out infinite;
        }

        .course-shine {
          background-size: 200% auto;
          animation: courseShine 5s linear infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .course-reveal, .course-float, .course-rotate,
          .course-glow, .course-shine {
            animation: none !important;
          }
        }
      `}</style>

      {/* =====================================
          COURSES HERO
      ====================================== */}

  

      {/* =====================================
          COURSE CATALOG
      ====================================== */}

      <section id="course-catalog" className="scroll-mt-8 space-y-8">

       

        {/* Search & Filters */}
        <div className="course-reveal course-delay-1 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5">

          <div className="flex flex-col items-center justify-between gap-4 lg:flex-row">

            <div className="relative w-full flex-grow lg:max-w-md">
              <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />

              <input
                type="text"
                placeholder="Search language or IT courses..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3.5 pl-12 pr-4 text-sm text-slate-700 outline-none transition-all placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
              />
            </div>

            <div className="flex w-full flex-wrap gap-2 lg:w-auto">
              {['All', 'English', 'IT'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`flex-1 rounded-xl px-5 py-3 text-sm font-bold transition-all duration-300 sm:flex-none ${
                    selectedCategory === cat
                      ? 'bg-[#0B2343] text-white shadow-lg shadow-blue-950/15'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700'
                  }`}
                >
                  {cat === 'All' ? 'All Programs' : `${cat} Courses`}
                </button>
              ))}
            </div>

          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
            <p className="text-xs text-slate-500">
              Showing <strong className="text-slate-800">{filteredCourses.length}</strong> courses
            </p>

            <button
              onClick={() => {
                setSearch('');
                setSelectedCategory('All');
              }}
              className="text-xs font-semibold text-blue-600 transition-colors hover:text-blue-800"
            >
              Reset filters
            </button>
          </div>

        </div>

        {/* Course Cards */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">

          {filteredCourses.map((course, index) => (
            <div
              key={course.id}
              className="course-reveal group relative flex flex-col justify-between overflow-hidden rounded-[24px] border border-slate-100 bg-white p-6 shadow-sm transition-all duration-500 hover:-translate-y-2 hover:border-blue-200 hover:shadow-[0_25px_60px_rgba(15,40,80,.12)]"
              style={{ animationDelay: `${Math.min(index * 0.08, 0.5)}s` }}
            >

              {/* Top Accent */}
              <div className={`absolute left-0 top-0 h-1 w-full ${
                course.category === 'English'
                  ? 'bg-gradient-to-r from-blue-600 to-blue-300'
                  : 'bg-gradient-to-r from-cyan-600 to-cyan-300'
              }`} />

              {/* Featured Label */}
              {course.featured && (
                <span className="absolute right-4 top-5 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wide text-white shadow-md">
                  <Sparkles size={12} />
                  Featured
                </span>
              )}

              <div className="space-y-5">

                {/* Icon */}
                <div className="flex items-center justify-between">
                  <div className={`flex h-14 w-14 items-center justify-center rounded-2xl transition-all duration-300 group-hover:rotate-6 group-hover:scale-110 ${
                    course.category === 'English'
                      ? 'bg-blue-50 text-blue-600'
                      : 'bg-cyan-50 text-cyan-600'
                  }`}>
                    {course.category === 'English'
                      ? <Globe size={27} />
                      : <Code size={27} />}
                  </div>

                  <span className={`rounded-full border px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider ${
                    course.category === 'English'
                      ? 'border-blue-100 bg-blue-50 text-blue-700'
                      : 'border-cyan-100 bg-cyan-50 text-cyan-700'
                  }`}>
                    {course.category} Track
                  </span>
                </div>

                {/* Title & Description */}
                <div>
                  <h3 className="text-xl font-extrabold leading-snug text-slate-900 transition-colors duration-300 group-hover:text-blue-700">
                    {course.name}
                  </h3>

                  <p className="mt-3 line-clamp-3 text-sm leading-7 text-slate-500">
                    {course.description}
                  </p>
                </div>

                {/* Course Details */}
                <div className="grid grid-cols-2 gap-3 border-y border-slate-100 py-4">

                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-50 text-slate-500">
                      <Clock3 size={17} />
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">Duration</p>
                      <p className="text-xs font-bold text-slate-700">
                        {course.duration}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-50 text-slate-500">
                      <Globe size={17} />
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400">Level</p>
                      <p className="text-xs font-bold text-slate-700">
                        {course.level}
                      </p>
                    </div>
                  </div>

                </div>

                {/* Fee */}
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-400">Course Fee</p>
                    <p className="mt-1 text-xl font-black text-[#102B4C]">
                      {course.fee}
                    </p>
                  </div>

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D5B77A]/15 text-[#B28D45]">
                    <Award size={21} />
                  </div>
                </div>

              </div>

              {/* Enroll Button */}
              <button
                onClick={() => handleEnrollClick(course)}
                className="group/enroll mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B2343] px-5 py-3.5 text-sm font-bold text-white transition-all duration-300 hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-900/15"
              >
                Learn More & Enroll
                <ArrowRight size={17} className="transition-transform group-hover/enroll:translate-x-1" />
              </button>

            </div>
          ))}

          {/* Empty State */}
          {filteredCourses.length === 0 && (
            <div className="col-span-full rounded-3xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-16 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm">
                <Search size={28} />
              </div>

              <h3 className="mt-5 text-lg font-bold text-slate-800">
                No Courses Found
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                No matching courses found. Try adjusting your search.
              </p>

              <button
                onClick={() => {
                  setSearch('');
                  setSelectedCategory('All');
                }}
                className="mt-5 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-blue-700"
              >
                Show All Courses
              </button>
            </div>
          )}

        </div>
      </section>

      {/* =====================================
          WHY CHOOSE MELCA
      ====================================== */}

      <section className="rounded-[28px] border border-slate-100 bg-slate-50/80 px-6 py-12 sm:px-10">

        <div className="mx-auto mb-10 max-w-2xl space-y-3 text-center">
          <p className="text-xs font-bold uppercase tracking-[3px] text-blue-600">
            The MELCA Advantage
          </p>

          <h2 className="text-3xl font-extrabold text-slate-900">
            More Than Just Learning
          </h2>

          <p className="text-sm leading-7 text-slate-500">
            We focus on practical knowledge, professional development
            and building confidence for your future.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

          {[
            {
              icon: BookOpen,
              title: 'Practical Learning',
              desc: 'Build real-world skills through structured learning and practical activities.',
              color: 'bg-blue-50 text-blue-600',
            },
            {
              icon: Users,
              title: 'Professional Guidance',
              desc: 'Learn with guidance and support throughout your educational journey.',
              color: 'bg-violet-50 text-violet-600',
            },
            {
              icon: ShieldCheck,
              title: 'Skill Development',
              desc: 'Develop valuable knowledge and skills for academic and career growth.',
              color: 'bg-emerald-50 text-emerald-600',
            },
          ].map((item, index) => (
            <div
              key={index}
              className="group rounded-2xl border border-slate-100 bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            >
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 ${item.color}`}>
                <item.icon size={24} />
              </div>

              <h3 className="mt-5 text-lg font-bold text-slate-800">
                {item.title}
              </h3>

              <p className="mt-2 text-sm leading-7 text-slate-500">
                {item.desc}
              </p>
            </div>
          ))}

        </div>
      </section>

      {/* =====================================
          FINAL CTA
      ====================================== */}

      
      {/* =====================================
          COURSE DETAILS & ADMISSION MODAL
      ====================================== */}

      {selectedCourse && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#030B19]/75 p-3 backdrop-blur-md sm:p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="course-reveal relative my-auto max-h-[95vh] w-full max-w-5xl overflow-y-auto rounded-[26px] border border-slate-200 bg-white shadow-[0_30px_100px_rgba(0,0,0,.4)]">

            {/* Modal Header */}
            <div className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-100 bg-white/95 px-5 py-4 backdrop-blur-xl sm:px-7">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B2343] text-[#E8C77F]">
                  <GraduationCap size={22} />
                </div>

                <div>
                  <p className="text-sm font-extrabold text-slate-900">
                    MELCA Academy
                  </p>
                  <p className="text-[10px] text-slate-500">
                    Course Enrollment Portal
                  </p>
                </div>
              </div>

              <button
                onClick={closeModal}
                disabled={submitting}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition-all hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
                aria-label="Close enrollment form"
              >
                <X size={20} />
              </button>
            </div>

            {/* Success Message */}
            {successMsg ? (
              <div className="px-6 py-14 text-center sm:px-10">

                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-4 border-emerald-100 bg-emerald-50 text-emerald-600">
                  <CheckCircle2 size={42} />
                </div>

                <p className="mt-7 text-xs font-bold uppercase tracking-[3px] text-emerald-600">
                  Application Received
                </p>

                <h3 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                  Admission Request Successful!
                </h3>

                <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-slate-500">
                  Congratulations <strong className="text-slate-800">{successMsg.name}</strong>,
                  your admission request has been submitted successfully.
                </p>

                <div className="mx-auto mt-7 max-w-md rounded-2xl border border-emerald-100 bg-emerald-50/70 p-5">
                  <div className="flex items-center justify-center gap-2 text-sm font-bold text-emerald-700">
                    <CheckCircle2 size={18} />
                    Application Submitted Successfully
                  </div>

                  <p className="mt-3 text-xs leading-6 text-slate-600">
                    Your application is waiting for academy review.
                    The academy will contact you regarding your admission.
                  </p>
                </div>

                <button
                  onClick={closeModal}
                  className="mt-8 rounded-xl bg-[#0B2343] px-8 py-3.5 text-sm font-bold text-white shadow-lg transition-all hover:-translate-y-1 hover:bg-blue-700"
                >
                  Back to Courses
                </button>

              </div>
            ) : (

              <div className="grid lg:grid-cols-12">

                {/* Course Details */}
                <div className="relative overflow-hidden bg-[#071A35] px-6 py-8 text-white sm:px-8 lg:col-span-5">

                  <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-blue-500/20 blur-[80px]" />
                  <div className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-[#D5B77A]/10 blur-[80px]" />

                  <div className="relative z-10 space-y-6">

                    <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-bold ${
                      selectedCourse.category === 'English'
                        ? 'border-blue-300/30 bg-blue-400/10 text-blue-200'
                        : 'border-cyan-300/30 bg-cyan-400/10 text-cyan-200'
                    }`}>
                      <Award size={15} />
                      {selectedCourse.category} Program
                    </span>

                    <div>
                      <h3 className="text-2xl font-extrabold leading-tight sm:text-3xl">
                        {selectedCourse.name}
                      </h3>

                      <p className="mt-4 text-sm leading-7 text-slate-300">
                        {selectedCourse.description}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">

                      <div className="rounded-xl border border-white/10 bg-white/[0.06] p-4">
                        <Clock3 size={18} className="text-[#E8C77F]" />
                        <p className="mt-3 text-[10px] text-slate-400">Duration</p>
                        <p className="mt-1 text-sm font-bold text-white">
                          {selectedCourse.duration}
                        </p>
                      </div>

                      <div className="rounded-xl border border-white/10 bg-white/[0.06] p-4">
                        <Layers3 size={18} className="text-[#E8C77F]" />
                        <p className="mt-3 text-[10px] text-slate-400">Level</p>
                        <p className="mt-1 text-sm font-bold text-white">
                          {selectedCourse.level}
                        </p>
                      </div>

                    </div>

                    <div className="border-t border-white/10 pt-5">
                      <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[2px] text-[#E8C77F]">
                        <BookOpen size={15} />
                        Course Syllabus
                      </h4>

                      <ul className="mt-4 space-y-3">
                        {selectedCourse.syllabus.map((item, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-3 text-xs leading-6 text-slate-300"
                          >
                            <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-[#D5B77A]" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-2xl border border-[#D5B77A]/25 bg-[#D5B77A]/10 p-5">
                      <p className="text-xs text-slate-300">
                        Full Course Fee
                      </p>
                      <p className="mt-1 text-2xl font-black text-[#E8C77F]">
                        {selectedCourse.fee}
                      </p>
                    </div>

                  </div>
                </div>

                {/* Admission Form */}
                <div className="px-5 py-8 sm:px-8 lg:col-span-7">

                  <div className="mb-6">
                    <p className="text-xs font-bold uppercase tracking-[2px] text-blue-600">
                      Join MELCA Academy
                    </p>

                    <h3 className="mt-2 text-2xl font-extrabold text-slate-900">
                      Student Registration
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-slate-500">
                      Fill in your information to submit your admission request.
                    </p>
                  </div>

                  {formError && (
                    <div className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs leading-5 text-rose-700">
                      <X size={16} className="mt-0.5 shrink-0" />
                      {formError}
                    </div>
                  )}

                  <form onSubmit={submitEnrollment} className="space-y-4">

                    {/* Name Fields */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                      <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-700">
                          First Name *
                        </label>

                        <input
                          type="text"
                          required
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder="Enter first name"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition-all focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-700">
                          Last Name *
                        </label>

                        <input
                          type="text"
                          required
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          placeholder="Enter last name"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition-all focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                        />
                      </div>

                    </div>

                    {/* Email */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700">
                        Email Address *
                      </label>

                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="student@example.com"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition-all focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                      />
                    </div>

                    {/* Phone */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700">
                        Phone Number *
                      </label>

                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Enter phone number"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition-all focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                      />
                    </div>

                    {/* City and Gender */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                      <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-700">
                          City *
                        </label>

                        <input
                          type="text"
                          required
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="Your city"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition-all focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-700">
                          Gender *
                        </label>

                        <select
                          required
                          value={gender}
                          onChange={(e) => setGender(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition-all focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                        >
                          <option value="">Select gender</option>
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>

                    </div>

                    {/* Selected Course */}
                    <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4">
                      <div className="flex items-center gap-2 text-xs font-bold text-blue-700">
                        <BookOpen size={16} />
                        Selected Course
                      </div>

                      <p className="mt-2 text-sm font-extrabold text-slate-800">
                        {selectedCourse.name}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {selectedCourse.category} • {selectedCourse.duration}
                      </p>
                    </div>

                    {/* Submit */}
                    <button
                      type="submit"
                      disabled={submitting}
                      className="group flex w-full items-center justify-center gap-3 rounded-xl bg-[#0B2343] px-6 py-4 text-sm font-extrabold text-white shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {submitting ? (
                        <>
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                          Submitting Application...
                        </>
                      ) : (
                        <>
                          <Send size={17} />
                          Submit Enrollment Request
                          <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
                        </>
                      )}
                    </button>

                    <p className="text-center text-[10px] leading-5 text-slate-400">
                      Your information will be submitted securely to MELCA Academy
                      for admission review.
                    </p>

                  </form>
                </div>

              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
