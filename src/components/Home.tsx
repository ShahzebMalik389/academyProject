
import logo1 from '../assests/logo.png'
import mohsin from '../assests/Mohsin-1.png'
import video from '/src/School1.mp4'
import aghaImage from '../Agha-re2.png';


import { BookOpen, Award, ShieldCheck, Users, Code, Globe, PenTool, Sparkles } from 'lucide-react';


interface HomeProps {
  onNavigate: (tab: string) => void;
}

export default function Home({ onNavigate }: HomeProps) {
  return (
    <div className="space-y-16 py-4">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-[url('src/Hero-img1.jpg')]  bg-center bg-cover  from-indigo-900 via-blue-900 to-slate-900 text-white shadow-2xl">
        <video 
        autoPlay
        loop
        muted
        playsInline
        className='absolute top-0 left-0 w-full h-full object-cover'
        >
         <source src={video} type='video/mp4' />
        </video>
        <div className="absolute inset-0 bg-black/100 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-500/20 via-transparent to-transparent opacity-40"></div>
        <div className="mx-auto max-w-7xl px-8 py-16 lg:py-24 grid lg:grid-cols-2 gap-12 items-center relative z-10">
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <img src={logo1} alt=""  className='h-30 w-30 shrink-0 drop-shadow-2xl' />
             
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-blue-500/20 border border-blue-400/30 px-4 py-1.5 text-sm font-medium text-blue-200">
                  <Sparkles className="h-4 w-4" /> Official Academy Portal
                </span>
                <p className="mt-4 text-sm font-black uppercase tracking-[0.18em] text-yellow-200">
                  Muslim English Language & Computer Academy
                </p>
                <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight leading-none text-white">
                  MELCA
                </h1>
              </div>
            </div>
            <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight leading-tight">
              Learner's Today, <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-300 to-indigo-200">Leader's Tomorrow.</span>
            </h2>
            <p className="text-slate-300 text-md max-w-lg text-justify cursor-pointer wrap-break-word  leading-relaxed">
             Let me Start off thanking Allah Almighty who always showers his blessings upon me.Secondly, I would like to thank the academic team of MELCA for giving us a helping hand in times when we mean to serve students with great integrity,professionalism & a sense of dutifulness.
             <br />Since MELCA was first established back in the year 2020,it has been engaged in imparting quality English language & computer eduction to help EX-FATA & poor students learn English & Computer in its best possible ways.
            </p>
            <div className="box rounded-full bg-gradient-to-r from-cyan-400 via-blue-300 to-indigo-200 w-50 h-50  ">
              <img src={mohsin} alt=""className='h-50 w-50 rounded-full   object-cover shadow-lg shadow-blue-500/30 ' />
             <h2 className=' bg-gradient-to-r from-blue-500 to-indigo-650 hover:from-blue-800 hover:to-indigo-600 text-white font-semibold px-2  py-3 rounded-xl shadow-lg transition-all duration-200 hover:-translate-y-0.5 mt-1.5'>Coordinator:Eng.Mohsin Bangash</h2>
            </div>
           
          </div>

          <div className="relative flow justify-center  items-center">
            <div 
           style={{ backgroundImage: `url(${aghaImage})` }}
  className="relative w-full max-w-md h-[400px] bg-gradient-to-br from-cyan-500/10 to-indigo-500/10 bg-center bg-cover border border-slate-700/60 rounded-3xl p-4 flex flex-col justify-between overflow-hidden shadow-2xl">
              <div className="absolute -top-10 -right-10 w-40 h-40 bg-blue-500/20 rounded-full blur-3xl"></div>
              
              <div className="flex justify-between items-start">
                <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-blue-500 to-cyan-400 flex items-center justify-center shadow-md">
                  <Award className="h-6 w-6 text-white" />
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-cyan-300">ISO Certified</p>
                
                </div>
              </div>
              
            </div>
                   <h2 className='bg-gradient-to-r from-blue-500 to-indigo-650 hover:from-blue-800 hover:to-indigo-600 text-white font-semibold px-2 py-3 rounded-xl shadow-lg transition-all duration-200 hover:-translate-y-0.5 mt-4 max-w-md'>CEO & Founder: Mr Agha Jan Hamraz</h2>
             <div className="flex flex-wrap gap-4 pt-4 mt-10 ml-5">
              <button
                onClick={() => onNavigate('courses')}
                className="inline-flex items-center gap-1 bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white font-semibold px-7 py-3.5 rounded-xl shadow-lg transition-all duration-200 hover:-translate-y-0.5"
              >
                Explore Courses
              </button>
              <button
                onClick={() => onNavigate('studentPortal')}
                className="inline-flex items-center gap-2 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-white font-semibold px-7 py-3.5 rounded-xl transition-all duration-200"
              >
                Access Student Portal
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Program Highlights & Tracks */}
      <section className="space-y-8">
        <div className="text-center space-y-3">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">
            MELCA Career Tracks
          </h2>
          <p className="text-slate-500 max-w-2xl mx-auto">
            Choose from comprehensive training regimens carefully constructed by industry veterans and test experts.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* English Studies Card */}
          <div className="group relative bg-white border border-slate-100 rounded-3xl p-8 hover:shadow-2xl hover:border-slate-200/80 transition-all duration-300 flex flex-col justify-between">
            <div className="space-y-5">
              <div className="h-14 w-14 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 group-hover:scale-110 transition-transform">
                <Globe className="h-7 w-7" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-slate-800">English Language Programs</h3>
                <p className="text-slate-500 mt-1">From absolute basics to IELTS and professional test prep.</p>
              </div>
              <ul className="space-y-3">
                {[
                  'Foundation & Graded Levels (Beg to Level 4)',
                  'Prospective English & Grammar Specialization',
                  'PTE & IELTS Comprehensive Test Prep',
                  'Fluency, Accent, and Special Conversation'
                ].map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm text-slate-600">
                    <span className="flex-shrink-0 mt-0.5 h-4 w-4 rounded-full bg-blue-100 text-blue-500 flex items-center justify-center text-xs">✔</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-8 pt-6 border-t border-slate-50">
              <button
                onClick={() => onNavigate('courses')}
                className="w-full bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold py-3 px-5 rounded-xl transition-all duration-200"
              >
                View All English Courses
              </button>
            </div>
          </div>

          {/* IT & Software Card */}
          <div className="group relative bg-white border border-slate-100 rounded-3xl p-8 hover:shadow-2xl hover:border-slate-200/80 transition-all duration-300 flex flex-col justify-between">
            <div className="space-y-5">
              <div className="h-14 w-14 bg-cyan-50 rounded-2xl flex items-center justify-center text-cyan-600 group-hover:scale-110 transition-transform">
                <Code className="h-7 w-7" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-slate-800">Information Technology</h3>
                <p className="text-slate-500 mt-1">Upskill for a thriving future in web development & tech fields.</p>
              </div>
              <ul className="space-y-3">
                {[
                  'CIT & DIT Diploma Programs',
                  'Web Design & Web Development (Full-Stack)',
                  'WordPress Development & CMS e-Commerce',
                  'C++, Java, Python Programming & Graphic Design'
                ].map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm text-slate-600">
                    <span className="flex-shrink-0 mt-0.5 h-4 w-4 rounded-full bg-cyan-100 text-cyan-500 flex items-center justify-center text-xs">✔</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-8 pt-6 border-t border-slate-50">
              <button
                onClick={() => onNavigate('courses')}
                className="w-full bg-cyan-50 hover:bg-cyan-100 text-cyan-700 font-semibold py-3 px-5 rounded-xl transition-all duration-200"
              >
                View All IT Courses
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Core Advantages Section */}
      <section className="bg-slate-50/50 rounded-3xl py-14 px-8 border border-slate-100/60">
        <div className="text-center space-y-3 max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl font-bold text-slate-900">Why Learn with MELCA?</h2>
          <p className="text-slate-500">We prioritize modern digital environments, flexible timings, and individual growth.</p>
        </div>

        <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-8">
          {[
            {
              icon: BookOpen,
              color: 'text-emerald-600 bg-emerald-50',
              title: 'Practical Syllabus',
              desc: 'Step-by-step guidance, real-world case studies, and immersive labs.'
            },
            {
              icon: Users,
              color: 'text-violet-600 bg-violet-50',
              title: 'Certified Faculty',
              desc: 'Expert mentors with 10+ years of dedicated professional training.'
            },
            {
              icon: ShieldCheck,
              color: 'text-indigo-600 bg-indigo-50',
              title: 'Skill Validation',
              desc: 'Receive officially accredited digital certificates for careers.'
            },
            {
              icon: PenTool,
              color: 'text-rose-600 bg-rose-50',
              title: 'Flexible Timing',
              desc: 'Morning, afternoon, and evening slots fitting your routine.'
            }
          ].map((item, idx) => (
            <div key={idx} className="bg-white p-6 rounded-2xl border border-slate-100 flex flex-col h-full hover:shadow-lg hover:-translate-y-1 duration-200 transition-all">
              <div className={`h-12 w-12 rounded-xl flex items-center justify-center mb-4 ${item.color}`}>
                <item.icon className="h-6 w-6" />
              </div>
              <h4 className="text-lg font-bold text-slate-800">{item.title}</h4>
              <p className="text-slate-500 text-sm mt-2 leading-relaxed flex-grow">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials or Footnotes */}
      <section className="text-center space-y-6 bg-gradient-to-br from-indigo-50 to-blue-50/50 p-10 rounded-3xl border border-blue-100">
        <h3 className="text-2xl font-bold text-indigo-900">Ready to Transform Your Future?</h3>
        <p className="text-slate-600 max-w-lg mx-auto">
          Enroll in any course today and experience the premium quality of our facilities, systems, and customized learning environments.
        </p>
        <div className="flex justify-center gap-4 pt-2">
          <button
            onClick={() => onNavigate('courses')}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 px-8 rounded-xl shadow-lg shadow-indigo-200 transition-all duration-200"
          >
            Explore Courses
          </button>
          <button
            onClick={() => onNavigate('contact')}
            className="bg-white hover:bg-slate-50 text-indigo-700 border border-slate-200 font-semibold py-3 px-8 rounded-xl transition-all duration-200"
          >
            Contact Admissions
          </button>
        </div>
      </section>
    </div>
  );
}
