import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, Eye, EyeOff } from "lucide-react";

const MIN_PASSWORD_LENGTH = 8;

const Login = () => {
  const [mode, setMode] = useState<"signin" | "register">("signin");
  const [submitting, setSubmitting] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const { login, register, enterDemo } = useAuth();
  const isRegister = mode === "register";
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (isRegister && password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
      return;
    }

    setSubmitting(true);
    const authError = isRegister ? await register(email, password) : await login(email, password);
    setSubmitting(false);
    if (authError) {
      setError(authError);
    } else {
      navigate("/", { replace: true });
    }
  };

  const switchMode = () => {
    setMode(isRegister ? "signin" : "register");
    setError("");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <Card className="w-full max-w-sm shadow-elevated">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <Package className="h-6 w-6 text-primary" />
          </div>
          <CardTitle className="font-display text-2xl">My Inventory</CardTitle>
          <CardDescription>
            {isRegister ? "Create an account to start your inventory" : "Sign in to manage your items"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  minLength={isRegister ? MIN_PASSWORD_LENGTH : undefined}
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {isRegister && (
                <p className="text-xs text-muted-foreground">At least {MIN_PASSWORD_LENGTH} characters.</p>
              )}
            </div>
            {error && (
              <p className="text-sm text-destructive">{error}</p>
            )}
            <Button type="submit" className="w-full" disabled={submitting}>
              {isRegister ? "Create account" : "Sign in"}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              {isRegister ? "Already have an account?" : "New here?"}{" "}
              <button type="button" onClick={switchMode} className="font-medium text-primary underline-offset-4 hover:underline">
                {isRegister ? "Sign in" : "Create an account"}
              </button>
            </p>
            <div className="relative py-1" aria-hidden="true">
              <div className="absolute inset-x-0 top-1/2 border-t" />
              <span className="relative mx-auto block w-fit bg-card px-3 text-xs text-muted-foreground">or</span>
            </div>
            <Button type="button" variant="outline" className="w-full" onClick={() => { enterDemo(); navigate("/", { replace: true }); }}>
              Try the demo
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;
