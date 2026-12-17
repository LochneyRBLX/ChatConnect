import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Sun, Moon } from "lucide-react";
import { Link } from "wouter";
import ThemeSelector from "@/components/theme-selector";

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <Button 
      variant="ghost" 
      size="icon" 
      className="h-8 w-8"
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
    >
      <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
      <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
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
