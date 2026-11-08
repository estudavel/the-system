import type { NextConfig } from "next";
import {securityHeaders} from "./lib/cloud/security-headers";
const nextConfig: NextConfig = {images:{unoptimized:true},async headers(){return [{source:"/:path*",headers:Object.entries(securityHeaders).map(([key,value])=>({key,value}))}];}};
export default nextConfig;
