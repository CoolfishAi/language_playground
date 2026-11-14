// @vitest-environment node
import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {startFixtureMediaServer} from '../../fixtures/child/media-server';

it('serves the actual synthetic MP3 through loopback HTTP with correct ranges and no route interception',async()=>{
 const server=await startFixtureMediaServer();
 try{
  const expected=readFileSync('tests/fixtures/child/test-tone.mp3');
  const whole=await fetch(server.url('/fixture/tone.mp3'));expect(whole.status).toBe(200);expect(Buffer.from(await whole.arrayBuffer())).toEqual(expected);
  const part=await fetch(server.url('/fixture/tone.mp3'),{headers:{Range:'bytes=0-15'}});expect(part.status).toBe(206);expect(part.headers.get('content-range')).toBe(`bytes 0-15/${expected.length}`);expect(Buffer.from(await part.arrayBuffer())).toEqual(expected.subarray(0,16));
  const invalid=await fetch(server.url('/fixture/tone.mp3'),{headers:{Range:'bytes=999999-'}});expect(invalid.status).toBe(416);
  expect((await fetch(new URL('/not-a-fixture',server.url('/fixture/tone.mp3')))).status).toBe(404);
 }finally{await server.close();}
});
it('holds requests until released, injects decode failure, and cleans all sockets on close',async()=>{
 const server=await startFixtureMediaServer();const release=server.hold('/fixture/tone.mp3');
 try{
  let completed=false;const pending=fetch(server.url('/fixture/tone.mp3')).then(r=>{completed=true;return r;});
  await new Promise(resolve=>setTimeout(resolve,40));expect(completed).toBe(false);release();expect((await pending).ok).toBe(true);
  server.corrupt('/fixture/tone.mp3');const broken=await fetch(server.url('/fixture/tone.mp3'));expect(broken.status).toBe(200);expect(await broken.text()).toBe('invalid diagnostic media');
  expect(server.requests.filter(p=>p==='/fixture/tone.mp3').length).toBe(2);
 }finally{release();await server.close();}
 await expect(fetch(server.url('/fixture/tone.mp3'))).rejects.toThrow();
});
