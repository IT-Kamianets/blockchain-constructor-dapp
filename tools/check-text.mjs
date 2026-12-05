// Fails when a text file of the repository contains an em dash (U+2014). The house style uses a
// colon, comma, period or parentheses instead, in every language.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';

const roots = ['src', 'tools', '.github', 'README.md', 'AGENTS.md'];
const extensions = new Set(['.ts', '.html', '.scss', '.json', '.md', '.mjs', '.sh', '.yml']);
const emDash = String.fromCodePoint(0x2014);
const found = [];

for (const root of roots) {
	walk(root);
}

if (found.length > 0) {
	console.error(`Em dash found (use a colon, comma, period or parentheses):\n${found.join('\n')}`);
	process.exit(1);
}

function walk(path) {
	let stat;
	try {
		stat = statSync(path);
	} catch {
		return;
	}
	if (stat.isDirectory()) {
		for (const entry of readdirSync(path)) {
			walk(join(path, entry));
		}
		return;
	}
	if (!extensions.has(extname(path)) && !path.endsWith('.md')) {
		return;
	}
	readFileSync(path, 'utf8')
		.split('\n')
		.forEach((line, index) => {
			if (line.includes(emDash)) {
				found.push(`${path}:${index + 1}`);
			}
		});
}
