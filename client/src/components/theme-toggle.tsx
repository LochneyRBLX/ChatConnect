import { useEffect, useState } from "react";
import ThemeSelector from "@/components/theme-selector";
import { Button } from "@/components/ui/button";
import { Sun, Moon } from "lucide-react";
import { Link } from "wouter";

export default function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("chatconnect-theme");
    const initialDark = savedTheme === "dark";
    setIsDark(initialDark);
    document.documentElement.classList.toggle("dark", initialDark);
    document.documentElement.style.colorScheme = initialDark ? "dark" : "light";
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.style.colorScheme = isDark ? "dark" : "light";
  }, [isDark]);

  function toggleTheme() {
    const nextTheme = !isDark;
    localStorage.setItem("chatconnect-theme", nextTheme ? "dark" : "light");
    setIsDark(nextTheme);
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-8 w-8"
      type="button"
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      onClick={toggleTheme}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      <span className="sr-only">Toggle theme</span>
    </Button>
  );
}

interface SiteHeaderProps {
  userName?: string;
  onLogout?: () => void;
}

export function SiteHeader({ userName, onLogout }: SiteHeaderProps) {
  return (
    <header className="site-topbar sticky top-0 z-40 flex min-h-11 shrink-0 flex-wrap items-center justify-between gap-2 px-3 py-1 text-white shadow-sm sm:flex-nowrap sm:gap-3 sm:px-5">
      <div className="flex min-w-0 flex-wrap items-center gap-3 sm:flex-nowrap sm:gap-5">
        <Link href="/" className="shrink-0 text-base font-black tracking-tight sm:text-lg">CHATCONNECT</Link>
        <nav className="flex min-w-0 flex-wrap items-center gap-2 text-[10px] font-bold sm:gap-4 sm:text-xs">
          <Link href="/" className="site-nav-link">HOME</Link>
          <Link href="/friends" className="site-nav-link">FRIENDS</Link>
          <Link href="/profile" className="site-nav-link">PROFILE</Link>
          <Link href="/#recent-messages" className="site-nav-link">MESSAGES</Link>
        </nav>
      </div>
      <div className="flex shrink-0 items-center gap-1.5 text-xs">
        {userName && <span className="hidden lg:inline">Welcome, {userName}</span>}
        <ThemeToggle />
        <ThemeSelector />
        {onLogout && <button onClick={onLogout} className="border border-white/50 bg-white/10 px-2 py-1 font-bold hover:bg-white/20 sm:px-3">Sign Out</button>}
      </div>
    </header>
  );
}
