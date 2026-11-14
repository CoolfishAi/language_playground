import {test as base,expect} from '@playwright/test';
import {startRealUseHttp} from './real-use-http';
export {expect};
export const test=base.extend<{productionHttp:Awaited<ReturnType<typeof startRealUseHttp>>;checkConsole:void}>({
 productionHttp:async({},runFixture,info)=>{const server=await startRealUseHttp(info.project.use.baseURL??'http://127.0.0.1:3100');try{await runFixture(server);}finally{await server.close();}},
 baseURL:async({productionHttp},runFixture)=>runFixture(productionHttp.origin),
 checkConsole:[async({page,productionHttp},runFixture)=>{
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(`pageerror: ${error.message}`));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  await runFixture();
  expect(errors.filter(message=>!productionHttp.failures.length || !message.includes('503'))).toEqual([]);
 },{auto:true}],
});
