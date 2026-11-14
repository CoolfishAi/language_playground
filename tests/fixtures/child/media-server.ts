import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import type {BrowserContext,Page} from '@playwright/test';

const paths=new Set(['/fixture/tone.mp3','/fixture/encouragement.mp3']);
export interface FixtureMediaServer {
 requests:string[];
 url(path:string):string;
 hold(path:string):()=>void;
 corrupt(path:string):void;
 close():Promise<void>;
}
const byContext=new WeakMap<BrowserContext,FixtureMediaServer>();
export function bindFixtureMedia(context:BrowserContext,server:FixtureMediaServer):void {byContext.set(context,server);}
export function unbindFixtureMedia(context:BrowserContext):void {byContext.delete(context);}
export function fixtureMediaFor(page:Page):FixtureMediaServer {
 const server=byContext.get(page.context());if(!server)throw new Error('Use the shared child test fixture to install HTTP media');return server;
}
/** Isolated, test-only loopback bytes; never copied into public or published content. */
export async function startFixtureMediaServer():Promise<FixtureMediaServer>{
 const bytes=readFileSync('tests/fixtures/child/test-tone.mp3');const requests:string[]=[];
 const gates=new Map<string,Promise<void>>();const releases=new Set<()=>void>();const corrupted=new Set<string>();
 const server=createServer(async(req,res)=>{
  const path=new URL(req.url??'/','http://fixture').pathname;
  if(!paths.has(path)){res.writeHead(404);res.end();return;}
  requests.push(path);await gates.get(path);if(res.destroyed)return;
  const body=corrupted.has(path)?Buffer.from('invalid diagnostic media'):bytes;
  const headers={'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Cache-Control':'no-store','Access-Control-Allow-Origin':'*'};
  if(req.method!=='GET' && req.method!=='HEAD'){res.writeHead(405);res.end();return;}
  const range=req.headers.range;
  if(range){
   const match=/^bytes=(\d+)-(\d*)$/.exec(range);const start=match?Number(match[1]):NaN;const end=match?.[2]?Math.min(Number(match[2]),body.length-1):body.length-1;
   if(!Number.isSafeInteger(start)||start<0||start>end||start>=body.length){res.writeHead(416,{...headers,'Content-Range':`bytes */${body.length}`});res.end();return;}
   res.writeHead(206,{...headers,'Content-Range':`bytes ${start}-${end}/${body.length}`,'Content-Length':end-start+1});res.end(req.method==='HEAD'?undefined:body.subarray(start,end+1));
  }else{res.writeHead(200,{...headers,'Content-Length':body.length});res.end(req.method==='HEAD'?undefined:body);}
 });
 await new Promise<void>((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',()=>{server.off('error',reject);resolve();});});
 const address=server.address();if(!address||typeof address==='string')throw new Error('Expected an ephemeral TCP port');
 const origin=`http://127.0.0.1:${address.port}`;
 return{
  requests,url(path){if(!paths.has(path))throw new Error('Unknown fixture media path');return origin+path;},
  hold(path){if(!paths.has(path)||gates.has(path))throw new Error('Invalid media gate');let done=()=>{};const promise=new Promise<void>(resolve=>{done=resolve;});gates.set(path,promise);const release=()=>{done();gates.delete(path);releases.delete(release);};releases.add(release);return release;},
  corrupt(path){if(!paths.has(path))throw new Error('Unknown fixture media path');corrupted.add(path);},
  async close(){for(const release of releases)release();await new Promise<void>((resolve,reject)=>{server.close(error=>error?reject(error):resolve());server.closeAllConnections();});},
 };
}
