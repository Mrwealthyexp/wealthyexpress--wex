import {mkdir,copyFile} from 'node:fs/promises';
await mkdir('dist/registry',{recursive:true});
await copyFile('freename-preview/index.html','dist/index.html');
await copyFile('freename-preview/index.html','dist/registry/index.html');
