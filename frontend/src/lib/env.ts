export interface AppEnvConfig {
  apiBaseUrl: string;
  cognitoUserPoolId: string;
  cognitoClientId: string;
  awsRegion: string;
  useMockApi: boolean;
  isCognitoConfigured: boolean;
  isDev: boolean;
}

function normalizeUrl(raw: string | undefined): string {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return "";
  return trimmed.replace(/\/+$/, "");
}

export function isAllowedApiOrigin(url: string, isProd: boolean): boolean {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "https:") return true;
    const isLocalhost =
      parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1" ||
      parsed.hostname === "[::1]";
    return !isProd && parsed.protocol === "http:" && isLocalhost;
  } catch {
    return false;
  }
}

export function resolveEnvConfig(
  rawEnv: Record<string, string | boolean | undefined> = import.meta.env
): AppEnvConfig {
  const isDev = Boolean(rawEnv.DEV);
  const isProd = Boolean(rawEnv.PROD);
  const apiBaseUrl = normalizeUrl(
    typeof rawEnv.VITE_API_BASE_URL === "string" ? rawEnv.VITE_API_BASE_URL : ""
  );

  if (apiBaseUrl && !isAllowedApiOrigin(apiBaseUrl, isProd)) {
    throw new Error(
      "Invalid VITE_API_BASE_URL: HTTPS is required outside local development."
    );
  }

  const cognitoUserPoolId =
    typeof rawEnv.VITE_COGNITO_USER_POOL_ID === "string"
      ? rawEnv.VITE_COGNITO_USER_POOL_ID.trim()
      : "";
  const cognitoClientId =
    typeof rawEnv.VITE_COGNITO_CLIENT_ID === "string"
      ? rawEnv.VITE_COGNITO_CLIENT_ID.trim()
      : "";
  const awsRegion =
    typeof rawEnv.VITE_AWS_REGION === "string" && rawEnv.VITE_AWS_REGION.trim()
      ? rawEnv.VITE_AWS_REGION.trim()
      : "us-east-1";

  const explicitMockFlag = rawEnv.VITE_USE_MOCK_API;
  const isCognitoConfigured = Boolean(cognitoUserPoolId && cognitoClientId);

  // Default to mock API in dev when no live API URL is configured, or if VITE_USE_MOCK_API=true
  const useMockApi =
    explicitMockFlag === "true" ||
    (!apiBaseUrl && isDev) ||
    (isDev && apiBaseUrl === "http://localhost:8000" && explicitMockFlag !== "false");

  return {
    apiBaseUrl,
    cognitoUserPoolId,
    cognitoClientId,
    awsRegion,
    useMockApi,
    isCognitoConfigured,
    isDev,
  };
}

export const envConfig: AppEnvConfig = resolveEnvConfig();
