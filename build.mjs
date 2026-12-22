// Build Manor: src/ → dist/manor.html (the game, one self-contained page) and dist/sim.js (the rules only, for tests).
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

// Readable output, no syntax lowering: the page runs the code as written.
const bundle = async (entry, globalName) =>
  (
    await build({
      entryPoints: [entry],
      bundle: true,
      format: 'iife',
      globalName,
      write: false,
      target: 'esnext',
      charset: 'utf8',
      jsx: 'automatic', // screens: Preact components in JSX
      jsxImportSource: 'preact',
      legalComments: 'none',
      logLevel: 'warning'
    })
  ).outputFiles[0].text;

mkdirSync('dist', { recursive: true });
const game = await bundle('src/main.ts');
const shell = readFileSync('src/shell.html', 'utf8');
if (!shell.includes('/*JS*/')) throw new Error('src/shell.html has no /*JS*/ slot');
writeFileSync(
  'dist/manor.html',
  shell.replace('/*JS*/', () => game)
);

// Each call gives a fresh copy of the rules with its own state, so tests never share a game.
const sim = await bundle('src/sim/index.ts', '__manorSim');
writeFileSync('dist/sim.js', `module.exports=function(){\n${sim}\nreturn __manorSim};\n`);
console.log('built dist/manor.html and dist/sim.js');
