import {
  CalendarDays,
  FolderLock,
  Home,
  LogOut,
  Shield,
  Swords,
  Trophy,
  User as UserIcon,
} from "lucide-react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { BackgroundMusic } from "./BackgroundMusic";

const NAV_ITEMS = [
  { to: "/", label: "Home", mobileLabel: "Home", icon: Home, end: true },
  { to: "/classifica", label: "Classifica", mobileLabel: "Classifica", icon: Trophy },
  { to: "/calendario", label: "Calendario", mobileLabel: "Calendario", icon: CalendarDays },
  { to: "/archivio-deck", label: "Archivio Deck", mobileLabel: "Archivio", icon: FolderLock },
  { to: "/lifepoints", label: "Life Points", mobileLabel: "LP", icon: Swords },
  { to: "/profilo", label: "Profilo", mobileLabel: "Profilo", icon: UserIcon },
];

export function Layout() {
  const { user, player, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <div className="min-h-screen bg-background pb-20 text-foreground md:pb-12">
      <header className="sticky top-0 z-40 border-b border-red-200/80 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-lg bg-primary font-heading text-sm font-black tracking-tight text-white shadow-sm">
              LGR
            </span>
            <span className="leading-tight">
              <span className="block font-heading text-base font-extrabold tracking-tight text-zinc-900">
                Lega Goat Rimini
              </span>
              <span className="block text-[11px] font-semibold uppercase tracking-[0.15em] text-primary">
                Goat Format
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Navigazione principale">
            {NAV_ITEMS.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
                    isActive
                      ? "bg-primary text-white shadow-xs"
                      : "text-zinc-600 hover:bg-red-50 hover:text-zinc-900"
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/admin"
              title="Area admin"
              aria-label="Area admin"
              className="grid size-9 place-items-center rounded-full border border-border bg-white text-zinc-600 transition hover:border-red-300 hover:bg-red-50 hover:text-primary"
            >
              <Shield className="size-4" />
            </Link>

            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/profilo"
                  className="hidden items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-900 transition hover:bg-red-100 sm:inline-flex"
                >
                  <span className="size-2 rounded-full bg-primary" />
                  {player?.nickname || user.email.split("@")[0]}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Esci"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:border-red-300 hover:text-primary"
                >
                  <LogOut className="size-3.5" />
                  <span className="hidden sm:inline">Esci</span>
                </button>
              </div>
            ) : (
              <Link
                to="/sign-in"
                className="inline-flex items-center rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-white shadow-xs transition hover:bg-red-700"
              >
                Accedi
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 md:pt-8">
        <Outlet />
      </main>

      <BackgroundMusic />

      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-red-100 bg-white/95 backdrop-blur-xl md:hidden"
        aria-label="Navigazione mobile"
      >
        {NAV_ITEMS.map(({ to, mobileLabel, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold transition ${
                isActive ? "text-primary" : "text-zinc-500"
              }`
            }
          >
            <Icon className="size-4" />
            <span>{mobileLabel}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
