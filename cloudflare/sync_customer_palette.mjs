import {readFile,writeFile} from 'node:fs/promises';
import {customerPaletteCss} from './customer_palette.mjs';
const target=new URL('../public-site/private-club/dist/palette.css',import.meta.url);
if(process.argv.includes('--check')){
 if(await readFile(target,'utf8')!==customerPaletteCss)throw Error('Run node cloudflare/sync_customer_palette.mjs to refresh the public palette.');
 console.log('Customer palette: public asset matches the shared source.');
}else{
 await writeFile(target,customerPaletteCss);
 console.log('Updated public customer palette.');
}
