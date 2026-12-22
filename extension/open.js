chrome.action.onClicked.addListener(()=>chrome.tabs.create({
  url:'https://www.coolmathgames.com/0-fireboy-and-water-girl-in-the-forest-temple'
}))

chrome.runtime.onConnect.addListener(port=>{
  if(port.name!=='pair' || port.sender?.frameId!==0 ||
    !port.sender.url.startsWith('https://www.coolmathgames.com/0-fireboy-and-water-girl-in-the-forest-temple'))return port.disconnect()
  let socket,alive=true
  function send(message){if(alive)port.postMessage(message)}
  port.onDisconnect.addListener(()=>{alive=false;socket?.close()})
  port.onMessage.addListener(msg=>{
    if(!socket){
      try{
        const url=new URL(msg.address)
        if(url.protocol!=='wss:' && !(url.protocol==='ws:' && /^(localhost|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d+\.\d+|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(url.hostname)))throw Error()
        socket=new WebSocket(url)
        socket.binaryType='arraybuffer'
        socket.onopen=()=>send({open:true})
        socket.onclose=()=>{if(alive)port.disconnect()}
        socket.onmessage=e=>{
          if(typeof e.data==='string')send({text:e.data})
          else send({video:new Uint8Array(e.data).toBase64()})
        }
      }catch{port.disconnect()}
    }else if(socket.readyState===1){
      if(msg.video)socket.send(Uint8Array.fromBase64(msg.video))
      else if(msg.text)socket.send(msg.text)
      send({buffered:socket.bufferedAmount})
    }
  })
})
