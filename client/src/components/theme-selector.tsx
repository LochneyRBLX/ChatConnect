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
  const [theme, setTheme] = useState<ThemeOption>((user?.theme as ThemeOption) || THEME_OPTIONS.DEFAULT);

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
      <DropdownMenuContent align="end">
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