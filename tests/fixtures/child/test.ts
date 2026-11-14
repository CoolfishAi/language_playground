import { test as base, expect } from '@playwright/test';
import {startFixtureMediaServer,bindFixtureMedia,unbindFixtureMedia,type FixtureMediaServer} from './media-server';
export { expect };
export const test = base.extend<{ checkConsole: void; fixtureMedia:FixtureMediaServer }>({
 fixtureMedia:async({context},runFixture)=>{const server=await startFixtureMediaServer();bindFixtureMedia(context,server);try{await runFixture(server);}finally{unbindFixtureMedia(context);await server.close();}},
 checkConsole: [async ({page,fixtureMedia}, use, testInfo) => {
  void fixtureMedia;
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(`pageerror: ${error.message}`));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await use();
  const unexpected = testInfo.title === '音频失败时仍可作答' ? errors.filter(message => !message.includes('net::ERR_FAILED')) : errors;
  expect(unexpected).toEqual([]);
 }, {auto:true}],
});
