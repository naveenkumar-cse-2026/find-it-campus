import { Link } from 'react-router-dom';
import { Compass, Mail, MapPin, ShieldCheck } from 'lucide-react';

const CURRENT_YEAR = new Date().getFullYear();

export function Footer() {

  return (
    <footer className="border-t border-slate-200/80 bg-[#0A192F] text-slate-300 dark:border-[#1E3A5F] dark:bg-[#061020]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#3B82F6] text-white">
                <Compass className="h-5 w-5" />
              </div>
              <span className="font-display text-lg font-bold tracking-tight text-white">
                Find It <span className="text-[#60A5FA]">Campus</span>
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-slate-400">
              One Campus. One Platform. Every Lost Item Found. Official lost &amp; found
              operations system built for campus safety, transparency, and rapid recovery.
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4 text-[#60A5FA]" />
              <span>Verified Campus Identity &amp; Chain-of-Custody</span>
            </div>
          </div>

          {/* Platform Links */}
          <div>
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-white">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/lost" className="text-slate-400 transition-colors hover:text-white">
                  Browse Lost Items
                </Link>
              </li>
              <li>
                <Link to="/found" className="text-slate-400 transition-colors hover:text-white">
                  Browse Found Items
                </Link>
              </li>
              <li>
                <Link
                  to="/how-it-works"
                  className="text-slate-400 transition-colors hover:text-white"
                >
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-slate-400 transition-colors hover:text-white">
                  About Find It Campus
                </Link>
              </li>
            </ul>
          </div>

          {/* Portal Logins */}
          <div>
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-white">
              Campus Portals
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/login" className="text-slate-400 transition-colors hover:text-white">
                  Student Portal Login
                </Link>
              </li>
              <li>
                <Link
                  to="/staff/login"
                  className="text-slate-400 transition-colors hover:text-white"
                >
                  Campus Staff Desk Login
                </Link>
              </li>
              <li>
                <Link
                  to="/admin/login"
                  className="text-slate-400 transition-colors hover:text-white"
                >
                  Administrator Console
                </Link>
              </li>
              <li>
                <Link to="/register" className="text-slate-400 transition-colors hover:text-white">
                  Create Campus Account
                </Link>
              </li>
            </ul>
          </div>

          {/* Support & Legal */}
          <div>
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-white">
              Support &amp; Trust
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/contact" className="text-slate-400 transition-colors hover:text-white">
                  Contact &amp; Help Desk
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="text-slate-400 transition-colors hover:text-white">
                  Privacy Policy
                </Link>
              </li>
              <li className="flex items-center gap-2 pt-1 text-xs text-slate-400">
                <MapPin className="h-3.5 w-3.5 text-[#60A5FA] shrink-0" />
                <span>Student Union Building, Room 104</span>
              </li>
              <li className="flex items-center gap-2 text-xs text-slate-400">
                <Mail className="h-3.5 w-3.5 text-[#60A5FA] shrink-0" />
                <span>support@finditcampus.edu</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[#1E3A5F] pt-8 text-xs text-slate-400 sm:flex-row">
          <p>&copy; {CURRENT_YEAR} Find It Campus. All rights reserved.</p>
          <p>Campus Operations &amp; Recovery Infrastructure</p>
        </div>
      </div>
    </footer>
  );
}
