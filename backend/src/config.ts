import './env.js';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const findRootPath = () => {
  let current = __dirname;
  while (current !== path.parse(current).root) {
    if (fs.existsSync(path.join(current, 'package.json')) && 
        fs.existsSync(path.join(current, 'backend'))) {
      return current;
    }
    current = path.dirname(current);
  }
  return process.cwd();
};

const rootPath = findRootPath();

export const CONFIG = {
  PORT: process.env.PORT || 3001,
  DATABASE_PATH: path.resolve(rootPath, rootPath.endsWith('backend') ? '' : 'backend', 'inventory.db'),
  DATA_DIR: path.resolve(rootPath, rootPath.endsWith('backend') ? '..' : '', 'data'),
  MODEL_NAME: process.env.MODEL_NAME || 'qwen2.5-7b-instruct',
  VLLM_API_URL: process.env.VLLM_API_URL || 'http://localhost:8000/v1',
  VLLM_API_KEY: process.env.VLLM_API_KEY || 'no-key',
};

export const CSV_FILES = [
  { name: 'energies.csv', type: 'energy' },
  { name: 'items.csv', type: 'item' },
  { name: 'stadiums.csv', type: 'stadium' },
  { name: 'supporters.csv', type: 'supporter' },
  { name: 'tools.csv', type: 'tool' },
];
