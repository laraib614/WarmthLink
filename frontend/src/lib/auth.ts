import {
  CognitoAuth,
  sessionStorageAdapter,
  type AuthTokens,
} from "amazon-cognito-identity-js";
import { envConfig } from "@/lib/env";
import type { UserRole } from "@/types/warmthlink";

export interface AuthUser {
  sub: string;
  email: string;
  name: string;
  roles: UserRole[];
  primaryRole: UserRole | null;
  authMode: "cognito" | "dev-demo";
}

const VALID_ROLES: ReadonlySet<UserRole> = new Set([
  "requester",
  "donor",
  "volunteer",
  "admin",
]);

const ROLE_PRIORITY: readonly UserRole[] = [
  "admin",
  "volunteer",
  "donor",
  "requester",
];

let cachedClient: CognitoAuth | null = null;

function getCognitoClient(): CognitoAuth {
  if (!envConfig.isCognitoConfigured) {
    throw new Error("Amazon Cognito is not configured in environment variables.");
  }
  if (!cachedClient) {
    cachedClient = new CognitoAuth({
      userPoolId: envConfig.cognitoUserPoolId,
      clientId: envConfig.cognitoClientId,
      region: envConfig.awsRegion,
      // Keep tokens in sessionStorage so they clear when the tab/browser session ends
      tokenStorage: sessionStorageAdapter,
    });
  }
  return cachedClient;
}

/**
 * Decodes JWT payload claims for UI rendering ONLY.
 * Cryptographic JWT signature verification and authorization are ALWAYS enforced
 * server-side by Amazon API Gateway's JWT Authorizer and FastAPI RBAC dependencies.
 */
export function parseJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const json = atob(padded);
    const parsed: unknown = JSON.parse(json);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function extractRolesFromClaims(claims: Record<string, unknown> | null): UserRole[] {
  if (!claims) return [];
  const rawGroups = claims["cognito:groups"];
  const groupList = Array.isArray(rawGroups)
    ? rawGroups
    : typeof rawGroups === "string"
      ? [rawGroups]
      : [];

  const filtered = groupList
    .map((entry) => (typeof entry === "string" ? entry.trim().toLowerCase() : ""))
    .filter((entry): entry is UserRole => VALID_ROLES.has(entry as UserRole));

  // Zero-trust RBAC: unassigned accounts have [] until Lead Coordinator approves a role
  return Array.from(new Set(filtered));
}

export function pickPrimaryRole(roles: UserRole[]): UserRole | null {
  for (const role of ROLE_PRIORITY) {
    if (roles.includes(role)) return role;
  }
  return null;
}

const ALLOWED_REDIRECT_PREFIXES = [
  "/",
  "/dashboard",
  "/browse",
  "/map",
  "/how-it-works",
  "/privacy",
  "/requests",
  "/volunteer",
  "/admin",
] as const;

export function isValidInternalRedirect(path: string | null | undefined): path is string {
  if (!path || path.length > 256) return false;
  if (!path.startsWith("/") || path.startsWith("//")) return false;
  // Block backslashes (browser URL normalization bypass), control chars, and scheme injections
  if (path.includes("\\") || path.includes("://") || /[\x00-\x1f\x7f]/.test(path)) {
    return false;
  }
  const lower = path.toLowerCase();
  if (lower.includes("javascript:") || lower.includes("data:") || lower.includes("vbscript:")) {
    return false;
  }
  const pathname = path.split(/[?#]/)[0];
  if (pathname === "/") return true;
  return ALLOWED_REDIRECT_PREFIXES.some(
    (prefix) => prefix !== "/" && (pathname === prefix || pathname.startsWith(`${prefix}/`))
  );
}

export function isSafeRequestId(id: string | undefined): id is string {
  return typeof id === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(id);
}

function tokensToAuthUser(tokens: AuthTokens): AuthUser {
  const idPayload = (tokens.idToken?.payload ?? tokens.accessToken.payload) as Record<
    string,
    unknown
  >;
  const roles = extractRolesFromClaims(idPayload);
  const email = typeof idPayload.email === "string" ? idPayload.email : "";
  const name =
    typeof idPayload.name === "string" && idPayload.name.trim()
      ? idPayload.name.trim()
      : email.split("@")[0] || "WarmthLink Member";
  const sub = typeof idPayload.sub === "string" ? idPayload.sub : "";

  return {
    sub,
    email,
    name,
    roles,
    primaryRole: pickPrimaryRole(roles),
    authMode: "cognito",
  };
}

export async function getCognitoSession(): Promise<{
  user: AuthUser;
  accessToken: string;
} | null> {
  if (!envConfig.isCognitoConfigured) return null;
  const auth = getCognitoClient();
  const { tokens } = await auth.fetchAuthSession();
  if (!tokens) return null;

  const jwt = (tokens.idToken ?? tokens.accessToken).toString();
  return {
    user: tokensToAuthUser(tokens),
    accessToken: jwt,
  };
}

export async function signInWithCognito(
  email: string,
  password: string
): Promise<{ user: AuthUser; accessToken: string }> {
  const auth = getCognitoClient();
  const result = await auth.signIn({
    username: email.trim().toLowerCase(),
    password,
  });

  if (!result.isSignedIn) {
    switch (result.nextStep.signInStep) {
      case "CONFIRM_SIGN_UP":
        throw new Error(
          "Your email is not verified yet. Please verify your email code before signing in."
        );
      case "RESET_PASSWORD":
      case "CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED":
        throw new Error(
          "A password update is required for this account. Contact an administrator."
        );
      default:
        throw new Error("Additional verification is required to complete sign-in.");
    }
  }

  const session = await getCognitoSession();
  if (!session) {
    throw new Error("Signed in, but no active session tokens were returned.");
  }
  return session;
}

export async function signUpWithCognito(
  email: string,
  password: string,
  fullName: string
): Promise<{ userConfirmed: boolean }> {
  const auth = getCognitoClient();
  // Security: Users NEVER pass admin or volunteer roles during self-signup.
  // Role groups are strictly managed server-side via Cognito Groups.
  const result = await auth.signUp({
    username: email.trim().toLowerCase(),
    password,
    options: {
      userAttributes: {
        email: email.trim().toLowerCase(),
        name: fullName.trim(),
      },
    },
  });

  return { userConfirmed: Boolean(result.isSignUpComplete) };
}

export async function confirmSignUpWithCognito(
  email: string,
  confirmationCode: string
): Promise<void> {
  const auth = getCognitoClient();
  await auth.confirmSignUp({
    username: email.trim().toLowerCase(),
    confirmationCode: confirmationCode.trim(),
  });
}

export async function signOutFromCognito(): Promise<void> {
  if (!envConfig.isCognitoConfigured) return;
  const auth = getCognitoClient();
  await auth.signOut();
}

export function createDevDemoUser(role: UserRole): AuthUser {
  const profileMap: Record<UserRole, { name: string; email: string }> = {
    requester: { name: "Sarah Al-Mansoor", email: "sarah@community.warmthlink.org" },
    donor: { name: "Daniel Okafor", email: "daniel@community.warmthlink.org" },
    volunteer: { name: "Amina Patel", email: "amina@community.warmthlink.org" },
    admin: { name: "Priya Nair", email: "priya@community.warmthlink.org" },
  };
  return {
    sub: `dev-${role}-001`,
    email: profileMap[role].email,
    name: profileMap[role].name,
    roles: [role],
    primaryRole: role,
    authMode: "dev-demo",
  };
}
