'use client';
import {useEffect,useState} from 'react';
import {Pause,Play} from 'lucide-react';
export function LoginBackdrop(){
 const [paused,setPaused]=useState(false);
 useEffect(()=>{try{setPaused(localStorage.getItem('the-system:login-motion')==='paused');}catch{}},[]);
 return <><div className={`login-portal-background ${paused?'is-paused':''}`} aria-hidden="true"><div className="login-portal-halo"/><div className="login-portal-ring outer"/><div className="login-portal-ring middle"/><div className="login-portal-ring inner"/></div><button className="login-motion-toggle" type="button" aria-label={paused?'Continuar animação':'Pausar animação'} title={paused?'Continuar animação':'Pausar animação'} onClick={()=>{setPaused(!paused);try{localStorage.setItem('the-system:login-motion',paused?'running':'paused');}catch{}}}>{paused?<Play size={15} aria-hidden="true"/>:<Pause size={15} aria-hidden="true"/>}</button></>;
}
