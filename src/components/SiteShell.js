"use client";

// Public-site chrome shared by every marketing page: dark nav, footer,
// mobile CTA bar and the dark page hero. All public pages use the same
// Midnight Black / Electric Cobalt / Acid Lime look as the home hero.
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/Icons";
import { Logo, RinkLines } from "@/components/Brand";
import { CONTACT, NAV } from "@/lib/site-content";
import { ScrollRider } from "@/components/site/landing/landing";

// ONE container for every public page, so all edges line up and wide
// screens are used well (1560px cap; side padding grows with the screen).
export const wrap = "w-full max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 2xl:px-10";

export const dark = {
  card: "rounded-3xl bg-white/[0.03] ring-1 ring-white/[0.08]",
  cardHover: "transition hover:bg-white/[0.05] hover:ring-white/[0.14]",
  eyebrow: "text-[12px] font-semibold uppercase tracking-[0.16em] text-lime-400",
  h2: "font-display text-3xl sm:text-[2.6rem] leading-[1.1] font-semibold tracking-[-0.03em] text-white text-balance",
  lead: "text-[16px] leading-relaxed text-ink-400",
  ctaLime: "group inline-flex items-center gap-2 bg-lime-400 hover:bg-lime-300 text-ink-950 font-semibold px-6 py-3.5 rounded-xl shadow-glow-lime transition",
  ctaGhost: "inline-flex items-center gap-2 bg-white/[0.06] hover:bg-white/[0.1] ring-1 ring-white/10 text-white font-semibold px-6 py-3.5 rounded-xl transition",
};

export default function SiteShell({ children }) {
  return (
    // overflow-x-clip, not -hidden: a scroll container here would break the sticky programs section.
    <main className="min-h-screen bg-ink-950 text-white overflow-x-clip">
      <SiteNav />
      {children}
      <Pager />
      <SiteFooter />
      <MobileCta />
    </main>
  );
}

function SiteNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  return (
    <nav data-site-nav className="fixed top-0 inset-x-0 z-50 bg-ink-950/85 backdrop-blur-xl border-b border-white/[0.06]">
      <div className={`${wrap} h-16 sm:h-[72px] flex items-center justify-between gap-4`}>
        <Link href="/" aria-label="Online Skating School home"><Logo size={34} /></Link>
        <div className="hidden lg:flex items-center gap-0.5 text-[13.5px] font-medium">
          {NAV.map((n) => {
            const active = pathname === n.href;
            return (
              <Link key={n.href} href={n.href} aria-current={active ? "page" : undefined}
                className={`relative px-3 py-2 rounded-lg transition-colors ${active ? "text-white" : "text-ink-300 hover:text-white hover:bg-white/[0.05]"}`}>
                {n.label}
                {active && <span className="absolute left-3 right-3 -bottom-0.5 h-[2px] rounded-full bg-lime-400" />}
              </Link>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <Link href="/login" className="hidden sm:inline-flex text-[13.5px] font-semibold text-ink-200 hover:text-white px-3.5 py-2 rounded-lg hover:bg-white/5 transition">Sign in</Link>
          <Link href="/admission" className="btn-shine hidden sm:inline-flex items-center gap-1.5 text-[13.5px] font-bold bg-lime-400 text-ink-950 px-4 py-2 rounded-lg hover:bg-lime-300 hover:shadow-glow-lime transition">
            Apply now <Icon.ArrowRight width={14} height={14} />
          </Link>
          <button onClick={() => setOpen((o) => !o)} className="lg:hidden w-10 h-10 rounded-xl flex items-center justify-center text-ink-200 hover:bg-white/5" aria-label="Menu" aria-expanded={open}>
            {open ? <Icon.X width={20} height={20} /> : <Icon.Menu width={20} height={20} />}
          </button>
        </div>
      </div>
      {open && (
        <div className="lg:hidden border-t border-white/[0.06] px-5 pb-5 pt-2 animate-slideUp">
          {[...NAV, { href: "/login", label: "Sign in" }].map((n) => (
            <Link key={n.href} href={n.href} className={`flex items-center justify-between py-3.5 border-b border-white/[0.05] text-[16px] font-medium ${pathname === n.href ? "text-lime-400" : "text-ink-200"}`}>
              {n.label} <Icon.ChevronRight width={16} height={16} className="text-ink-600" />
            </Link>
          ))}
        </div>
      )}
      <ScrollRider />
    </nav>
  );
}

export function PageHero({ eyebrow, title, text, children }) {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 hairline-grid [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_70%)]" />
      <RinkLines className="absolute inset-0 w-full h-full opacity-50" />
      <div className="absolute inset-0 grain" />
      <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[460px] bg-[radial-gradient(closest-side,rgba(47,107,224,0.28),transparent)]" />
      <div className="absolute bottom-0 inset-x-0 h-32 bg-gradient-to-b from-transparent to-ink-950" />
      <div className={`relative ${wrap} pt-36 sm:pt-44 pb-16 sm:pb-20`}>
        <p className={`${dark.eyebrow} animate-rise`}>{eyebrow}</p>
        <h1 className="animate-rise [animation-delay:80ms] font-display text-[2.5rem] leading-[1.05] sm:text-6xl 2xl:text-7xl font-semibold tracking-[-0.035em] mt-4 max-w-4xl text-balance">{title}</h1>
        {text && <p className="animate-rise [animation-delay:160ms] mt-3 sm:mt-5 text-[14px] sm:text-lg text-ink-400 max-w-2xl leading-relaxed">{text}</p>}
        {children && <div className="animate-rise [animation-delay:240ms] mt-8">{children}</div>}
      </div>
    </section>
  );
}

export function Section({ children, className = "" }) {
  return <section className={`relative py-12 sm:py-16 ${className}`}><div className={wrap}>{children}</div></section>;
}

export function SectionHead({ eyebrow, title, text, center = false }) {
  return (
    <div className={`max-w-2xl ${center ? "mx-auto text-center" : ""}`}>
      {eyebrow && <p className={dark.eyebrow}>{eyebrow}</p>}
      <h2 className={`${dark.h2} mt-3`}>{title}</h2>
      {text && <p className={`${dark.lead} mt-4`}>{text}</p>}
    </div>
  );
}

export function CtaBand({ title = "Ready to start skating?", text = "Admission is open for all ages. It takes about five minutes.", hideMobile = false }) {
  return (
    <Section className={`!py-6 sm:!py-8${hideMobile ? " hidden sm:block" : ""}`}>
      <div className="relative overflow-hidden rounded-2xl ring-1 ring-white/10 bg-gradient-to-br from-brand-700 via-brand-800 to-ink-950 px-5 sm:px-8 py-6 sm:py-7">
        <RinkLines animated={false} className="absolute inset-0 w-full h-full opacity-40" />
        <div className="absolute inset-0 grain" />
        <div className="absolute -right-20 -bottom-24 w-80 h-80 bg-[radial-gradient(closest-side,rgba(212,255,36,0.2),transparent)]" />
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="max-w-xl">
            <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-balance">{title}</h2>
            <p className="hidden sm:block text-brand-100/80 text-[14.5px] mt-1.5">{text}</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link href="/admission" className="group inline-flex items-center gap-2 bg-lime-400 hover:bg-lime-300 text-ink-950 font-semibold text-sm px-5 py-3 rounded-xl transition">Start admission <Icon.ArrowRight width={15} height={15} className="transition-transform group-hover:translate-x-0.5" /></Link>
            <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer" className="hidden sm:inline-flex items-center gap-2 bg-white/[0.08] hover:bg-white/[0.14] ring-1 ring-white/10 text-white font-semibold text-sm px-5 py-3 rounded-xl transition"><Icon.MessageCircle width={15} height={15} className="text-lime-400" /> WhatsApp</a>
          </div>
        </div>
      </div>
    </Section>
  );
}

// Previous / Next page links so no page is a dead end.
function Pager() {
  const pathname = usePathname();
  const i = NAV.findIndex((n) => n.href === pathname);
  // Home skips it: its finish screen and the footer (which links every page) share one screen.
  if (i <= 0) return null;
  const prev = NAV[i - 1];
  const next = NAV[i + 1];
  return (
    // One slim strip: previous on the left, next (or the admission form) on the right.
    <nav aria-label="Page navigation" className="pb-4 sm:pb-8">
      <div className={wrap}>
        <div className="flex items-center justify-between gap-3 rounded-2xl ring-1 ring-white/[0.08] bg-white/[0.02] p-1.5 sm:p-2">
          {prev ? (
            <Link href={prev.href} className="group flex items-center gap-3 rounded-xl px-3 py-2 hover:bg-white/[0.05] transition min-w-0">
              <Icon.ArrowLeft width={16} height={16} className="text-ink-400 flex-shrink-0 transition-transform group-hover:-translate-x-0.5" />
              <span className="min-w-0"><span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-500">Previous</span><span className="block text-[14.5px] font-semibold truncate">{prev.label}</span></span>
            </Link>
          ) : <span />}
          {next ? (
            <Link href={next.href} className="group flex items-center gap-3 rounded-xl px-3 py-2 hover:bg-lime-400/[0.08] transition text-right min-w-0">
              <span className="min-w-0"><span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-lime-400">Next</span><span className="block text-[14.5px] font-semibold truncate">{next.label} <span className="hidden sm:inline font-normal text-ink-400">· {next.blurb}</span></span></span>
              <span className="w-9 h-9 rounded-lg bg-lime-400 text-ink-950 flex items-center justify-center flex-shrink-0 transition-transform group-hover:translate-x-0.5"><Icon.ArrowRight width={16} height={16} /></span>
            </Link>
          ) : (
            <Link href="/admission" className="group flex items-center gap-2 rounded-xl bg-lime-400 text-ink-950 hover:bg-lime-300 px-4 py-2.5 font-semibold text-[14px] transition">
              <span className="sm:hidden">Apply now</span><span className="hidden sm:inline">Start the admission form</span> <Icon.ArrowRight width={15} height={15} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}

const footHead = "text-[12px] font-black italic uppercase tracking-[0.12em] text-white mb-2.5 sm:mb-4";
const footIcon = "w-7 h-7 rounded-lg bg-white/[0.05] ring-1 ring-white/[0.08] flex items-center justify-center flex-shrink-0 text-ink-400 group-hover:bg-lime-400 group-hover:text-ink-950 group-hover:ring-lime-400 transition";

function FooterContact({ footHead, footIcon }) {
  return (
    // Phones get the Call / Email row below instead; hidden (not just empty) so it adds no grid gap.
    <div className="hidden sm:block">
      <h5 className={footHead}>Contact</h5>
      <div className="flex flex-col gap-2.5 text-[14px] text-ink-300">
        <a href={CONTACT.phoneHref} className="group inline-flex items-center gap-2.5 hover:text-white"><span className={footIcon}><Icon.Phone width={13} height={13} /></span>{CONTACT.phone}</a>
        <a href={`mailto:${CONTACT.email}`} className="group inline-flex items-center gap-2.5 hover:text-white break-all"><span className={footIcon}><Icon.Mail width={13} height={13} /></span>{CONTACT.email}</a>
        <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer" className="group inline-flex items-center gap-2.5 hover:text-white"><span className={footIcon}><Icon.MessageCircle width={13} height={13} /></span>WhatsApp chat</a>
      </div>
    </div>
  );
}

function SiteFooter() {
  return (
    // Phones: compact, so on the home page the finish screen and the whole footer fit on one last screen.
    // Bottom padding = the fixed MobileCta bar (4.75rem + its bottom padding) + a small gap.
    <footer className="relative pt-6 sm:pt-14 pb-[calc(4.75rem+max(0.75rem,env(safe-area-inset-bottom)))] lg:pb-8 bg-[radial-gradient(60%_80%_at_0%_0%,rgba(21,88,201,0.12),transparent_70%)]">
      <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-lime-400 via-brand-500 to-transparent" aria-hidden="true" />
      <div className={`${wrap} grid gap-5 sm:gap-8 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.1fr] lg:gap-10`}>
        {/* Brand */}
        <div className="max-w-sm">
          {/* Phones: logo and slogan share one line */}
          <div className="flex items-center justify-between gap-3 sm:block">
            <Logo size={34} />
            <p className="sm:mt-4 text-xl sm:text-2xl font-black italic uppercase tracking-tight leading-none whitespace-nowrap">Roll with <span className="text-lime-400">us.</span></p>
          </div>
          <p className="hidden sm:block text-[14px] text-ink-400 leading-relaxed mt-2">Professional roller skating coaching since 2020.</p>
          <div className="hidden sm:flex mt-3 sm:mt-4 flex-wrap gap-1.5">
            {["Uttara", "Bashundhara", "Aftab Nagar", "Gulshan"].map((b) => (
              <Link key={b} href="/branches" className="inline-flex items-center gap-1 text-[11.5px] sm:text-[12px] font-medium text-ink-300 rounded-full ring-1 ring-white/10 px-2 sm:px-2.5 py-0.5 sm:py-1 hover:ring-lime-400/50 hover:text-lime-400 transition">
                <Icon.MapPin width={11} height={11} /> {b}
              </Link>
            ))}
          </div>
        </div>

        {/* Explore: site pages in two columns */}
        <div>
          <h5 className={footHead}>Explore</h5>
          <ul className="grid grid-cols-3 sm:grid-cols-2 gap-x-3 sm:gap-x-6 gap-y-2 sm:gap-y-2.5 text-[14px] whitespace-nowrap">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="group inline-flex items-center gap-1.5 text-ink-300 hover:text-white transition-colors">
                  <span className="w-1 h-1 rounded-full bg-ink-600 group-hover:bg-lime-400 transition-colors" />{n.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Get started: actions (phones already have the Apply bar and the menu's Sign in) */}
        <div className="hidden sm:block">
          <h5 className={footHead}>Get started</h5>
          <div className="flex flex-col gap-2">
            <Link href="/admission" className="group flex items-center justify-between gap-3 rounded-xl bg-lime-400 text-ink-950 px-3.5 py-2.5 text-[14px] font-semibold hover:bg-lime-300 transition">
              <span className="inline-flex items-center gap-2"><Icon.FileText width={15} height={15} /> Admission form</span>
              <Icon.ArrowRight width={14} height={14} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link href="/login" className="group flex items-center justify-between gap-3 rounded-xl bg-white/[0.04] ring-1 ring-white/[0.08] px-3.5 py-2.5 text-[14px] font-medium text-ink-200 hover:bg-white/[0.08] transition">
              <span className="inline-flex items-center gap-2"><Icon.Lock width={15} height={15} className="text-brand-400" /> Portal sign in</span>
              <Icon.ArrowRight width={14} height={14} className="text-ink-500 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>

        {/* Contact */}
        <FooterContact footHead={footHead} footIcon={footIcon} />
      </div>
      {/* Mobile-only contact pill row */}
      <div className={`${wrap} mt-5 sm:hidden`}>
        <div className="flex gap-2">
          <a href={CONTACT.phoneHref} className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/[0.05] ring-1 ring-white/10 hover:ring-lime-400/40 hover:text-lime-400 text-ink-300 text-[12.5px] font-medium py-2.5 transition">
            <Icon.Phone width={13} height={13} className="text-lime-400" /> Call
          </a>
          <a href={`mailto:${CONTACT.email}`} className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/[0.05] ring-1 ring-white/10 hover:ring-lime-400/40 hover:text-lime-400 text-ink-300 text-[12.5px] font-medium py-2.5 transition">
            <Icon.Mail width={13} height={13} className="text-lime-400" /> Email
          </a>
        </div>
      </div>
      <div className={`${wrap} mt-4 sm:mt-8`}><div className="pt-3.5 sm:pt-6 border-t border-white/[0.06] flex flex-wrap justify-between gap-x-3 gap-y-1.5 text-[12.5px] text-ink-400">
        <span className="hidden sm:inline">© 2020–{new Date().getFullYear()} Online Skating School. All rights reserved.</span>
        <a href="https://github.com/nagaxor" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-lime-400 transition-colors">
          Developed by <span className="font-semibold text-white">nagaxor</span> <Icon.ArrowUpRight width={12} height={12} />
        </a>
      </div></div>
    </footer>
  );
}

function MobileCta() {
  return (
    <div data-bottom-bar className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-ink-950/90 backdrop-blur-xl border-t border-white/10 px-4 py-3 flex items-center gap-3" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
      <a href={CONTACT.whatsapp} target="_blank" rel="noopener noreferrer" className="w-12 h-12 flex-shrink-0 rounded-xl bg-white/[0.06] ring-1 ring-white/10 flex items-center justify-center text-lime-400" aria-label="Chat on WhatsApp">
        <Icon.MessageCircle width={19} height={19} />
      </a>
      <Link href="/login" className="flex-1 inline-flex items-center justify-center gap-2 bg-lime-400 text-ink-950 font-semibold h-12 rounded-xl active:scale-[0.98] transition">
        Login <Icon.ArrowRight width={16} height={16} />
      </Link>
    </div>
  );
}
