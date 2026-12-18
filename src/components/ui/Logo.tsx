import Link from "next/link";

interface LogoProps {
  href?: string;
  subtitle?: string;
  dark?: boolean;
}

export function Logo({ href = "/", subtitle, dark = false }: LogoProps) {
  if (dark) {
    return (
      <Link href={href} className="inline-flex flex-col gap-1 group">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/aicap-logo.webp"
          alt="AiCap"
          className="h-8 w-auto object-contain transition-opacity group-hover:opacity-90"
        />
        {subtitle && (
          <span className="text-[11px] font-medium text-slate-400">
            {subtitle}
          </span>
        )}
      </Link>
    );
  }

  return (
    <Link href={href} className="inline-flex items-center gap-2.5 group">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/aicap-icon.webp"
        alt="AiCap"
        className="h-9 w-9 shrink-0 rounded-xl object-contain shadow-sm transition-transform group-hover:scale-105"
      />
      <span className="flex flex-col leading-none">
        <span className="text-lg font-bold tracking-tight text-[#0F172A]">
          Ai<span className="text-[#2563EB]">Cap</span>
        </span>
        {subtitle && (
          <span className="text-[11px] font-medium text-[#64748B]">
            {subtitle}
          </span>
        )}
      </span>
    </Link>
  );
}
