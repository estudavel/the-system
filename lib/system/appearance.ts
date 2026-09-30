export const systemThemes:Record<string,{label:string;primary:string;secondary:string;background:string}>={
 'shadow-monarch':{label:'Shadow Monarch',primary:'#38d8ec',secondary:'#9a78f7',background:'#080e1a'},
 'electric-blue':{label:'Electric Blue',primary:'#6bafff',secondary:'#38d8ec',background:'#080e1a'},
 'violet-core':{label:'Violet Core',primary:'#b49aff',secondary:'#6be6f4',background:'#110d1f'},
 'crimson-throne':{label:'Trono Carmesim',primary:'#ff8a9b',secondary:'#d78bfb',background:'#190b13'},
 'emerald-rune':{label:'Runa Esmeralda',primary:'#65e4bd',secondary:'#a2c97b',background:'#071813'},
 'frozen-gate':{label:'Portal Glacial',primary:'#a1e5ff',secondary:'#8bafff',background:'#091320'},
 'solar-relic':{label:'Relíquia Solar',primary:'#f3ca7d',secondary:'#ed9d78',background:'#19130a'},
 'lunar-veil':{label:'Véu Lunar',primary:'#d3d4f5',secondary:'#a9a0e4',background:'#11111c'},
 'rose-nebula':{label:'Nebulosa Rosa',primary:'#f5a4dc',secondary:'#aa9bf8',background:'#180d1c'},
};

/** Pick readable text for both built-in accents and custom six-digit colors. */
export function accentForeground(hex:string):'#000000'|'#ffffff'{
 const channels=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
 const luminance=channels[0]*.2126+channels[1]*.7152+channels[2]*.0722;
 return (luminance+.05)/.05>=1.05/(luminance+.05)?'#000000':'#ffffff';
}
