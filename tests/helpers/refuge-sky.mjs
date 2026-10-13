import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {refugeNightSkies} from '../../lib/system/refuge-night-sky.ts';
import {refugeMoons} from '../../lib/system/refuge-moon.ts';
const require=createRequire(import.meta.url),ts=require('typescript');
const exports={};
vm.runInNewContext(ts.transpileModule(readFileSync(new URL('../../components/system/refuge-night-sky.tsx',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText,{exports,require:id=>id==='@/lib/system/refuge-night-sky'?{refugeNightSkies}:id==='@/lib/system/refuge-moon'?{refugeMoons}:require(id)});
export function skySvgs(){return renderToStaticMarkup(React.createElement(exports.RefugeNightSky)).match(/<svg[\s\S]*?<\/svg>/g);}
export function skySvg(shape){const sky=refugeNightSkies[shape];return skySvgs().find(svg=>svg.includes(`data-sky-shape="${shape}"`)).replace('<svg ',`<svg xmlns="http://www.w3.org/2000/svg" width="${sky.width}" height="${sky.height}" `);}
