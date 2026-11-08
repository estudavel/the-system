/** Cloudflare Worker entry point for the vinext-starter template. */
import {secureResponse} from '../lib/cloud/security-headers';
import handler from "vinext/server/app-router-entry";

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };

}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/_vinext/image')return secureResponse(new Response('Not found',{status:404}),request.url);

    return secureResponse(await handler.fetch(request, env, ctx),request.url);
  },
};

export default worker;
