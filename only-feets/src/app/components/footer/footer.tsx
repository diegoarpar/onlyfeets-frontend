import Link from "next/link";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/pages/videos", label: "Videos" },
  { href: "/pages/colorfull", label: "Colorfull" },
  { href: "/pages/nails", label: "Nails" },
  { href: "/pages/interactions", label: "Interactions" },
];

export default function Footer() {
  return (
    <footer className="border-t border-border bg-surface/40">
      <div className="max-w-7xl mx-auto px-4 py-10 flex flex-col md:flex-row items-center justify-between gap-6">
        <Link href="/" className="text-lg font-bold tracking-tight text-foreground">
          Only <span className="text-accent">Feets</span>
        </Link>

        <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-accent transition-colors">
              {link.label}
            </Link>
          ))}
        </nav>

        <p className="text-xs text-muted">
          &copy; {new Date().getFullYear()} Only Feets. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
