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
  Flame,
  HandHeart,
  HeartHandshake,
  Truck,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import {
  consumePendingRoleApplication,
  savePendingRoleApplication,
  submitRoleRequestApi,
} from "@/hooks/useRoleRequests";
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
  accountRole: z.enum(["requester", "donor", "volunteer", "admin"]),
  roleReason: z.string().trim().max(300).optional(),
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
    description: "Submit a request for winter clothing, groceries, or heating help.",
    icon: HandHeart,
    accentClass: "bg-peach text-coral",
  },
  {
    role: "donor",
    title: "Donate Supplies",
    description: "Explore local neighbourhood needs and pledge matching items.",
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
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      accountRole: "requester",
      roleReason: "",
    },
  });

  const selectedSignupRole = signUpForm.watch("accountRole");

  const confirmForm = useForm<ConfirmValues>({
    resolver: zodResolver(confirmSchema),
    defaultValues: { email: pendingEmail, code: "" },
  });

  async function handleSignIn(values: SignInValues) {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await signIn(values.email, values.password);
      const pendingRole = consumePendingRoleApplication(values.email);
      if (pendingRole) {
        try {
          await submitRoleRequestApi(pendingRole);
        } catch {
          // Ignore if user already holds the role or network hiccup; user can also apply on Dashboard
        }
      }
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
      const needsApproval = values.accountRole !== "requester";
      if (needsApproval) {
        savePendingRoleApplication(
          values.email,
          values.accountRole as "donor" | "volunteer" | "admin",
          values.roleReason
        );
      }

      const roleNote = needsApproval
        ? " Once you verify your email and sign in, your role request will be sent to the Lead Coordinator for approval."
        : "";

      if (result.userConfirmed) {
        setStatusMessage(`Your account is ready. You can sign in below.${roleNote}`);
        setTab("signin");
      } else {
        setPendingEmail(values.email);
        confirmForm.setValue("email", values.email);
        setStatusMessage(
          `We sent a 6-digit verification code to your email. Enter it below to finish setup.${roleNote}`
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

  const containerWidth = isCognitoConfigured ? "max-w-lg" : "max-w-2xl";

  return (
    <div className={`mx-auto ${containerWidth} px-4 py-12 sm:px-6`}>
      <div className="mb-8 flex flex-col items-center text-center">
        <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-white shadow-sm">
          <Flame className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="font-heading text-2xl font-bold text-navy sm:text-3xl">
          Welcome to WarmthLink
        </h1>
        {!isCognitoConfigured && envConfig.isDev && (
          <p className="mt-1.5 text-sm text-slate">Choose a workspace to continue.</p>
        )}
      </div>

      <div
        className={
          isCognitoConfigured
            ? "rounded-2xl border border-border/80 bg-card p-6 shadow-sm sm:p-8"
            : ""
        }
      >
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
                    <Label htmlFor="signup-password">Password</Label>
                    <Input
                      id="signup-password"
                      type="password"
                      autoComplete="new-password"
                      {...signUpForm.register("password")}
                    />
                    <p className="text-xs text-muted-foreground">
                      At least 8 characters, including a capital letter and a number.
                    </p>
                    {signUpForm.formState.errors.password && (
                      <p className="text-xs text-danger" role="alert">
                        {signUpForm.formState.errors.password.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label>Choose Account Type</Label>
                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        {
                          value: "requester" as const,
                          label: "Requester",
                          note: "Ask for winter aid (instant)",
                          icon: HandHeart,
                        },
                        {
                          value: "donor" as const,
                          label: "Donor",
                          note: "Pledge items (admin approval)",
                          icon: HeartHandshake,
                        },
                        {
                          value: "volunteer" as const,
                          label: "Volunteer Driver",
                          note: "Deliver aid (admin approval)",
                          icon: Truck,
                        },
                        {
                          value: "admin" as const,
                          label: "Coordinator",
                          note: "Verify & assign (admin approval)",
                          icon: ClipboardCheck,
                        },
                      ].map((option) => {
                        const Icon = option.icon;
                        const active = selectedSignupRole === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => signUpForm.setValue("accountRole", option.value)}
                            className={`flex flex-col gap-1 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                              active
                                ? "border-coral bg-peach/55 ring-1 ring-coral/40"
                                : "border-border bg-background/60 hover:border-coral/40 hover:bg-card"
                            }`}
                          >
                            <div className="flex items-center gap-1.5 font-heading text-xs font-bold text-navy">
                              <Icon
                                className={`h-3.5 w-3.5 ${active ? "text-coral" : "text-slate"}`}
                                aria-hidden="true"
                              />
                              <span>{option.label}</span>
                            </div>
                            <span className="text-[11px] leading-snug text-slate">
                              {option.note}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {selectedSignupRole !== "requester" && (
                    <div className="space-y-1.5">
                      <Label htmlFor="signup-reason">
                        Short Note for Lead Coordinator{" "}
                        <span className="font-normal text-slate">(optional)</span>
                      </Label>
                      <Input
                        id="signup-reason"
                        type="text"
                        placeholder="e.g., Local volunteer available for weekend winter drop-offs"
                        {...signUpForm.register("roleReason")}
                      />
                      <p className="text-xs text-slate">
                        Your account starts with basic access until the Lead Coordinator approves
                        your requested role.
                      </p>
                    </div>
                  )}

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
            <div className="grid gap-4 sm:grid-cols-2">
              {QUICK_ACCESS_ROLES.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => handleRoleAccess(item.role)}
                    className="group flex flex-col justify-between gap-4 rounded-2xl border border-border/80 bg-card p-5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-coral/50 hover:shadow-md cursor-pointer"
                  >
                    <div className="space-y-3">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.accentClass}`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div>
                        <div className="font-heading text-base font-bold text-navy group-hover:text-coral">
                          {item.title}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate">
                          {item.description}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-navy group-hover:text-coral">
                      <span>Continue</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              <AlertTitle>Sign-In Temporarily Unavailable</AlertTitle>
              <AlertDescription>
                Account sign-in is being configured. Please check back shortly.
              </AlertDescription>
            </Alert>
          )}
      </div>
    </div>
  );
}
