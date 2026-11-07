/** UI visibility only. Administrative authorization is enforced by the backend. */
export function showSecurityCenter(admin?:boolean,laboratory=false):boolean{
 return admin===true||laboratory===true;
}

export function visibleSystemView(view:string,securityVisible:boolean):string{
 return view==='security'&&!securityVisible?'hub':view;
}
