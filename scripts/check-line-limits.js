import fs from 'node:fs';
import path from 'node:path';

const MAX_LINES = 100;
const SRC_DIR = path.resolve(process.cwd(), 'src');

function collectJsxFiles(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectJsxFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.jsx')) {
      files.push(fullPath);
    }
  }
  return files.sort();
}

function countLines(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const normalized = content.endsWith('\n') ? content.slice(0, -1) : content;
  return normalized.length === 0 ? 0 : normalized.split(/\r?\n/).length;
}

const jsxFiles = collectJsxFiles(SRC_DIR);
const violations = [];

for (const filePath of jsxFiles) {
  const lines = countLines(filePath);
  if (lines >= MAX_LINES) {
    violations.push({
      file: path.relative(process.cwd(), filePath),
      lines,
    });
  }
}

if (violations.length > 0) {
  console.error(`Line-limit check failed (.jsx files must be strictly < ${MAX_LINES} lines):`);
  for (const { file, lines } of violations) {
    console.error(`  - ${file}: ${lines} lines`);
  }
  process.exit(1);
}

console.log(`Line-limit check passed: ${jsxFiles.length} .jsx files are all < ${MAX_LINES} lines.`);
