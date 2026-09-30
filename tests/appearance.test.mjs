import test from 'node:test';
import assert from 'node:assert/strict';
import {accentForeground,systemThemes} from '../lib/system/appearance.ts';

function brightness(hex){
 const n=parseInt(hex.slice(1),16),rgb=[n>>16&255,n>>8&255,n&255];
 return rgb.reduce((sum,c,i)=>{c/=255;return sum+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4));},0);
}
function contrast(a,b){const x=brightness(a),y=brightness(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}

test('accent text remains readable in every built-in palette',()=>{
 for(const theme of Object.values(systemThemes))for(const color of [theme.primary,theme.secondary])assert.ok(contrast(color,accentForeground(color))>=4.5,theme.label+' '+color);
});
test('custom accents handle dark, light and near-threshold colors',()=>{
 assert.equal(accentForeground('#000000'),'#ffffff');assert.equal(accentForeground('#ffffff'),'#000000');
 for(let r=0;r<=255;r+=17)for(let g=0;g<=255;g+=17)for(let b=0;b<=255;b+=17){const color='#'+[r,g,b].map(x=>x.toString(16).padStart(2,'0')).join('');assert.ok(contrast(color,accentForeground(color))>=4.5,color);}
});
