import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";
import { zodResolver } from "@hookform/resolvers/zod";
import { MessageSquareText } from "lucide-react";
import { useForm } from "react-hook-form";
import { useLocation } from "wouter";
import { z } from "zod";
import { useEffect } from "react";
import { insertUserSchema } from "@shared/schema";


// Login form schema
const loginSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

// Registration form schema
const registerSchema = insertUserSchema.extend({
  displayName: z.string().min(2, "Display name is too short"),
});

type LoginFormData = z.infer<typeof loginSchema>;
type RegisterFormData = z.infer<typeof registerSchema>;

export default function AuthPage() {
  const { user, loginMutation, registerMutation } = useAuth();
  const [, navigate] = useLocation();

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      navigate("/");
    }
  }, [user, navigate]);

  // Login form
  const loginForm = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  // Register form
  const registerForm = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: "",
      displayName: "",
      password: "",
    },
  });

  const onLoginSubmit = (data: LoginFormData) => {
    loginMutation.mutate(data);
  };

  const onRegisterSubmit = (data: RegisterFormData) => {
    registerMutation.mutate(data);
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row overflow-auto bg-[#e7e7e7] text-[#333] dark:bg-[#17191d] dark:text-[#ddd]">
      {/* Hero section */}
      <div className="w-full md:w-1/2 border-b border-[#b7c9d8] bg-[#dceaf5] p-8 flex items-center justify-center min-h-screen dark:border-[#343b44] dark:bg-[#26394a]">
        <div className="max-w-md mx-auto text-center py-8">
          <div className="mb-6 inline-block border border-[#9bb8cf] bg-white p-4 text-[#286090] dark:border-[#43566a] dark:bg-[#22262d] dark:text-[#b9d8f2]">
            <MessageSquareText className="h-12 w-12" />
          </div>
          <h1 className="text-3xl font-black mb-4 text-[#245780] dark:text-[#b9d8f2]">ChatConnect</h1>
          <p className="text-xl mb-6">
            Connect with friends and colleagues in private chatrooms. Create your own room or join existing ones with invite codes.
          </p>
          <div className="space-y-4 text-left border border-[#b7c9d8] bg-white p-5 dark:border-[#43566a] dark:bg-[#22262d]">
            <h3 className="text-lg font-medium">Features:</h3>
            <ul className="space-y-2">
              <li className="flex items-center gap-2">
                <span className="h-5 w-5 rounded-full bg-primary/20 flex items-center justify-center text-sm">✓</span>
                <span>Create custom chatrooms</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-5 w-5 rounded-full bg-primary/20 flex items-center justify-center text-sm">✓</span>
                <span>Join with invite links or codes</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-5 w-5 rounded-full bg-primary/20 flex items-center justify-center text-sm">✓</span>
                <span>Real-time messaging</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="h-5 w-5 rounded-full bg-primary/20 flex items-center justify-center text-sm">✓</span>
                <span>See who's active in the room</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Auth forms */}
      <div className="w-full md:w-1/2 p-8 flex flex-col items-center justify-center relative min-h-screen bg-[#e7e7e7] dark:bg-[#17191d]">
        <Card className="w-full max-w-md rounded-none border border-[#b7c9d8] bg-white shadow-sm dark:border-[#343b44] dark:bg-[#22262d]">
          <CardHeader className="space-y-1">
            <CardTitle className="text-xl font-bold text-center text-[#245780] dark:text-[#b9d8f2]">Welcome to ChillZone</CardTitle>
            <CardDescription className="text-center">
              Sign in or create an account to get started
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="login" className="w-full rounded-sm bg-[#337ab7] font-bold text-white hover:bg-[#286090]">
              <TabsList className="grid w-full grid-cols-2 mb-6 rounded-none bg-[#eee] dark:bg-[#30343b]">
                <TabsTrigger value="login">Login</TabsTrigger>
                <TabsTrigger value="register">Register</TabsTrigger>
              </TabsList>

              {/* Login Tab */}
              <TabsContent value="login" className="space-y-4">
                <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-username">Username</Label>
                    <Input
                      id="login-username"
                      placeholder="johndoe"
                      {...loginForm.register("username")}
                    />
                    {loginForm.formState.errors.username && (
                      <p className="text-sm text-red-500">{loginForm.formState.errors.username.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="login-password">Password</Label>
                    <Input
                      id="login-password"
                      type="password"
                      placeholder="••••••••"
                      {...loginForm.register("password")}
                    />
                    {loginForm.formState.errors.password && (
                      <p className="text-sm text-red-500">{loginForm.formState.errors.password.message}</p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={loginMutation.isPending}
                  >
                    {loginMutation.isPending ? "Logging in..." : "Login"}
                  </Button>
                </form>
              </TabsContent>

              {/* Register Tab */}
              <TabsContent value="register" className="space-y-4">
                <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="register-username">Username</Label>
                    <Input
                      id="register-username"
                      placeholder="johndoe"
                      {...registerForm.register("username")}
                    />
                    {registerForm.formState.errors.username && (
                      <p className="text-sm text-red-500">{registerForm.formState.errors.username.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="register-display-name">Display Name</Label>
                    <Input
                      id="register-display-name"
                      placeholder="John Doe"
                      {...registerForm.register("displayName")}
                    />
                    {registerForm.formState.errors.displayName && (
                      <p className="text-sm text-red-500">{registerForm.formState.errors.displayName.message}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="register-password">Password</Label>
                    <Input
                      id="register-password"
                      type="password"
                      placeholder="••••••••"
                      {...registerForm.register("password")}
                    />
                    {registerForm.formState.errors.password && (
                      <p className="text-sm text-red-500">{registerForm.formState.errors.password.message}</p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={registerMutation.isPending}
                  >
                    {registerMutation.isPending ? "Creating Account..." : "Create Account"}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
          <CardFooter className="flex justify-center">
            <p className="text-xs text-center text-muted-foreground">
              By continuing, you agree to our Terms of Service and Privacy Policy.
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}