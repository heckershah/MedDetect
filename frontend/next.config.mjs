import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// One .env file (in the MedDetect folder) is shared by the backend and the frontend.
// Only BACKEND_URL is passed on to the browser code. Secrets in that file are NOT exposed.
const envFile = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", ".env");
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match && !line.trim().startsWith("#") && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
    }
  }
}

const nextConfig = {
  env: { NEXT_PUBLIC_API_URL: process.env.BACKEND_URL || "http://localhost:8000" },
};

export default nextConfig;
