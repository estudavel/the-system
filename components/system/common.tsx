'use client';
import {useOptionalSystem} from '@/lib/system/store';
import {displayTerm} from '@/lib/system/terminology';
import {useId,useState,type ReactNode} from 'react';
import {CircleHelp,Plus,ArrowUpRight,type LucideIcon} from 'lucide-react';
import {Popover,PopoverTrigger,PopoverContent} from '@/components/ui/popover';
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from '@/components/ui/select';
import {Empty,EmptyHeader,EmptyTitle,EmptyDescription,EmptyMedia} from '@/components/ui/empty';
import {Progress} from '@/components/ui/progress';
export function Help({text,label='Ajuda do sistema'}:{text:string;label?:string}) {
 const titleId=useId(),descriptionId=useId();const [open,setOpen]=useState(false);
 return <Popover open={open} onOpenChange={setOpen}><PopoverTrigger asChild><button type="button" className="help help-trigger" aria-label={label}><CircleHelp size={16} aria-hidden="true"/></button></PopoverTrigger><PopoverContent align="end" collisionPadding={16} className="hub-protection" aria-labelledby={titleId} aria-describedby={descriptionId}><h3 id={titleId}>{label.replace(/^Ajuda: /,'')}</h3><p id={descriptionId}>{text}</p><a href="#guide" className="text-link" onClick={()=>setOpen(false)}>Como o Sistema funciona<ArrowUpRight size={14} aria-hidden="true"/></a><a href="#glossary" className="text-link" onClick={()=>setOpen(false)}>Glossário dos termos</a></PopoverContent></Popover>;
}
export function CardTitle({icon:Icon,title,titleId,help,aside}:{icon:LucideIcon;title:string;titleId?:string;help?:string;aside?:ReactNode}){return <div className="card-heading"><div className="title-with-icon"><Icon size={18} aria-hidden="true"/><h2 id={titleId}><Term text={title}/></h2>{help&&<Help text={help} label={`Ajuda: ${title}`}/>}</div>{aside}</div>;}
export function Blank({icon:Icon,title,description,action,label,compact=false}:{icon:LucideIcon;title:string;description:string;action?:()=>void;label?:string;compact?:boolean}){return <Empty className={`blank ${compact?'compact':''}`}><EmptyHeader><EmptyMedia className="empty-icon"><Icon size={27} strokeWidth={1.4}/></EmptyMedia><EmptyTitle>{title}</EmptyTitle><EmptyDescription>{description}</EmptyDescription></EmptyHeader>{action&&<button className="btn secondary" onClick={action}><Plus size={16}/>{label??'Adicionar primeiro item'}</button>}</Empty>;}
export function Picker({label,value,onChange,options,disabled=false}:{label:string;value:string;disabled?:boolean;onChange:(v:string)=>void;options:{value:string;label:string}[]}){const id=useId();return <div className="field"><label htmlFor={id}>{label}</label><Select value={value} disabled={disabled} onValueChange={onChange}><SelectTrigger id={id} className="picker"><SelectValue/></SelectTrigger><SelectContent position="popper" className="max-w-[calc(100vw-2rem)]">{options.map(o=><SelectItem value={o.value} key={o.value}>{o.label}</SelectItem>)}</SelectContent></Select></div>;}
export function Bar({value,label,className=''}:{value:number;label:string;className?:string}){return <Progress value={value} aria-label={label} className={`meter ${className}`}/>;}
export function PageHeading({eyebrow,title,description,children}:{eyebrow:string;title:string;description:string;children?:ReactNode}){return <div className="page-heading"><div><p className="eyebrow">{eyebrow}</p><h1><Term text={title}/></h1><p className="muted">{description}</p></div>{children}</div>;}
export function LinkButton({children,onClick}:{children:ReactNode;onClick:()=>void}){return <button className="text-link" onClick={onClick}>{children}<ArrowUpRight size={15}/></button>;}

export function Term({text}:{text:string}){const context=useOptionalSystem();return <>{displayTerm(text,context?.state.preferences.languageMode)}</>;}
