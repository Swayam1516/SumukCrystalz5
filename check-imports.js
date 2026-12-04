const fs = require('fs');
const path = require('path');

const dir = 'c:/Users/swaya/Downloads/SumukCrystalz5-main/SumukCrystalz5-main/admin-frontend/components';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.jsx') || f.endsWith('.js'));

for (const f of files) {
  const content = fs.readFileSync(path.join(dir, f), 'utf8');
  // Find all JSX tags like <ArrowRight or <Something
  const jsxTags = new Set();
  const matches = content.matchAll(/<([A-Z][a-zA-Z0-9]*)/g);
  for (const m of matches) {
    jsxTags.add(m[1]);
  }
  
  // Check which are imported or declared in file
  for (const tag of jsxTags) {
    // Check if tag is in import statement or const/let/function definition
    const importRegex = new RegExp(`\\b${tag}\\b`);
    // Find all occurrences
    const occurrences = (content.match(new RegExp(`\\b${tag}\\b`, 'g')) || []).length;
    // Check if imported from lucide-react or declared
    const isImported = content.includes(` ${tag},`) || content.includes(`, ${tag}`) || content.includes(`{ ${tag} }`) || content.includes(`import ${tag}`) || content.includes(`const ${tag}`) || content.includes(`function ${tag}`);
    if (!isImported) {
      console.log(`Potential missing import in ${f}: <${tag}>`);
    }
  }
}
console.log('Component scan complete.');

