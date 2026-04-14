export interface AppEnv {
  nodeEnv: string;
  appName: string;
  port: number;
  appBaseUrl: string;
  apiPrefix: string;
  logLevel: string;
  corsOrigin: string[];
  databaseUrl: string;
}

export function loadEnv(): AppEnv {
  const required = [
    "APP_NAME",
    "PORT",
    "APP_BASE_URL",
    "API_PREFIX",
    "LOG_LEVEL",
    "CORS_ORIGIN",
    "DATABASE_URL"
  ] as const;

  for (const key of required) {
    if (!process.env[key]) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
  }

  return {
    nodeEnv: process.env.NODE_ENV ?? "development",
    appName: process.env.APP_NAME as string,
    port: Number(process.env.PORT),
    appBaseUrl: process.env.APP_BASE_URL as string,
    apiPrefix: (process.env.API_PREFIX as string).replace(/^\/+/, ""),
    logLevel: process.env.LOG_LEVEL as string,
    corsOrigin: (process.env.CORS_ORIGIN as string)
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean),
    databaseUrl: process.env.DATABASE_URL as string
  };
}
