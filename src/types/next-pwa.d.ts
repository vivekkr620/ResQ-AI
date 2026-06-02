declare module "next-pwa" {
  import type { NextConfig } from "next";

  type WithPWAOptions = {
    dest?: string;
    [key: string]: unknown;
  };

  type WithPWAReturn = (config?: NextConfig) => NextConfig;

  const withPWA: (options: WithPWAOptions) => WithPWAReturn;

  export default withPWA;
}

