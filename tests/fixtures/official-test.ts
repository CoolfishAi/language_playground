import {test as base,expect} from '@playwright/test';
import {startRealUseHttp} from './real-use-http';
export {expect};
export const test=base.extend<{productionHttp:Awaited<ReturnType<typeof startRealUseHttp>>;checkConsole:void}>({
 productionHttp:async({},runFixture,info)=>{const server=await startRealUseHttp(info.project.use.baseURL??'http://127.0.0.1:3100');try{await runFixture(server);}finally{await server.close();}},
 baseURL:async({productionHttp},runFixture)=>runFixture(productionHttp.origin),
 checkConsole:[async({page,productionHttp},runFixture)=>{
  const pageErrors:string[]=[];
  const consoleErrors:{text:string;url:string}[]=[];
  const unavailableResponses=new Set<string>();
  page.on('pageerror',error=>pageErrors.push(error.message));
  page.on('response',response=>{if(response.status()===503)unavailableResponses.add(response.url());});
  page.on('console',message=>{if(message.type()==='error')consoleErrors.push({text:message.text(),url:message.location().url});});
  await runFixture();
  expect(pageErrors).toEqual([]);
  const isInjectedAudioFailure=({text,url}:{text:string;url:string}):boolean=>{
   if(!/^Failed to load resource: the server responded with a status of 503\b/.test(text) || !unavailableResponses.has(url))return false;
   try{const resource=new URL(url);return resource.origin===productionHttp.origin && resource.pathname.endsWith('.mp3') && productionHttp.failures.includes(resource.pathname);}catch{return false;}
  };
  expect(consoleErrors.filter(message=>!isInjectedAudioFailure(message))).toEqual([]);
 },{auto:true}],
});
