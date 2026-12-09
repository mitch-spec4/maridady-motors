"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Mail, Menu, MessageSquareText, Phone, Search, X } from "lucide-react";
import { business, dealerNav, investmentNav, mainNav, primaryNav, serviceNav, type NavItem } from "@/lib/site";
import { cn } from "@/lib/format";
import { Logo } from "./Logo";
import { useSearch } from "@/components/search/SearchProvider";
import { useEnquiry } from "@/components/enquiry/EnquiryProvider";
import { SavedLink } from "./SavedLink";
import { ThemeToggle } from "./ThemeToggle";
import { useContact } from "@/components/site/ContactProvider";
import { telHref, whatsappLink } from "@/lib/contact";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { useFormsMode } from "@/components/forms/FormsConfig";

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

// Pages the original menu has no place for go under Services and More.
const listed = new Set([...investmentNav, ...mainNav].map((i) => i.href));
const moreServices = serviceNav.filter((i) => !listed.has(i.href));
const moreLinks = [...dealerNav, ...primaryNav.filter((i) => !listed.has(i.href))];
const mobileNav: NavItem[] = [
  { label: "Home", href: "/" },
  ...investmentNav,
  ...mainNav,
  ...moreServices,
  ...moreLinks,
  { label: "Sell A Car", href: "/sell" },
  { label: "Comments/Complaints", href: "/contact#message" },
  { label: "Saved vehicles", href: "/saved" },
];
const topLink = "flex shrink-0 items-center gap-1.5 whitespace-nowrap transition-colors hover:text-white";
const redButton =
  "h-10 shrink-0 items-center whitespace-nowrap rounded-md bg-brand-orange px-3 text-[0.8125rem] font-semibold text-ink transition-colors hover:bg-brand-orange-light sm:px-4";

// Signed-in members carry a readable marker cookie (no identity in it), so the header can say "Account" instead of "Log in".
const noSubscription = () => () => {};
const hasMarker = () => /(?:^|; )vz_in=1/.test(document.cookie);

export function Header() {
  const contact = useContact();
  const launched = useFormsMode() === "live";
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { open: openSearch } = useSearch();
  const { openEnquiry } = useEnquiry();
  const member = useSyncExternalStore(noSubscription, hasMarker, () => false);

  // Slides away while reading down the page and returns as soon as someone scrolls up.
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      if (Math.abs(y - last) < 8) return;
      setHidden(y > 160 && y > last);
      last = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the menu and show the header on navigation.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMenuOpen(false);
    setHidden(false);
  }

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const solid = scrolled || menuOpen;
  const enquire = () => {
    setMenuOpen(false);
    openEnquiry();
  };
  const accountLabel = member ? "Account" : "Login";

  return (
    <header
      onFocusCapture={() => setHidden(false)}
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-transform duration-300",
        hidden && !menuOpen && "-translate-y-full",
      )}
    >
      {/* Contact bar, as on the original site. Folds away once the page scrolls. */}
      <div
        className={cn(
          "on-photo overflow-hidden border-b border-white/10 bg-[#0e0b08] text-xs text-silver transition-all duration-300",
          solid ? "max-h-0 opacity-0" : "max-h-10 opacity-100",
        )}
      >
        <div className="container-luxe flex h-9 items-center gap-4 sm:gap-5">
          <a href={telHref(contact.phone)} className={topLink}>
            <Phone aria-hidden className="size-3.5" /> {contact.phone}
          </a>
          <a href={`mailto:${contact.email}`} className={cn(topLink, "max-sm:hidden")}>
            <Mail aria-hidden className="size-3.5" /> {contact.email}
          </a>
          <a href={whatsappLink(contact, "Hello Maridady Motors, I would like to make an enquiry.")} target="_blank" rel="noopener noreferrer" className={topLink}>
            <WhatsAppIcon className="size-3.5" /> WhatsApp
          </a>
          {contact.social.map((sn) => (
            <a key={sn.href} href={sn.href} target="_blank" rel="noopener noreferrer" className={cn(topLink, "max-lg:hidden")}>
              {sn.label}
            </a>
          ))}
          {!launched && <span className="ml-auto whitespace-nowrap text-mist max-xl:hidden">Concept redesign · Preview for {business.legalName}</span>}
        </div>
      </div>

      <div className={cn("border-b border-white/10 transition-colors duration-300", scrolled ? "bg-ink/95 backdrop-blur-xl" : "bg-ink")}>
        <div className="container-luxe flex h-16 items-center justify-between gap-3 lg:h-[4.5rem] lg:gap-6">
          <Link href="/" aria-label="Maridady Motors — home" className="shrink-0">
            <Logo compact />
          </Link>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={openSearch}
              aria-label="Search vehicles, articles and pages"
              aria-keyshortcuts="/ Control+K Meta+K"
              className="hidden size-11 place-items-center rounded-md text-silver transition-colors hover:bg-white/5 hover:text-white sm:grid"
            >
              <Search aria-hidden className="size-4" />
            </button>
            <span className="hidden sm:contents">
              <ThemeToggle />
              <SavedLink />
            </span>
            <Link href="/contact#message" className={cn(redButton, "hidden lg:flex")}>
              Comments/Complaints
            </Link>
            <Link href="/account" aria-current={isActive(pathname, "/account") ? "page" : undefined} className={cn(redButton, "flex")}>
              {accountLabel}
            </Link>
            <Link href="/sell" className={cn(redButton, "hidden sm:flex")}>
              Sell A Car
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              className="grid size-11 place-items-center rounded-md text-white transition-colors hover:bg-white/5 xl:hidden"
            >
              {menuOpen ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
            </button>
          </div>
        </div>

        <nav aria-label="Main" className="hidden border-t border-white/10 xl:block">
          <ul className="container-luxe flex h-11 items-center justify-center gap-0.5">
            <li>
              <NavLink href="/" active={pathname === "/"}>
                Home
              </NavLink>
            </li>
            <li>
              <NavMenu label="Investment" items={investmentNav} pathname={pathname} />
            </li>
            {mainNav.map((item) => (
              <li key={item.href}>
                <NavLink href={item.href} active={isActive(pathname, item.href)}>
                  {item.label}
                </NavLink>
              </li>
            ))}
            <li>
              <NavMenu label="Services" items={moreServices} pathname={pathname} />
            </li>
            <li>
              <NavMenu label="More" items={moreLinks} pathname={pathname} />
            </li>
          </ul>
        </nav>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="fixed inset-x-0 bottom-0 top-16 overflow-y-auto bg-ink lg:top-[4.5rem] xl:hidden"
          >
            <nav aria-label="Mobile" className="container-luxe flex min-h-full flex-col py-8">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  openSearch();
                }}
                className="mb-4 flex h-14 items-center gap-3 rounded-md border border-white/15 px-5 text-left text-silver"
              >
                <Search aria-hidden className="size-5" /> Search vehicles, articles…
              </button>
              <div className={cn("mb-6 grid gap-3", !member && "grid-cols-2")}>
                <Link
                  href="/account"
                  className="flex items-center justify-center rounded-md border border-white/20 px-5 py-3.5 text-sm font-semibold"
                >
                  {accountLabel}
                </Link>
                {!member && (
                  <Link
                    href="/account?tab=register"
                    className="flex items-center justify-center rounded-md border border-white/20 px-5 py-3.5 text-sm font-semibold"
                  >
                    Sign up
                  </Link>
                )}
              </div>
              <ul className="divide-y divide-white/10 border-y border-white/10">
                {mobileNav.map(
                  (item, i) => (
                    <motion.li
                      key={item.href}
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.04 * i, duration: 0.5 }}
                    >
                      <Link
                        href={item.href}
                        aria-current={isActive(pathname, item.href) ? "page" : undefined}
                        className={cn(
                          "flex items-center justify-between py-4 font-display text-3xl transition-colors",
                          isActive(pathname, item.href) ? "text-white" : "text-silver hover:text-white",
                        )}
                      >
                        {item.label}
                        <span aria-hidden className="text-xs font-sans text-mist">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                      </Link>
                    </motion.li>
                  ),
                )}
              </ul>
              <div className="mt-auto grid gap-3 pt-10 sm:grid-cols-2">
                <a
                  href={telHref(contact.phone)}
                  className="flex items-center justify-center gap-2 rounded-md border border-white/20 px-5 py-3.5 text-sm font-semibold"
                >
                  <Phone aria-hidden className="size-4" /> Call {contact.phone}
                </a>
                <button
                  type="button"
                  onClick={enquire}
                  className="flex items-center justify-center gap-2 rounded-md bg-brand-orange px-5 py-3.5 text-sm font-semibold text-ink"
                >
                  <MessageSquareText aria-hidden className="size-4" /> Enquire
                </button>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

/** A dropdown of related pages (Services, Dealers). Closes on Escape, an outside click, scrolling or navigation. */
function NavMenu({ label, items, pathname }: { label: string; items: NavItem[]; pathname: string }) {
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  const ref = useRef<HTMLDivElement>(null);
  const id = `${label.toLowerCase()}-menu`;
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const away = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && close();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("mousedown", away);
    window.addEventListener("keydown", esc);
    window.addEventListener("scroll", close, { passive: true });
    return () => {
      window.removeEventListener("mousedown", away);
      window.removeEventListener("keydown", esc);
      window.removeEventListener("scroll", close);
    };
  }, [open]);

  const active = items.some((d) => isActive(pathname, d.href));
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-[0.8125rem] font-medium transition-colors",
          active || open ? "text-white" : "text-silver hover:text-white",
        )}
      >
        {label}
        <ChevronDown aria-hidden className={cn("size-3.5 transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            id={id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.3 }}
            className="absolute left-1/2 top-full mt-3 w-80 -translate-x-1/2 rounded-lg border border-white/10 bg-charcoal/95 p-2 shadow-2xl shadow-black/50 backdrop-blur-xl"
          >
            <ul>
              {items.map((d) => (
                <li key={d.href}>
                  <Link href={d.href} className="block rounded-md px-4 py-3 transition-colors hover:bg-white/5">
                    <span className="block text-sm font-semibold text-white">{d.label}</span>
                    <span className="mt-0.5 block text-xs text-mist">{d.description}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function NavLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative whitespace-nowrap rounded-md px-3 py-2 text-[0.8125rem] font-medium transition-colors",
        active ? "text-white" : "text-silver hover:text-white",
      )}
    >
      {children}
      {active && (
        <motion.span layoutId="nav-underline" aria-hidden className="absolute inset-x-3 -bottom-0.5 h-px bg-brand-orange" />
      )}
    </Link>
  );
}

/**
 * Shown for a moment on pages whose address is only known at request time (e.g. the member listing editor),
 * where the full header needs the current path to highlight the active link.
 */
export function HeaderFallback() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-ink">
      <div className="on-photo h-9 bg-[#0e0b08]" />
      <div className="container-luxe flex h-16 items-center lg:h-[4.5rem]">
        <Link href="/" aria-label="Maridady Motors — home">
          <Logo compact />
        </Link>
      </div>
      <div className="hidden h-11 border-t border-white/10 xl:block" />
    </header>
  );
}
