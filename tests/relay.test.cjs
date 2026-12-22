const {test}=require('node:test')
const assert=require('node:assert/strict')
const {once}=require('node:events')
const {WebSocket}=require('ws')
const {start}=require('../server.cjs')
test('queue, cancellation, private room isolation and allowed messages',{timeout:6000},async t=>{
  const server=start(0)
  await once(server,'listening')
  const sessions=[]
  t.after(()=>{sessions.forEach(s=>s.terminate());server.close()})
  async function client(){
    const s=new WebSocket('ws://127.0.0.1:'+server.address().port+'/pair',{origin:'chrome-extension://abcdefghijklmnopabcdefghijklmnop'})
    sessions.push(s)
    await once(s,'open')
    s.read=async()=>{const [data,bin]=await once(s,'message');return bin?data:JSON.parse(data)}
    s.ask=(type,fields={})=>{const r=s.read();s.send(JSON.stringify({type,...fields}));return r}
    return s
  }
  const a=await client(), b=await client(), c=await client(),d=await client()
  assert.equal((await a.ask('find')).type,'waiting')
  a.close();await once(a,'close')
  const {code}=await b.ask('create')
  assert.equal(code.length,8)
  assert.equal((await c.ask('find')).type,'waiting')
  assert.equal((await d.ask('join',{code:'NOTREAL'})).type,'missing')
  const [host,guest]=await Promise.all([c.read(),d.ask('find')])
  assert.equal(host.host,true);assert.equal(guest.host,false)
  let got=c.read()
  d.send('{"type":"keys","mask":9}')
  d.send('{"type":"keys","mask":3,"other":"ignored"}')
  assert.deepEqual(await got,{type:'keys',mask:3})
  got=d.read();c.send(Buffer.from([1,2,3]));assert.deepEqual(await got,Buffer.from([1,2,3]))
  got=d.read();c.close();assert.equal((await got).type,'ended')
  const e=await client(),f=await client()
  const pair=await Promise.all([b.read(),e.ask('join',{code})])
  assert.equal(pair[0].host,true);assert.equal(pair[1].host,false)
  assert.equal((await f.ask('join',{code})).type,'missing')
  got=b.read();e.send(Buffer.from([1,2]));assert.equal((await got).type,'ended')
})
