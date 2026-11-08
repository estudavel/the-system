type BrowserStorage=Pick<Storage,'length'|'key'|'getItem'|'removeItem'>;
export type DeviceCopy={key:string;kind:'device'|'pending'|'recovery'|'archive';bytes:number;createdAt:number|null;removable:boolean};
export function accountDeviceCopies(storage:BrowserStorage,userId:string):DeviceCopy[]{
 const device=`the-system:account:${userId}`,pending=`the-system:pending:${userId}`,recovery=`the-system:recovery:${userId}`;
 const result:DeviceCopy[]=[];
 for(let i=0;i<storage.length;i++){
  const key=storage.key(i);if(!key)continue;
  const archive=key.startsWith(pending+':archive:');
  if(!archive&&![device,pending,recovery].includes(key))continue;
  const time=archive?Number(key.slice((pending+':archive:').length)):NaN;
  result.push({key,kind:archive?'archive':key===device?'device':key===pending?'pending':'recovery',bytes:new TextEncoder().encode(storage.getItem(key)??'').length,createdAt:Number.isFinite(time)&&time>0?time:null,removable:archive});
 }
 return result.sort((a,b)=>(b.createdAt??0)-(a.createdAt??0));
}
/** Only an explicitly selected archive of this account can be removed. */
export function removeAccountArchive(storage:BrowserStorage,userId:string,key:string,acknowledged:boolean){
 if(!acknowledged)throw Error('Baixe e confira uma cópia antes de remover o arquivo local.');
 if(!accountDeviceCopies(storage,userId).some(c=>c.key===key&&c.removable))throw Error('Esta cópia está em uso ou pertence a outra conta.');
 storage.removeItem(key);
 if(storage.getItem(key)!==null)throw Error('Não foi possível remover a cópia deste aparelho.');
}
