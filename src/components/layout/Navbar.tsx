import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  ChevronDown,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import {
  fetchUnreadCount,
  subscribeToNotifications,
} from '../../services/notificationsService';
import { Button } from '../ui/Button';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Browse Lost', to: '/lost' },
  { label: 'Browse Found', to: '/found' },
  { label: 'How It Works', to: '/how-it-works' },
  { label: 'About', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

function getDashboardPath(role?: string | null): string {
  switch (role?.toLowerCase()) {
    case 'admin':
      return '/admin';
    case 'staff':
      return '/staff';
    default:
      return '/dashboard';
  }
}

export function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }

    let active = true;
    fetchUnreadCount(user.id)
      .then((count) => {
        if (active) setUnreadCount(count);
      })
      .catch(() => {
        // Ignore unread count fetch errors in navbar
      });

    const unsubscribe = subscribeToNotifications(user.id, () => {
      setUnreadCount((prev) => prev + 1);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [user]);

  const dashboardPath = getDashboardPath(profile?.role);
  const displayName =
    profile?.full_name || user?.email?.split('@')[0] || 'Campus Member';
  const roleLabel = profile?.role
    ? profile.role.charAt(0).toUpperCase() + profile.role.slice(1)
    : 'Student';

  const handleSignOut = async () => {
    setUserMenuOpen(false);
    setMobileOpen(false);
    await signOut();
    navigate('/');
  };

  return (
    <header className="glass-surface sticky top-0 z-40 border-b border-slate-200/80 dark:border-[#1E3A5F]/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link
          to="/"
          className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded-lg"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0A192F] to-[#1E3A5F] text-white shadow-sm dark:from-[#3B82F6] dark:to-[#1E3A5F]">
            <Compass className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-display text-base font-bold tracking-tight text-[#0A192F] dark:text-white leading-none">
              Find It <span className="text-[#3B82F6] dark:text-[#60A5FA]">Campus</span>
            </span>
            <span className="hidden text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 sm:block mt-0.5">
              Campus Operations
            </span>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#DBEAFE]/70 text-[#0A192F] dark:bg-[#1E3A5F] dark:text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0A192F] dark:text-slate-300 dark:hover:bg-[#112240] dark:hover:text-white'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white/80 text-slate-600 transition-colors hover:border-[#3B82F6]/40 hover:text-[#0A192F] dark:border-[#1E3A5F] dark:bg-[#112240] dark:text-slate-300 dark:hover:text-white"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {user ? (
            <>
              <Link
                to="/notifications"
                aria-label={
                  unreadCount > 0
                    ? `Notifications (${unreadCount} unread)`
                    : 'Notifications'
                }
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white/80 text-slate-600 transition-colors hover:border-[#3B82F6]/40 hover:text-[#0A192F] dark:border-[#1E3A5F] dark:bg-[#112240] dark:text-slate-300 dark:hover:text-white"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#3B82F6] px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-[#112240]">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Link>

              <Link to={dashboardPath} className="hidden sm:inline-flex">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<LayoutDashboard className="h-3.5 w-3.5" />}
                >
                  Dashboard
                </Button>
              </Link>

              {/* User Dropdown */}
              <div className="relative hidden md:block">
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  aria-expanded={userMenuOpen}
                  aria-haspopup="menu"
                  className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-2.5 py-1.5 text-left transition-colors hover:border-[#3B82F6]/40 dark:border-[#1E3A5F] dark:bg-[#112240]"
                >
                  <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#0A192F] text-xs font-semibold text-white dark:bg-[#3B82F6]">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                  <span className="max-w-[110px] truncate text-xs font-medium text-[#0A192F] dark:text-slate-100">
                    {displayName}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </button>

                <AnimatePresence>
                  {userMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 4, scale: 0.97 }}
                      transition={{ duration: 0.15 }}
                      role="menu"
                      className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xl dark:border-[#1E3A5F] dark:bg-[#112240]"
                    >
                      <div className="border-b border-slate-100 px-3 py-2 dark:border-[#1E3A5F]">
                        <p className="truncate text-sm font-semibold text-[#0A192F] dark:text-white">
                          {displayName}
                        </p>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                          {roleLabel} Portal
                        </p>
                      </div>
                      <Link
                        to={dashboardPath}
                        onClick={() => setUserMenuOpen(false)}
                        role="menuitem"
                        className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#1E3A5F]"
                      >
                        <LayoutDashboard className="h-4 w-4 text-[#3B82F6] dark:text-[#60A5FA]" />
                        Dashboard
                      </Link>
                      <Link
                        to="/profile"
                        onClick={() => setUserMenuOpen(false)}
                        role="menuitem"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#1E3A5F]"
                      >
                        <UserIcon className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                        Profile & Settings
                      </Link>
                      <button
                        type="button"
                        onClick={handleSignOut}
                        role="menuitem"
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Log In
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">
                  Register
                </Button>
              </Link>
            </div>
          )}

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-700 lg:hidden dark:border-[#1E3A5F] dark:bg-[#112240] dark:text-slate-200"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden border-t border-slate-200/80 bg-white lg:hidden dark:border-[#1E3A5F] dark:bg-[#0A192F]"
          >
            <nav className="flex flex-col gap-1 px-4 py-4" aria-label="Mobile navigation">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#DBEAFE]/70 text-[#0A192F] dark:bg-[#1E3A5F] dark:text-white'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#112240]'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}

              <div className="mt-3 border-t border-slate-100 pt-3 dark:border-[#1E3A5F]">
                {user ? (
                  <div className="flex flex-col gap-2">
                    <Link to={dashboardPath} onClick={() => setMobileOpen(false)}>
                      <Button
                        variant="secondary"
                        fullWidth
                        leftIcon={<LayoutDashboard className="h-4 w-4" />}
                      >
                        Go to {roleLabel} Dashboard
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      fullWidth
                      onClick={handleSignOut}
                      leftIcon={<LogOut className="h-4 w-4" />}
                    >
                      Sign Out
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <Link to="/login" onClick={() => setMobileOpen(false)}>
                      <Button variant="outline" fullWidth>
                        Log In
                      </Button>
                    </Link>
                    <Link to="/register" onClick={() => setMobileOpen(false)}>
                      <Button variant="primary" fullWidth>
                        Register
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
