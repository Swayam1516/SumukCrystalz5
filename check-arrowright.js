const fs = require('fs');
const path = require('path');

function checkFile(file) {
  const content = fs.readFileSync(file, 'utf8');
  if (content.includes('ArrowRight')) {
    // Check if ArrowRight is imported or declared
    const hasImport = content.includes('ArrowRight') && (
      content.match(/import\s+{[^}]*ArrowRight[^}]*}\s+from/) ||
      content.match(/import\s+ArrowRight\s+from/) ||
      content.match(/const\s+{[^}]*ArrowRight[^}]*}\s*=/) ||
      content.match(/const\s+ArrowRight\s*=/) ||
      content.match(/function\s+ArrowRight\s*\(/)
    );
    if (!hasImport) {
      console.error('*** MISSING ArrowRight IMPORT IN:', file);
    } else {
      console.log('ArrowRight is correctly imported in:', file);
    }
  }
}

function walk(dir) {
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    if (item.name === 'node_modules' || item.name === '.next' || item.name === '.git') continue;
    const full = path.join(dir, item.name);
    if (item.isDirectory()) walk(full);
    else if (item.isFile() && (item.name.endsWith('.js') || item.name.endsWith('.jsx'))) {
      checkFile(full);
    }
  }
}

walk('c:/Users/swaya/Downloads/SumukCrystalz5-main/SumukCrystalz5-main');

