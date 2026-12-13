import fs from 'node:fs';
import path from 'node:path';

const SRC_DIR = path.resolve(process.cwd(), 'src');
const ALLOWED_CSS_PATH = path.resolve(SRC_DIR, 'styles', 'index.css');
const EXPECTED_CSS = '@import "tailwindcss";';

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(fullPath));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files;
}

const files = walk(SRC_DIR);
const errors = [];

for (const file of files) {
  const rel = path.relative(process.cwd(), file);
  if (/\.(css|scss|sass|less|styl)$/i.test(file)) {
    if (path.resolve(file) !== ALLOWED_CSS_PATH) {
      errors.push(`Disallowed stylesheet file: ${rel}`);
    } else {
      const content = fs.readFileSync(file, 'utf8').trim();
      if (content !== EXPECTED_CSS) {
        errors.push(`${rel} must contain only ${EXPECTED_CSS}`);
      }
    }
  }
}

if (!fs.existsSync(ALLOWED_CSS_PATH)) {
  errors.push('Missing required src/styles/index.css');
}

if (errors.length > 0) {
  console.error('CSS hygiene check failed:');
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log('CSS hygiene check passed: Tailwind v4 @import only in src/styles/index.css.');
