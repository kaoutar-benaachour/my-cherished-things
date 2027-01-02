import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Follows the device's setting until it is used; the choice is then remembered in this browser. */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const next = resolvedTheme === "dark" ? "light" : "dark";
  const label = `Switch to ${next} mode`;

  return (
    <Button variant="ghost" size="icon" onClick={() => setTheme(next)} title={label} aria-label={label} className={`text-muted-foreground ${className}`}>
      {next === "light" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}
