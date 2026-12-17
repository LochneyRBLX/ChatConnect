import { useEffect, useState } from "react";
import { Paintbrush } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function hexToHsl(hex: string) {
  const value = hex.replace("#", "");
  const r = parseInt(value.slice(0, 2), 16) / 255;
  const g = parseInt(value.slice(2, 4), 16) / 255;
  const b = parseInt(value.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let saturation = 0;
  if (max !== min) {
    const d = max - min;
    saturation = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return Math.round(h * 360) + " " + Math.round(saturation * 100) + "% " + Math.round(l * 100) + "%";
}

export default function ThemeSelector() {
  const [customAccent, setCustomAccent] = useState("#337ab7");
  const [density, setDensity] = useState<"compact" | "comfortable">("comfortable");
  const [corners, setCorners] = useState<"square" | "soft">("square");

  useEffect(() => {
    const root = document.documentElement;
    const accent = localStorage.getItem("chatconnect-custom-accent");
    const savedDensity = localStorage.getItem("chatconnect-density");
    const savedCorners = localStorage.getItem("chatconnect-corners");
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
    localStorage.setItem("chatconnect-custom-accent", value);
    document.documentElement.style.setProperty("--primary", hexToHsl(value));
    document.documentElement.style.setProperty("--ring", hexToHsl(value));
  };

  const applyDensity = (value: "compact" | "comfortable") => {
    setDensity(value);
    document.documentElement.dataset.density = value;
    localStorage.setItem("chatconnect-density", value);
  };

  const applyCorners = (value: "square" | "soft") => {
    setCorners(value);
    document.documentElement.dataset.corners = value;
    localStorage.setItem("chatconnect-corners", value);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label="Appearance settings">
          <Paintbrush className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 space-y-4 p-3">
        <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Appearance</p>
        <label className="flex items-center justify-between gap-3 text-sm font-medium">
          Custom accent color
          <input aria-label="Custom accent color" type="color" value={customAccent} onChange={(event) => applyAccent(event.target.value)} className="h-8 w-12 cursor-pointer border-0 bg-transparent p-0" />
        </label>
        <div className="space-y-1">
          <p className="text-xs font-medium">Layout density</p>
          <div className="grid grid-cols-2 gap-1">
            <Button type="button" size="sm" variant={density === "compact" ? "default" : "outline"} onClick={() => applyDensity("compact")}>Compact</Button>
            <Button type="button" size="sm" variant={density === "comfortable" ? "default" : "outline"} onClick={() => applyDensity("comfortable")}>Comfortable</Button>
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-xs font-medium">Corner style</p>
          <div className="grid grid-cols-2 gap-1">
            <Button type="button" size="sm" variant={corners === "square" ? "default" : "outline"} onClick={() => applyCorners("square")}>Square</Button>
            <Button type="button" size="sm" variant={corners === "soft" ? "default" : "outline"} onClick={() => applyCorners("soft")}>Soft</Button>
          </div>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
