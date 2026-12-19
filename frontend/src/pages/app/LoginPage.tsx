import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  HandHeart,
  HeartHandshake,
  Lock,
  ShieldCheck,
  Truck,
  Users,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/context/AuthContext";
import { isValidInternalRedirect } from "@/lib/auth";
import { envConfig } from "@/lib/env";
import type { UserRole } from "@/types/warmthlink";

const signInSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

const signUpSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your name (at least 2 characters).").max(80),
  email: z.string().trim().email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .regex(/[A-Z]/, "Include at least one uppercase letter.")
    .regex(/[0-9]/, "Include at least one number."),
});

const confirmSchema = z.object({
  email: z.string().trim().email("Enter the email you registered with."),
  code: z.string().trim().min(6, "Enter the 6-digit verification code.").max(10),
});

type SignInValues = z.infer<typeof signInSchema>;
type SignUpValues = z.infer<typeof signUpSchema>;
type ConfirmValues = z.infer<typeof confirmSchema>;

type AuthTab = "signin" | "signup" | "confirm";

const QUICK_ACCESS_ROLES: {
  role: UserRole;
  title: string;
  description: string;
  icon: typeof HandHeart;
  accentClass: string;
}[] = [
  {
    role: "requester",
    title: "Ask for Help",
    description: "Submit a request for warm clothing, groceries, or heating help.",
    icon: HandHeart,
    accentClass: "bg-peach text-coral",
  },
  {
    role: "donor",
    title: "Donate Supplies",
    description: "Explore local neighborhood needs and pledge matching items.",
    icon: HeartHandshake,
    accentClass: "bg-amber/20 text-warning",
  },
  {
    role: "volunteer",
    title: "Volunteer Driver",
    description: "View your assigned deliveries and confirm completed drop-offs.",
    icon: Truck,
    accentClass: "bg-mist text-navy",
  },
  {
    role: "admin",
    title: "Community Coordinator",
    description: "Review requests, verify needs, and assign trusted volunteers.",
    icon: ClipboardCheck,
    accentClass: "bg-success/15 text-success",
  },
];

export function LoginPage() {
  const { signIn, signUp, confirmSignUp, signInDemoRole, isCognitoConfigured } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [tab, setTab] = useState<AuthTab>("signin");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [pendingEmail, setPendingEmail] = useState("");

  const rawFrom = (location.state as { from?: string } | null)?.from;
  const redirectTarget = isValidInternalRedirect(rawFrom) ? rawFrom : "/dashboard";

  const signInForm = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });

  const signUpForm = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { fullName: "", email: "", password: "" },
  });

  const confirmForm = useForm<ConfirmValues>({
    resolver: zodResolver(confirmSchema),
    defaultValues: { email: pendingEmail, code: "" },
  });

  async function handleSignIn(values: SignInValues) {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await signIn(values.email, values.password);
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Sign-in failed. Please try again.");
    }
  }

  async function handleSignUp(values: SignUpValues) {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const result = await signUp(values.email, values.password, values.fullName);
      if (result.userConfirmed) {
        setStatusMessage("Your account is ready. You can sign in below.");
        setTab("signin");
      } else {
        setPendingEmail(values.email);
        confirmForm.setValue("email", values.email);
        setStatusMessage(
          "We sent a 6-digit verification code to your email. Enter it below to finish setup."
        );
        setTab("confirm");
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "We could not create your account right now."
      );
    }
  }

  async function handleConfirm(values: ConfirmValues) {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await confirmSignUp(values.email, values.code);
      setStatusMessage("Email verified! Sign in with your password to continue.");
      signInForm.setValue("email", values.email);
      setTab("signin");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Verification code did not match.");
    }
  }

  function handleRoleAccess(role: UserRole) {
    setErrorMessage(null);
    signInDemoRole(role);
    navigate(rawFrom && isValidInternalRedirect(rawFrom) ? rawFrom : "/dashboard", {
      replace: true,
    });
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
      <div className="grid overflow-hidden rounded-xl border border-border bg-card shadow-sm lg:grid-cols-12">
        {/* Left Welcome & Trust Panel */}
        <aside className="flex flex-col justify-between bg-navy p-8 text-white lg:col-span-5">
          <div className="space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber">
                Community Aid Network
              </p>
              <h1 className="font-heading text-2xl font-bold leading-snug sm:text-3xl">
                Welcome to WarmthLink
              </h1>
              <p className="text-sm leading-relaxed text-white/80">
                Sign in to ask for support, donate needed items, or help coordinate safe
                neighborhood deliveries.
              </p>
            </div>

            <ul className="space-y-4 text-sm text-white/90">
              <li className="flex items-start gap-3">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber" aria-hidden="true" />
                <span>
                  <strong>Home addresses stay private.</strong> Public pages only ever show your
                  general neighborhood.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Users className="mt-0.5 h-4 w-4 shrink-0 text-amber" aria-hidden="true" />
                <span>
                  <strong>People review every request.</strong> Local coordinators check needs and
                  assign verified volunteers.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber" aria-hidden="true" />
                <span>
                  <strong>Clear, separate workspaces.</strong> Each role sees only the tools and
                  details they need.
                </span>
              </li>
            </ul>
          </div>

          <p className="mt-8 border-t border-white/15 pt-4 text-xs leading-relaxed text-white/70">
            New accounts start with community access to ask for help or donate supplies. Volunteer
            and coordinator permissions are approved by our local team for everyone&apos;s safety.
          </p>
        </aside>

        {/* Right Sign-In / Role Access Area */}
        <div className="p-6 sm:p-8 lg:col-span-7">
          {errorMessage && (
            <Alert variant="destructive" className="mb-5">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              <AlertTitle>Please Check Your Details</AlertTitle>
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          )}

          {statusMessage && (
            <Alert variant="success" className="mb-5">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <AlertTitle>Updated</AlertTitle>
              <AlertDescription>{statusMessage}</AlertDescription>
            </Alert>
          )}

          {isCognitoConfigured ? (
            <div className="space-y-6">
              <div className="space-y-1">
                <h2 className="font-heading text-xl font-bold text-navy">
                  {tab === "signin"
                    ? "Sign in to your account"
                    : tab === "signup"
                      ? "Create a free account"
                      : "Verify your email"}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {tab === "signin"
                    ? "Enter your email and password to open your workspace."
                    : tab === "signup"
                      ? "Join WarmthLink in less than a minute."
                      : "Enter the code we emailed to activate your account."}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 rounded-lg bg-secondary p-1" role="tablist">
                <Button
                  type="button"
                  variant={tab === "signin" ? "default" : "ghost"}
                  size="sm"
                  role="tab"
                  aria-selected={tab === "signin"}
                  onClick={() => {
                    setErrorMessage(null);
                    setTab("signin");
                  }}
                >
                  Sign In
                </Button>
                <Button
                  type="button"
                  variant={tab === "signup" || tab === "confirm" ? "default" : "ghost"}
                  size="sm"
                  role="tab"
                  aria-selected={tab === "signup" || tab === "confirm"}
                  onClick={() => {
                    setErrorMessage(null);
                    setTab("signup");
                  }}
                >
                  Create Account
                </Button>
              </div>

              {tab === "signin" && (
                <form
                  onSubmit={signInForm.handleSubmit(handleSignIn)}
                  className="space-y-4"
                  noValidate
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="signin-email">Email Address</Label>
                    <Input
                      id="signin-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.org"
                      {...signInForm.register("email")}
                    />
                    {signInForm.formState.errors.email && (
                      <p className="text-xs text-danger" role="alert">
                        {signInForm.formState.errors.email.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="signin-password">Password</Label>
                    <Input
                      id="signin-password"
                      type="password"
                      autoComplete="current-password"
                      {...signInForm.register("password")}
                    />
                    {signInForm.formState.errors.password && (
                      <p className="text-xs text-danger" role="alert">
                        {signInForm.formState.errors.password.message}
                      </p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    size="lg"
                    className="w-full"
                    disabled={signInForm.formState.isSubmitting}
                  >
                    {signInForm.formState.isSubmitting ? "Signing in..." : "Sign In"}
                  </Button>
                </form>
              )}

              {tab === "signup" && (
                <form
                  onSubmit={signUpForm.handleSubmit(handleSignUp)}
                  className="space-y-4"
                  noValidate
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="signup-name">Full Name</Label>
                    <Input
                      id="signup-name"
                      type="text"
                      autoComplete="name"
                      placeholder="Your name"
                      {...signUpForm.register("fullName")}
                    />
                    {signUpForm.formState.errors.fullName && (
                      <p className="text-xs text-danger" role="alert">
                        {signUpForm.formState.errors.fullName.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="signup-email">Email Address</Label>
                    <Input
                      id="signup-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.org"
                      {...signUpForm.register("email")}
                    />
                    {signUpForm.formState.errors.email && (
                      <p className="text-xs text-danger" role="alert">
                        {signUpForm.formState.errors.email.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="signup-password">Create a Password</Label>
                    <Input
                      id="signup-password"
                      type="password"
                      autoComplete="new-password"
                      {...signUpForm.register("password")}
                    />
                    <p className="text-xs text-muted-foreground">
                      Use at least 8 characters with one capital letter and one number.
                    </p>
                    {signUpForm.formState.errors.password && (
                      <p className="text-xs text-danger" role="alert">
                        {signUpForm.formState.errors.password.message}
                      </p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    size="lg"
                    className="w-full"
                    disabled={signUpForm.formState.isSubmitting}
                  >
                    {signUpForm.formState.isSubmitting ? "Creating account..." : "Create Account"}
                  </Button>
                </form>
              )}

              {tab === "confirm" && (
                <form
                  onSubmit={confirmForm.handleSubmit(handleConfirm)}
                  className="space-y-4"
                  noValidate
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="confirm-email">Email Address</Label>
                    <Input id="confirm-email" type="email" {...confirmForm.register("email")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="confirm-code">6-Digit Verification Code</Label>
                    <Input
                      id="confirm-code"
                      type="text"
                      inputMode="numeric"
                      placeholder="123456"
                      {...confirmForm.register("code")}
                    />
                    {confirmForm.formState.errors.code && (
                      <p className="text-xs text-danger" role="alert">
                        {confirmForm.formState.errors.code.message}
                      </p>
                    )}
                  </div>
                  <Button
                    type="submit"
                    size="lg"
                    className="w-full"
                    disabled={confirmForm.formState.isSubmitting}
                  >
                    {confirmForm.formState.isSubmitting ? "Verifying..." : "Verify Email"}
                  </Button>
                </form>
              )}
            </div>
          ) : envConfig.isDev ? (
            <div className="space-y-5">
              <div className="space-y-1">
                <h2 className="font-heading text-xl font-bold text-navy">
                  Choose how you&apos;d like to continue
                </h2>
                <p className="text-sm text-muted-foreground">
                  Select a workspace below to explore how WarmthLink works for each community role.
                </p>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                {QUICK_ACCESS_ROLES.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Card
                      key={item.role}
                      className="flex flex-col justify-between border-border transition-colors hover:border-coral/60"
                    >
                      <CardHeader className="space-y-2.5 pb-3">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-lg ${item.accentClass}`}
                        >
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <CardTitle className="text-base text-navy">{item.title}</CardTitle>
                        <CardDescription className="text-xs leading-relaxed">
                          {item.description}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="w-full justify-between"
                          onClick={() => handleRoleAccess(item.role)}
                        >
                          <span>Continue</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              <Separator />

              <p className="text-xs text-muted-foreground">
                Quick preview access is active on this local setup. When live accounts are enabled,
                this screen displays standard email and password sign-in.
              </p>
            </div>
          ) : (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              <AlertTitle>Sign-In Temporarily Unavailable</AlertTitle>
              <AlertDescription>
                Account sign-in is being configured. Please check back shortly or contact our
                community coordinator.
              </AlertDescription>
            </Alert>
          )}
        </div>
      </div>
    </div>
  );
}
