import {build} from 'esbuild';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
const outdir='src/DameDast.Web/wwwroot/vendor';
await mkdir(outdir,{recursive:true});
const result=await build({stdin:{contents:"export {default as MarkdownIt} from 'markdown-it'; export {default as createDOMPurify} from 'dompurify';",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'browser',minify:true,legalComments:'linked',metafile:true,outfile:`${outdir}/markdown.js`});
const packages=new Set(Object.keys(result.metafile.inputs).filter(file=>file.startsWith('node_modules/')).map(file=>file.split('/').slice(0,file.split('/')[1].startsWith('@')?3:2).join('/')));
const licenses=[];
for(const pkg of packages){
 for(const name of ['LICENSE','LICENSE.txt','LICENSE.md','license','license.txt']){
  try{licenses.push(`${pkg}\n${await readFile(path.join(pkg,name),'utf8')}`);break;}catch(error){if(error.code!=='ENOENT')throw error;}
 }
}
await writeFile(`${outdir}/markdown.LICENSE.txt`,licenses.join('\n\n----------------\n\n'));
