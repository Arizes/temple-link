const http = require('node:http')
const { randomInt } = require('node:crypto')
const { WebSocketServer, WebSocket } = require('ws')

function start(port = Number(process.env.PORT || 8787), bind = process.env.HOST || '127.0.0.1') {
  const waiting = new Set()
  const rooms = new Map()
  const server = http.createServer((req, res) => {
    res.writeHead(req.url === '/health' ? 200 : 404, {'Content-Type':'text/plain'})
    res.end(req.url === '/health' ? 'Temple Link ready\n' : 'Not found\n')
  })
  const sockets = new WebSocketServer({ noServer:true, maxPayload:256*1024, perMessageDeflate:false })
  server.on('upgrade', (req, socket, head) => {
    if (req.url !== '/pair' || sockets.clients.size >= 128 ||
        !/^chrome-extension:\/\/[a-p]{32}$/.test(req.headers.origin || '')) return socket.destroy()
    sockets.handleUpgrade(req,socket,head,ws=>sockets.emit('connection',ws))
  })
  function send(ws,type,data={}) {
    if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({type,...data}))
  }
  function leave(ws) {
    waiting.delete(ws)
    if (ws.room) rooms.delete(ws.room)
    ws.room = null
    const peer = ws.peer
    ws.peer = null
    if (peer) {
      peer.peer = null
      send(peer,'ended')
      peer.close(1000)
    }
  }
  function pair(host,guest) {
    waiting.delete(host)
    if (host.room) rooms.delete(host.room)
    host.room = null
    host.peer = guest
    guest.peer = host
    host.host = true
    guest.host = false
    send(guest,'matched',{host:false})
    send(host,'matched',{host:true})
  }
  sockets.on('connection', ws=>{
    ws.alive = true
    ws.on('pong',()=>ws.alive=true)
    ws.on('close',()=>leave(ws))
    ws.on('error',()=>ws.terminate())
    let since=Date.now(),count=0,bytes=0
    ws.on('message',(buf,binary)=>{
      if(Date.now()-since>=1000) {since=Date.now(); count=bytes=0}
      bytes+=buf.length
      if (++count>100 || bytes>1500000) return ws.terminate()
      const peer = ws.peer
      if (binary) {
        if (!peer || !ws.host || buf.length<2 || buf[0]>1) return ws.terminate()
        if (peer.readyState!==WebSocket.OPEN) return
        if (peer.bufferedAmount>300000) { ws.skip=true; return }
        if (ws.skip && buf[0]!==1) return
        ws.skip=false
        peer.send(buf)
        return
      }
      if (buf.length>128) return ws.terminate()
      let msg
      try {msg=JSON.parse(buf.toString())} catch {return ws.terminate()}
      if (!msg || typeof msg.type!=='string') return ws.terminate()
      if (peer) {
        if (!ws.host && msg.type==='keys' && Number.isInteger(msg.mask) && msg.mask>=0 && msg.mask<8) {
          send(peer,'keys',{mask:msg.mask})
        }
        return
      }
      if (waiting.has(ws) || ws.room) return
      if (msg.type==='find') {
        for (const other of waiting) {
          if (other.readyState===WebSocket.OPEN) return pair(other,ws)
          waiting.delete(other)
        }
        waiting.add(ws)
        send(ws,'waiting')
      } else if (msg.type==='create') {
        const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
        do {ws.room=Array.from({length:8},()=>alphabet[randomInt(alphabet.length)]).join('')}
        while(rooms.has(ws.room))
        rooms.set(ws.room,ws)
        send(ws,'created',{code:ws.room})
      } else if(msg.type==='join') {
        const host=rooms.get(msg.code)
        if (!host || host.readyState!==WebSocket.OPEN) return send(ws,'missing')
        pair(host,ws)
      }
    })
  })
  const timer=setInterval(()=>{
    for (const ws of sockets.clients) {
      if (!ws.alive) ws.terminate()
      else {ws.alive=false; ws.ping(); if(!ws.peer)send(ws,'keepalive')}
    }
  },15000)
  server.on('close',()=>clearInterval(timer))
  server.listen(port,bind,()=>console.log('Temple Link running on '+bind+':'+server.address().port+'\nLeave this window open during play.'))
  return server
}
function run() {
  const interfaces=Object.values(require('node:os').networkInterfaces()).flat()
    .filter(n=>n.family==='IPv4'&&!n.internal)
  const lan=process.argv.includes('--lan')
  const vpn=process.argv.includes('--tailscale')
  let bind=process.env.HOST||'127.0.0.1'
  if(lan||vpn){
    const range=vpn?/^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./:/^(192\.168|10\.\d+|172\.(1[6-9]|2\d|3[01]))\./
    const address=interfaces.find(n=>range.test(n.address))
    if(!address){console.error('No matching network found. Check the connection.');process.exitCode=1;return}
    bind=address.address
  }
  const server=start(undefined,bind)
  server.on('listening',()=>console.log('\nEnter this address under Matchmaking server on both computers\n\nws://'+bind+':'+server.address().port+'/pair\n'))
  server.on('error',e=>{console.error(e.code==='EADDRINUSE'?'This server is already running.':e.message);process.exit(1)})
}
if (require.main === module || require('node:sea').isSea()) run()
module.exports={start}
