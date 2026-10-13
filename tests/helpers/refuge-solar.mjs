import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {refugeNightSkies} from '../../lib/system/refuge-night-sky.ts';
import {refugeSuns} from '../../lib/system/refuge-sun.ts';
const require=createRequire(import.meta.url),ts=require('typescript'),exports={};
vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../../components/system/refuge-solar-sky.tsx',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:id=>id==='@/lib/system/refuge-night-sky'?{refugeNightSkies}:id==='@/lib/system/refuge-sun'?{refugeSuns}:require(id)});
export function solarSvg(shape,phase,progress=1,{halo=true}={}){
 const sky=refugeNightSkies[shape];let svg=renderToStaticMarkup(React.createElement(exports.RefugeSolarSky,{phase})).match(/<svg[\s\S]*?<\/svg>/g).find(svg=>svg.includes(`data-sky-shape="${shape}"`));
 // Sample the production CSS animation's endpoints in SVG user coordinates.
 const from=Number(svg.match(/--refuge-sun-from:([-\d.]+)px/)[1]);
 svg=svg.replace('class="refuge-solar-orbit"',`class="refuge-solar-orbit" transform="translate(0 ${from*(1-progress)})"`);
 if(!halo)svg=svg.replace(/<circle class="refuge-sun-halo"[^>]*><\/circle>/,'');
 return svg.replace('<svg ',`<svg xmlns="http://www.w3.org/2000/svg" width="${sky.width}" height="${sky.height}" `);
}
