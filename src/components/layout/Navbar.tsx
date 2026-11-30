import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Search, Network, Moon, Sun, LogOut, CheckCircle } from "lucide-react";
import { useApp } from "../../lib/AppContext";

export const Navbar: React.FC = () => {
  const { settings, isAdmin, logout } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  // Dark/Light toggle
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem("theme");
    if (saved) return saved === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  React.useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [isDark]);

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand/Title */}
          <div className="flex items-center gap-6 min-w-0">
            <Link to="/" className="flex items-center gap-2 sm:gap-3 min-w-0">
              <div className="w-8 h-8 shrink-0 bg-indigo-500 rounded-lg flex items-center justify-center text-white font-bold text-xs select-none shadow-sm">
                VB
              </div>
              <span className="truncate text-lg sm:text-xl font-semibold font-sans tracking-tight text-zinc-800 dark:text-white">
                {settings.title || "Vaibhav's Brain"}
              </span>
            </Link>
            
            {/* Minimal section links for quick access */}
            <span className="hidden md:inline text-xs font-mono text-zinc-500 dark:text-zinc-400">
              {settings.tagline || "Vaibhav's Brain"}
            </span>
          </div>

          {/* Right Header Navigation Panel */}
          <div className="flex items-center gap-1 sm:gap-4 shrink-0">
            {/* Search */}
            <Link
              to="/search"
              aria-label="Search"
              className={`p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors ${
                location.pathname === "/search" ? "text-indigo-500" : "text-zinc-600 dark:text-zinc-400"
              }`}
            >
              <Search className="h-5 w-5" />
            </Link>

            {/* Mind Map / Graph */}
            <Link
              to="/graph"
              aria-label="Mind Map Graph"
              className={`p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors ${
                location.pathname === "/graph" ? "text-indigo-500" : "text-zinc-600 dark:text-zinc-400"
              }`}
            >
              <Network className="h-5 w-5" />
            </Link>

            {/* Dark Mode Theme Control */}
            <button
              onClick={() => setIsDark(!isDark)}
              aria-label="Toggle Theme"
              className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors text-zinc-600 dark:text-zinc-400"
            >
              {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>

            {/* Admin trigger & state */}
            {isAdmin && (
              <div className="flex items-center gap-2">
                <Link
                  to="/admin"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 text-xs font-semibold hover:opacity-90 border border-indigo-100 dark:border-indigo-900"
                >
                  <CheckCircle className="h-3 w-3" />
                  Admin Active
                </Link>
                <button
                  onClick={async () => {
                    await logout();
                    navigate("/");
                  }}
                  aria-label="Sign out of Admin Dashboard"
                  className="p-2 rounded-lg text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all"
                >
                  <LogOut className="h-5 w-5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
    </>
  );
};
