import { WebSocket } from 'ws';
export const origin='http://127.0.0.1:4195';
export const password='local-fixture-password-not-a-credential';
export const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export async function ticket(port,name='Alice'){
  const response=await fetch(`http://127.0.0.1:${port}/dev-login`,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({name,password})});
  if(!response.ok)throw new Error('ticket failed '+response.status);return (await response.json()).ticket;
}
export async function connect(port,auth,requestOrigin=origin){
  const socket=new WebSocket(`ws://127.0.0.1:${port}/ws`,{origin:requestOrigin});
  const messages=[];socket.on('message',raw=>{messages.push(JSON.parse(raw));if(messages.length>500)messages.shift();});
  await new Promise((resolve,reject)=>{socket.once('open',resolve);socket.once('error',reject);});
  const client={socket,messages,send(data){socket.send(JSON.stringify(data));},async wait(type,predicate=()=>true,timeout=4000){
    const end=Date.now()+timeout;while(Date.now()<end){const index=messages.findIndex(m=>m.type===type&&predicate(m));if(index>=0)return messages.splice(index,1)[0];await delay(10);}throw new Error('timed out: '+type+' '+JSON.stringify(messages.slice(-3)));
  },async close(){if(socket.readyState>1)return;socket.close();await new Promise(resolve=>socket.once('close',resolve));}};
  if(auth){client.send({type:'auth',protocol:1,...auth});client.welcome=await client.wait('welcome');}
  return client;
}
