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

// Theme color map
const themeColors: Record<ThemeOption, string> = {
  default: "bg-gradient-to-r from-purple-500 to-indigo-500",
  dark: "bg-gray-900",
  light: "bg-gray-50",
  blue: "bg-blue-500",
  purple: "bg-purple-500",
  green: "bg-green-500",
  orange: "bg-orange-500",
  red: "bg-red-500",
};

export default function ThemeSelector() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [theme, setTheme] = useState<ThemeOption>((user?.theme as ThemeOption) || THEME_OPTIONS.DEFAULT);

  // Apply theme to the document
  useEffect(() => {
    if (!theme) return;
    
    // Remove all theme classes
    document.documentElement.classList.remove(
      "theme-default", 
      "theme-dark", 
      "theme-light", 
      "theme-blue", 
      "theme-purple", 
      "theme-green", 
      "theme-orange", 
      "theme-red"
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
              <span className="capitalize">{value}</span>
              {theme === value && <Check className="h-4 w-4 ml-auto" />}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}