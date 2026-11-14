import {createServer,request} from 'node:http';

/** Forward the unchanged production app, including native media Range requests. */
export async function startRealUseHttp(upstreamOrigin:string):Promise<{origin:string;failAudio:(path:string)=>void;failNextAudio:(path:string)=>void;clearAudioFailure:()=>void;failures:string[];close:()=>Promise<void>}>{
 const upstream=new URL(upstreamOrigin);if(upstream.protocol!=='http:' || !['127.0.0.1','localhost'].includes(upstream.hostname))throw new Error('QA proxy is loopback only');
 let blocked:string|null=null;let remaining=Infinity;const failures:string[]=[];
 const server=createServer((req,res)=>{
  const path=new URL(req.url??'/',upstream);if(blocked && path.pathname===blocked && remaining>0){remaining--;failures.push(path.pathname);res.writeHead(503,{'Content-Type':'audio/mpeg','Cache-Control':'no-store'});res.end();return;}
  const remote=request(path,{method:req.method,headers:{...req.headers,host:upstream.host}},response=>{res.writeHead(response.statusCode??502,{...response.headers,'cache-control':'no-store'});response.pipe(res);response.on('error',()=>res.destroy());});
  remote.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end();});req.pipe(remote);req.on('aborted',()=>remote.destroy());res.on('close',()=>{if(!res.writableEnded)remote.destroy();});
 });
 await new Promise<void>((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',()=>{server.off('error',reject);resolve();});});const address=server.address();if(!address || typeof address==='string')throw new Error('Missing proxy port');
 const fail=(path:string,count:number):void=>{if(!path.startsWith('/') || !new URL(path,upstream).pathname.endsWith('.mp3'))throw new Error('Expected actual MP3 path');blocked=new URL(path,upstream).pathname;remaining=count;};
 return {origin:`http://127.0.0.1:${address.port}`,failAudio(path){fail(path,Infinity);},failNextAudio(path){fail(path,1);},clearAudioFailure(){blocked=null;remaining=0;},failures,close:()=>new Promise<void>((resolve,reject)=>{server.close(error=>error?reject(error):resolve());server.closeAllConnections();})};
}
