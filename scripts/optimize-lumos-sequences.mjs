// Format compression only. Keep every native PNG and its alpha unchanged.
import {readFile,writeFile,unlink} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';

const manifestPath='lib/system/refuge-assets.json',assets=JSON.parse(await readFile(manifestPath,'utf8'));
for(const sequence of ['idle','walk','sit','sniff','drink','nap','stretch']){
 const key=`lumos-v2-${sequence}`,fallback=`/companion/${key}.png`,original=await readFile('public'+fallback),metadata=await sharp(original).metadata();
 const bytes=await sharp(original).webp({quality:94,alphaQuality:100,effort:6}).toBuffer(),hash=createHash('sha256').update(bytes).digest('hex').slice(0,10),src=`/companion/${key}.${hash}.webp`,previous=assets[key]?.src;
 await writeFile('public'+src,bytes);
 assets[key]={src,fallback,width:metadata.width,height:metadata.height,originalBytes:original.length,bytes:bytes.length,lossless:false,quality:94};
 if(previous&&previous!==src)await unlink('public'+previous).catch(error=>{if(error.code!=='ENOENT')throw error;});
 console.log(`${key}: ${original.length} → ${bytes.length} bytes`);
}
await writeFile(manifestPath,JSON.stringify(assets,null,2)+'\n');
