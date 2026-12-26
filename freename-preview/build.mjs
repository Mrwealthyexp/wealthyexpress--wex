import {execFileSync} from 'node:child_process';
execFileSync(process.execPath,['--test','freename-preview/catalog.test.mjs','freename-preview/reconcile.test.mjs','freename-preview/review.test.mjs'],{stdio:'inherit'});
import {mkdir,copyFile} from 'node:fs/promises';
await mkdir('dist/registry',{recursive:true});
await copyFile('freename-preview/index.html','dist/index.html');
await copyFile('freename-preview/index.html','dist/registry/index.html');

await mkdir('dist/registry/review',{recursive:true});
await copyFile('freename-preview/review.html','dist/registry/review/index.html');
