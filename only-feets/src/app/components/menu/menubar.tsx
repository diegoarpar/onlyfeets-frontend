'use client'
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import "./menubar.css";

const LINKS = [
  { href: '/', label: 'Home' },
  { href: '/pages/videos', label: 'Videos' },
  { href: '/pages/colorfull', label: 'Colorfull' },
  { href: '/pages/nails', label: 'Nails' },
  { href: '/pages/interactions', label: 'Interactions' },
];

export default function MenuBar() {
    const [isOpen, setIsOpen] = useState(false)
    const pathname = usePathname()

    const toggleMenu = () => {
      setIsOpen(!isOpen)
    }

    const closeMenu = () => setIsOpen(false)

    return (
      <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
        <Link href="/" className="text-xl font-bold tracking-tight text-foreground">
          Only <span className="text-accent">Feets</span>
        </Link>

        {/* Desktop Menu */}
        <div className="hidden md:flex items-center gap-1">
          {LINKS.map((link) => {
            const active = pathname === link.href
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`nav-link ${active ? 'nav-link-active' : ''}`}
              >
                {link.label}
              </Link>
            )
          })}
        </div>

        {/* Mobile Menu Button */}
        <button
          className="md:hidden text-foreground p-2 -mr-2 rounded-lg hover:bg-surface transition-colors"
          onClick={toggleMenu}
          aria-label="Toggle menu"
        >
          {isOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile Menu */}
      <div className={`md:hidden overflow-hidden transition-[max-height] duration-300 ease-in-out ${isOpen ? 'max-h-96' : 'max-h-0'}`}>
        <div className="px-4 pb-4 flex flex-col gap-1 border-t border-border pt-2">
          {LINKS.map((link) => {
            const active = pathname === link.href
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={closeMenu}
                className={`nav-link-mobile ${active ? 'nav-link-mobile-active' : ''}`}
              >
                {link.label}
              </Link>
            )
          })}
        </div>
      </div>
    </nav>
    )
  }
