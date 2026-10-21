import type { Metadata, Viewport } from 'next';
import './globals.css';
import {productTitle} from '@/lib/system/product-releases';
export const metadata:Metadata={title:productTitle,description:'Seu centro de estudos, consistência e evolução. Matérias, questões, revisões e recompensas em um só sistema.',icons:{icon:'/favicon.svg'}};
export const viewport:Viewport={width:'device-width',initialScale:1,viewportFit:'cover',themeColor:'#080e1a'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="pt-BR" className="dark"><body><a href="#main-content" className="skip-link">Pular para o conteúdo</a>{children}</body></html>;}
