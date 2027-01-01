import mohsin1 from '../assests/Mohsin-1.png';
import Sangar from '../assests/Sangar.PNG';
import Mansoor from '../assests/Mansoor1.png';
import Zohaib from '../assests/unknow1.png';
import Marwa from '../assests/Marwa-re.jpg';
import yasir from '../assests/Yasir1.PNG';
import Waheed from '../assests/Wheedullah1.png';
import Fareed from '../assests/Fareed1.png';
import Fawad from '../assests/logo11.png';
import { Sparkles } from 'lucide-react';
import Cards from './Cards';

const staffData = [
  {
    pic: mohsin1,
    name: 'Engr.Mohsin Bangash',
    education: 'Ms AI.',
    expertise: 'IT Support Engineer.',
  },
  {
    pic: Marwa,
    name: 'Miss Marwa Ibrahim',
    education: '2nd Year Graduated',
    expertise: 'Addministator',
  },
  {
    pic: Fawad,
    name: 'Sir Fawad',
    education: 'BBA',
    expertise: 'General Manager',
  },
  {
    pic: Mansoor,
    name: 'Sir Mansoor Ahmad',
    education: 'Graduated: BS English',
    expertise: 'HOD',
  },
  {
    pic: yasir,
    name: 'Sir Yasir Ahmad',
    education: 'Graduated',
    expertise: 'EL Instructor',
  },
  {
    pic: Zohaib,
    name: 'Sir Zohaib Hassan',
    education: 'Graduated',
    expertise: 'EL Instructor',
  },
  {
    pic: Sangar,
    name: 'Sir Sangar Shirzed',
    education: '2nd Year Graduated',
    expertise: 'EL Instuctor',
  },
  {
    pic: Waheed,
    name: 'Sir Waheed Ullah',
    education: '2nd Year Graduated',
    expertise: 'EL Instuctor',
  },
  {
    pic: Fareed,
    name: 'Sir Farid Ullah',
    education: '2nd Year Graduated',
    expertise: 'EL Instuctor',
  },
];

export default function StaffMember() {
  return (
    <section className="staff-world relative isolate mx-auto w-full max-w-[1480px] overflow-hidden rounded-[2rem] bg-[linear-gradient(125deg,#07152d_0%,#102544_42%,#173454_70%,#08172f_100%)] px-4 py-9 shadow-[0_35px_110px_-45px_rgba(4,14,32,0.7)] sm:px-7 sm:py-12 lg:px-10 lg:py-16">
      <style>{`
        @keyframes staff-background-shift {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        @keyframes staff-float-3d {
          0%, 100% { transform: translate3d(0,0,0) rotateX(0deg) rotateY(0deg) rotateZ(0deg); }
          35% { transform: translate3d(32px,-24px,45px) rotateX(17deg) rotateY(-19deg) rotateZ(8deg); }
          70% { transform: translate3d(-18px,28px,-24px) rotateX(-13deg) rotateY(15deg) rotateZ(-6deg); }
        }
        @keyframes staff-card-arrive {
          from { opacity: 0; translate: 0 22px; }
          to { opacity: 1; translate: 0 0; }
        }
        .staff-world {
          background-size: 190% 190%;
          animation: staff-background-shift 18s ease-in-out infinite;
        }
        .staff-orb {
          transform-style: preserve-3d;
          animation: staff-float-3d 20s ease-in-out infinite;
        }
        .staff-orb-reverse {
          transform-style: preserve-3d;
          animation: staff-float-3d 24s ease-in-out -9s infinite reverse;
        }
        .staff-card-enter {
          animation: staff-card-arrive 650ms cubic-bezier(.2,.7,.2,1) both;
        }
        @media (prefers-reduced-motion: reduce) {
          .staff-world, .staff-orb, .staff-orb-reverse, .staff-card-enter {
            animation: none !important;
          }
        }
      `}</style>

      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_14%_17%,rgba(61,124,184,0.33),transparent_38%),radial-gradient(ellipse_at_86%_74%,rgba(203,169,102,0.19),transparent_36%),radial-gradient(ellipse_at_50%_105%,rgba(36,75,124,0.3),transparent_45%)]" />
        <div
          className="absolute inset-0 opacity-[0.13]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(226,200,136,0.25) 1px, transparent 1px), linear-gradient(90deg, rgba(226,200,136,0.25) 1px, transparent 1px)',
            backgroundSize: '58px 58px',
            maskImage: 'linear-gradient(to bottom, black, transparent 88%)',
          }}
        />
        <div className="staff-orb absolute -left-28 top-64 h-72 w-72 rounded-full border border-blue-100/20 bg-[radial-gradient(circle_at_35%_30%,rgba(107,164,217,0.22),rgba(22,51,88,0.02)_70%)] shadow-[inset_-18px_-18px_55px_rgba(5,16,36,0.45),0_0_75px_rgba(52,113,177,0.13)] [perspective:900px] sm:-left-32 sm:top-52 sm:h-96 sm:w-96" />
        <div className="staff-orb-reverse absolute -right-24 top-[58rem] h-72 w-72 rounded-full border border-[#e2c888]/25 bg-[radial-gradient(circle_at_40%_35%,rgba(226,200,136,0.2),rgba(193,156,91,0.01)_72%)] shadow-[inset_15px_12px_55px_rgba(226,200,136,0.08),0_0_85px_rgba(193,156,91,0.12)] sm:right-[5%] sm:top-[48rem] sm:h-96 sm:w-96" />
        <div className="absolute right-[18%] top-44 h-2.5 w-2.5 rounded-full bg-[#f0d48d] shadow-[0_0_30px_8px_rgba(226,200,136,0.25)]" />
      </div>

      <header className="relative z-10 mx-auto mb-10 max-w-3xl text-center sm:mb-14">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#e2c888]/35 bg-white/[0.07] px-4 py-2 text-[9px] font-extrabold uppercase tracking-[0.23em] text-[#f0d99f] shadow-lg backdrop-blur-md">
          <Sparkles size={13} />
          The people behind MELCA
        </span>
        <p className="mt-6 text-[10px] font-bold uppercase tracking-[0.3em] text-blue-100/60">
          Experience · Guidance · Excellence
        </p>
      
      </header>

      <div className="relative z-10 grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-7 xl:grid-cols-3 xl:gap-8">
        {staffData.map((member, index) => (
          <div
            key={member.name}
            style={{ animationDelay: `${index * 80}ms` }}
            className="staff-card-enter [perspective:1400px]"
          >
            <Cards
              name={member.name}
              edu={member.education}
              expert={member.expertise}
              pic={member.pic}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
