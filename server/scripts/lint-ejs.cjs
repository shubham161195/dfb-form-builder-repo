const ejs = require('ejs');
const fs = require('node:fs');
const path = require('node:path');

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
      continue;
    }
    if (!entry.name.endsWith('.ejs.t')) continue;
    const text = fs.readFileSync(full, 'utf8');
    try {
      ejs.compile(text);
    } catch (error) {
      console.log(`FAIL ${full}`);
      console.log(error.message.split('\n')[0]);
    }
  }
}

walk(path.join(__dirname, '..', '_templates'));
