import fs from 'node:fs';
import path from 'node:path';

// The server is compiled to CommonJS while package.json declares "type": "module".
// Emit a package.json marker so Node loads dist-server/*.js as CommonJS.
const dir = path.join(process.cwd(), 'dist-server');
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ type: 'commonjs' }, null, 2));
console.log('postbuild: dist-server/package.json written (commonjs)');
