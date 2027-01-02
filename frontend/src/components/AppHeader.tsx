import { NavLink } from "react-router-dom";
import { ChartColumn, LayoutGrid, LogOut, RotateCcw } from "lucide-react";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AddItemDialog } from "@/components/inventory/AddItemDialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";

const TABS = [
  { to: "/", label: "Items", icon: LayoutGrid },
  { to: "/dashboard", label: "Dashboard", icon: ChartColumn },
];

interface AppHeaderProps {
  onAdd: (formData: FormData) => Promise<unknown>;
  onResetDemo: () => void;
}

export function AppHeader({ onAdd, onResetDemo }: AppHeaderProps) {
  const { logout, user, isDemo } = useAuth();

  return (
    <header className="border-b bg-card shadow-card">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 gap-y-3 md:gap-x-8 px-4 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Logo />
          <span className="truncate font-display text-xl leading-tight text-foreground">Vaultivo</span>
        </div>
        {/* On phones the tabs get their own row below the logo and buttons. */}
        <nav aria-label="Main" className="order-last flex w-full gap-1 md:order-none md:w-auto">
          {TABS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) =>
                `flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors md:flex-none ${
                  isActive ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"
                }`
              }
            >
              <Icon className="h-4 w-4" aria-hidden="true" /> {label}
            </NavLink>
          ))}
        </nav>
        {/* On phones the buttons show icons only; their names stay for screen readers. */}
        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
          {isDemo ? (
            <Button variant="outline" size="sm" onClick={onResetDemo} className="gap-2" aria-label="Reset demo">
              <RotateCcw className="h-4 w-4" /><span className="hidden sm:inline">Reset demo</span>
            </Button>
          ) : (
            <span className="hidden max-w-48 truncate text-xs text-muted-foreground lg:inline">{user?.email}</span>
          )}
          <AddItemDialog onAdd={onAdd} />
          <ThemeToggle />
          <Button variant="ghost" size="icon" onClick={logout} title="Sign out" aria-label="Sign out" className="text-muted-foreground">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}
