import fs from 'node:fs';
import path from 'node:path';

/**
 * Load local env files before any module reads process.env.
 * This file must be the first import in server/index.ts.
 */
const processWithEnvFile = process as NodeJS.Process & {
  loadEnvFile?: (filePath?: string) => void;
};

for (const name of ['.env.local', '.env']) {
  const envPath = path.join(process.cwd(), name);
  if (!fs.existsSync(envPath)) continue;
  try {
    processWithEnvFile.loadEnvFile?.(envPath);
    break;
  } catch {
    // A malformed optional env file should not stop the app from booting.
  }
}
