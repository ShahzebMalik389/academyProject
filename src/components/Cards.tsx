import { BriefcaseBusiness, GraduationCap, Sparkles } from 'lucide-react';

interface CardsProps {
  name: string;
  edu: string;
  expert: string;
  pic: string;
}

export default function Cards({ name, edu, expert, pic }: CardsProps) {
  return (
    <article className="staff-card group relative w-full overflow-hidden rounded-[1.65rem] border border-white/15 bg-white shadow-[0_24px_70px_-35px_rgba(2,12,29,0.75)] transition duration-500 ease-out motion-reduce:animate-none motion-reduce:transition-none [transform:perspective(1200px)_rotateX(0deg)_rotateY(0deg)] hover:[transform:perspective(1200px)_rotateX(3deg)_rotateY(-4deg)_translateY(-8px)]">
      <div className="relative h-72 overflow-hidden bg-gradient-to-br from-[#142c4d] via-[#183b63] to-[#0b1c34] sm:h-[19rem]">
        <div className="pointer-events-none absolute -left-12 top-8 z-10 h-40 w-40 rounded-full border border-white/20 bg-white/[0.04] transition duration-700 group-hover:translate-x-5 group-hover:scale-110" />
        <div className="pointer-events-none absolute -right-10 bottom-5 z-10 h-32 w-32 rounded-full border border-[#e6c982]/35 bg-[#e6c982]/[0.07] transition duration-700 group-hover:-translate-x-4 group-hover:scale-110" />
        <img
          src={pic}
          alt={name}
          loading="lazy"
          className="relative z-[1] h-full w-full object-cover object-center transition duration-700 ease-out group-hover:scale-[1.08]"
        />
        <div className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-t from-[#06152c] via-[#06152c]/5 to-[#06152c]/10" />
        <div className="absolute left-4 top-4 z-[3] inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#08172f]/75 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.17em] text-white shadow-lg backdrop-blur-md">
          <Sparkles size={12} className="text-[#e7d09a]" />
          MELCA Faculty
        </div>
        <div className="absolute inset-x-5 bottom-5 z-[3] flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="mb-1 text-[9px] font-bold uppercase tracking-[0.19em] text-[#e7d09a]">
              Meet your mentor
            </p>
            <h2 className="text-xl font-extrabold leading-tight text-white drop-shadow-lg sm:text-2xl">
              {name}
            </h2>
          </div>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/25 bg-white/10 text-[#f4dfaa] backdrop-blur-md transition duration-300 group-hover:rotate-45 group-hover:bg-[#d2b571] group-hover:text-[#102544]">
            <Sparkles size={16} />
          </span>
        </div>
      </div>

      <div className="relative overflow-hidden bg-gradient-to-br from-white via-white to-[#f8f6f0] p-5 sm:p-6">
        <div className="pointer-events-none absolute -right-12 -top-14 h-32 w-32 rounded-full bg-[#ddc487]/10 blur-2xl transition duration-500 group-hover:bg-[#ddc487]/20" />
        <div className="relative space-y-3">
          <div className="flex items-start gap-3 rounded-xl border border-slate-200/90 bg-white/90 p-3.5 shadow-sm transition duration-300 group-hover:border-[#d2b571]/50">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#edf3fa] text-[#183b63]">
              <GraduationCap size={17} />
            </span>
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">
                Education
              </p>
              <p className="mt-1 text-sm font-bold leading-snug text-[#102544]">{edu}</p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-slate-200/90 bg-white/90 p-3.5 shadow-sm transition duration-300 group-hover:border-[#d2b571]/50">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#faf4e5] text-[#98763e]">
              <BriefcaseBusiness size={16} />
            </span>
            <div className="min-w-0">
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">
                Position & expertise
              </p>
              <p className="mt-1 text-sm font-bold leading-snug text-[#102544]">{expert}</p>
            </div>
          </div>
        </div>
        <div className="pointer-events-none absolute inset-x-6 bottom-0 h-px bg-gradient-to-r from-transparent via-[#d2b571]/70 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
      </div>
    </article>
  );
}
