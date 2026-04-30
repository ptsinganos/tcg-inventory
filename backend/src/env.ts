import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

/**
 * Loads environment variables from a .env file.
 * 
 * Logic:
 * 1. If DOCKER_ENV=true, look for .env in the parent directory (root of the container).
 * 2. Otherwise, look for .env in the current working directory (usually backend/ in local dev).
 */

const isDocker = process.env.DOCKER_ENV === 'true';

if (isDocker) {
  const rootEnvPath = path.resolve(process.cwd(), '..', '.env');
  if (fs.existsSync(rootEnvPath)) {
    dotenv.config({ path: rootEnvPath });
  } else {
    // Fallback to default if root .env not found
    dotenv.config();
  }
} else {
  dotenv.config();
}
