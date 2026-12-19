import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { AlertCircle, CheckCircle2, Lock, ShieldCheck, UserCheck } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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

const DEMO_ROLES: { role: UserRole; label: string; summary: string }[] = [
  { role: "requester", label: "Requester", summary: "Submit and track aid requests" },
  { role: "donor", label: "Donor", summary: "Browse approximate areas & pledge" },
  { role: "volunteer", label: "Volunteer", summary: "Deliver assigned aid requests" },
  { role: "admin", label: "Admin / NGO", summary: "Verify requests & assign volunteers" },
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
  const redirectTarget = isValidInternalRedirect(rawFrom) ? rawFrom : "/browse";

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
        setStatusMessage("Account created. You can sign in now.");
        setTab("signin");
      } else {
        setPendingEmail(values.email);
        confirmForm.setValue("email", values.email);
        setStatusMessage("Verification code sent to your email. Enter it below to activate your account.");
        setTab("confirm");
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Registration could not be completed.");
    }
  }

  async function handleConfirm(values: ConfirmValues) {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await confirmSignUp(values.email, values.code);
      setStatusMessage("Email verified. Please sign in with your password.");
      signInForm.setValue("email", values.email);
      setTab("signin");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not verify code.");
    }
  }

  function handleDemoSignIn(role: UserRole) {
    setErrorMessage(null);
    signInDemoRole(role);
    const roleDefaultRoute: Record<UserRole, string> = {
      requester: "/requests/new",
      donor: "/browse",
      volunteer: "/volunteer",
      admin: "/admin",
    };
    navigate(rawFrom && isValidInternalRedirect(rawFrom) ? rawFrom : roleDefaultRoute[role], {
      replace: true,
    });
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <Card>
        <CardHeader className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-navy">
              <Lock className="h-5 w-5 text-primary" aria-hidden="true" />
              <CardTitle>WarmthLink Account</CardTitle>
            </div>
            <Badge variant={isCognitoConfigured ? "success" : "warning"}>
              {isCognitoConfigured ? "Cognito Active" : "Local Dev Mode"}
            </Badge>
          </div>
          <CardDescription>
            Sign in to submit aid requests, pledge support, or coordinate verified deliveries.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {errorMessage && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              <AlertTitle>Authentication Notice</AlertTitle>
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          )}

          {statusMessage && (
            <Alert variant="success">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <AlertTitle>Update</AlertTitle>
              <AlertDescription>{statusMessage}</AlertDescription>
            </Alert>
          )}

          {isCognitoConfigured ? (
            <>
              <div className="grid grid-cols-2 gap-2 rounded-md bg-secondary p-1" role="tablist">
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
                <form onSubmit={signInForm.handleSubmit(handleSignIn)} className="space-y-4" noValidate>
                  <div className="space-y-1.5">
                    <Label htmlFor="signin-email">Email</Label>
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

                  <Button type="submit" className="w-full" disabled={signInForm.formState.isSubmitting}>
                    {signInForm.formState.isSubmitting ? "Signing in..." : "Sign In"}
                  </Button>
                </form>
              )}

              {tab === "signup" && (
                <form onSubmit={signUpForm.handleSubmit(handleSignUp)} className="space-y-4" noValidate>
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
                    <Label htmlFor="signup-email">Email</Label>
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
                    <Label htmlFor="signup-password">Password</Label>
                    <Input
                      id="signup-password"
                      type="password"
                      autoComplete="new-password"
                      {...signUpForm.register("password")}
                    />
                    <p className="text-xs text-muted-foreground">
                      At least 8 characters, including an uppercase letter and a number.
                    </p>
                    {signUpForm.formState.errors.password && (
                      <p className="text-xs text-danger" role="alert">
                        {signUpForm.formState.errors.password.message}
                      </p>
                    )}
                  </div>

                  <Button type="submit" className="w-full" disabled={signUpForm.formState.isSubmitting}>
                    {signUpForm.formState.isSubmitting ? "Creating account..." : "Create Account"}
                  </Button>
                </form>
              )}

              {tab === "confirm" && (
                <form onSubmit={confirmForm.handleSubmit(handleConfirm)} className="space-y-4" noValidate>
                  <div className="space-y-1.5">
                    <Label htmlFor="confirm-email">Email</Label>
                    <Input id="confirm-email" type="email" {...confirmForm.register("email")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="confirm-code">Verification Code</Label>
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
                  <Button type="submit" className="w-full" disabled={confirmForm.formState.isSubmitting}>
                    {confirmForm.formState.isSubmitting ? "Verifying..." : "Verify Email"}
                  </Button>
                </form>
              )}
            </>
          ) : envConfig.isDev ? (
            <div className="space-y-3">
              <Alert>
                <UserCheck className="h-4 w-4" aria-hidden="true" />
                <AlertTitle>Local Development Preview</AlertTitle>
                <AlertDescription>
                  Cognito environment variables are not set yet. Select a local test role to verify
                  role-based views. This option is automatically disabled in production builds.
                </AlertDescription>
              </Alert>

              <div className="grid gap-2">
                {DEMO_ROLES.map((item) => (
                  <Button
                    key={item.role}
                    type="button"
                    variant="outline"
                    className="h-auto justify-between px-4 py-3 text-left"
                    onClick={() => handleDemoSignIn(item.role)}
                  >
                    <div>
                      <div className="font-semibold text-navy">{item.label}</div>
                      <div className="text-xs font-normal text-muted-foreground">{item.summary}</div>
                    </div>
                    <Badge variant="secondary">{item.role}</Badge>
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              <AlertTitle>Authentication Unavailable</AlertTitle>
              <AlertDescription>
                Amazon Cognito configuration is missing for this deployment. Contact the site
                administrator.
              </AlertDescription>
            </Alert>
          )}

          <Separator />

          <div className="flex items-start gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
            <p>
              Self-registered accounts start with standard community access. Volunteer and Admin /
              NGO permissions are verified and assigned strictly by an administrator via Cognito
              Groups.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
