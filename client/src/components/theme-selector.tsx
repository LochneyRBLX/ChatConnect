import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Check, Paintbrush } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { THEME_OPTIONS, ThemeOption } from "@shared/schema";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const themeColors: Record<ThemeOption, string> = {
  default: "bg-blue-600",
  dark: "bg-gray-900",
  light: "bg-gray-100",
  classic: "bg-blue-600",
  blue: "bg-blue-500",
  indigo: "bg-indigo-500",
  violet: "bg-violet-500",
  plum: "bg-fuchsia-700",
  pink: "bg-pink-500",
  rose: "bg-rose-500",
  crimson: "bg-red-700",
  orange: "bg-orange-500",
  amber: "bg-amber-500",
  gold: "bg-yellow-500",
  lime: "bg-lime-500",
  green: "bg-green-600",
  emerald: "bg-emerald-500",
  teal: "bg-teal-500",
  cyan: "bg-cyan-500",
  sky: "bg-sky-500",
  slate: "bg-slate-500",
  graphite: "bg-gray-600",
  midnight: "bg-indigo-950",
};

const themeLabels: Record<ThemeOption, string> = {
  default: "Default",
  dark: "Dark neutral",
  light: "Light neutral",
  classic: "Classic",
  blue: "Blue",
  indigo: "Indigo",
  violet: "Violet",
  plum: "Plum",
  pink: "Pink",
  rose: "Rose",
  crimson: "Crimson",
  orange: "Orange",
  amber: "Amber",
  gold: "Gold",
  lime: "Lime",
  green: "Green",
  emerald: "Emerald",
  teal: "Teal",
  cyan: "Cyan",
  sky: "Sky",
  slate: "Slate",
  graphite: "Graphite",
  midnight: "Midnight",
};

export default function ThemeSelector() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [theme, setTheme] = useState<ThemeOption>((user?.theme as ThemeOption) || THEME_OPTIONS.CLASSIC);
  const [customAccent, setCustomAccent] = useState("#337ab7");
  const [density, setDensity] = useState<"compact" | "comfortable">("comfortable");
  const [corners, setCorners] = useState<"square" | "soft">("square");
  const hexToHsl = (hex: string) => {
    const value = hex.replace("#", "");
    const r = parseInt(value.slice(0, 2), 16) / 255, g = parseInt(value.slice(2, 4), 16) / 255, b = parseInt(value.slice(4, 6), 16) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
    let h = 0, s = 0;
    if (max !== min) {
      const d = max - min;
      s = l > .5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    return Math.round(h * 360) + " " + Math.round(s * 100) + "% " + Math.round(l * 100) + "%";
  };
  useEffect(() => {
    const root = document.documentElement;
    const accent = window.localStorage.getItem("chatconnect-custom-accent");
    const savedDensity = window.localStorage.getItem("chatconnect-density");
    const savedCorners = window.localStorage.getItem("chatconnect-corners");
    if (accent && /^#[0-9a-fA-F]{6}$/.test(accent)) {
      setCustomAccent(accent);
      root.style.setProperty("--primary", hexToHsl(accent));
      root.style.setProperty("--ring", hexToHsl(accent));
    }
    if (savedDensity === "compact" || savedDensity === "comfortable") setDensity(savedDensity);
    if (savedCorners === "square" || savedCorners === "soft") setCorners(savedCorners);
    root.dataset.density = savedDensity || "comfortable";
    root.dataset.corners = savedCorners || "square";
  }, []);
  const applyAccent = (value: string) => {
    setCustomAccent(value);
    window.localStorage.setItem("chatconnect-custom-accent", value);
    document.documentElement.style.setProperty("--primary", hexToHsl(value));
    document.documentElement.style.setProperty("--ring", hexToHsl(value));
  };
  const applyDensity = (value: "compact" | "comfortable") => {
    setDensity(value);
    document.documentElement.dataset.density = value;
    window.localStorage.setItem("chatconnect-density", value);
  };
  const applyCorners = (value: "square" | "soft") => {
    setCorners(value);
    document.documentElement.dataset.corners = value;
    window.localStorage.setItem("chatconnect-corners", value);
  };

  // Keep the picker in sync with the saved account preference.
  useEffect(() => {
    if (user?.theme && Object.values(THEME_OPTIONS).includes(user.theme as ThemeOption)) {
      setTheme(user.theme as ThemeOption);
    }
  }, [user?.theme]);

  // Apply theme globally so it remains active while navigating.
  useEffect(() => {
    if (!theme) return;
    
    // Remove all theme classes
    document.documentElement.classList.remove(
      ...Object.values(THEME_OPTIONS).map((option) => `theme-${option}`)
    );
    
    // Add the selected theme class
    document.documentElement.classList.add(`theme-${theme}`);
  }, [theme]);

  const updateThemeMutation = useMutation({
    mutationFn: async (newTheme: ThemeOption) => {
      const res = await apiRequest("PATCH", "/api/user/theme", { theme: newTheme });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      toast({
        title: "Theme updated",
        description: "Your theme preference has been saved.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update theme",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleThemeChange = (value: string) => {
    const newTheme = value as ThemeOption;
    setTheme(newTheme);
    updateThemeMutation.mutate(newTheme);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" className="h-8 w-8">
          <Paintbrush className="h-4 w-4" />
          <span className="sr-only">Change theme</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-[80vh] w-64 overflow-y-auto">
        <div className="space-y-3 border-b p-3">
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Appearance</p>
          <label className="flex items-center justify-between gap-3 text-sm font-medium">
            Custom accent
            <input aria-label="Custom accent color" type="color" value={customAccent} onChange={(event) => applyAccent(event.target.value)} className="h-8 w-12 cursor-pointer border-0 bg-transparent p-0" />
          </label>
          <div className="space-y-1">
            <p className="text-xs font-medium">Layout density</p>
            <div className="grid grid-cols-2 gap-1">
              <Button type="button" size="sm" variant={density === "compact" ? "default" : "outline"} className="h-7 rounded-sm text-xs" onClick={() => applyDensity("compact")}>Compact</Button>
              <Button type="button" size="sm" variant={density === "comfortable" ? "default" : "outline"} className="h-7 rounded-sm text-xs" onClick={() => applyDensity("comfortable")}>Comfortable</Button>
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-medium">Corner style</p>
            <div className="grid grid-cols-2 gap-1">
              <Button type="button" size="sm" variant={corners === "square" ? "default" : "outline"} className="h-7 rounded-sm text-xs" onClick={() => applyCorners("square")}>Square</Button>
              <Button type="button" size="sm" variant={corners === "soft" ? "default" : "outline"} className="h-7 rounded-sm text-xs" onClick={() => applyCorners("soft")}>Soft</Button>
            </div>
          </div>
        </div>
        <div className="px-3 pb-1 pt-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Theme presets</div>
        <DropdownMenuRadioGroup value={theme} onValueChange={handleThemeChange}>
          {Object.entries(THEME_OPTIONS).map(([key, value]) => (
            <DropdownMenuRadioItem key={value} value={value} className="flex items-center gap-2">
              <span className={`h-4 w-4 rounded-full ${themeColors[value as ThemeOption]}`} />
              <span>{themeLabels[value as ThemeOption]}</span>
              {theme === value && <Check className="h-4 w-4 ml-auto" />}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}