(function build(){
const fs=require('node:fs')
let endpoint=''
if(process.env.GAME_SERVER_URL?.trim()){
 const u=new URL(process.env.GAME_SERVER_URL.trim())
 if(!['https:','wss:'].includes(u.protocol)||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw Error('GAME_SERVER_URL must be an HTTPS or WSS server origin without credentials or path')
 endpoint='wss://'+u.host+'/'
}
fs.cpSync('game','dist',{recursive:true})
fs.writeFileSync('dist/config.js','window.LD_SERVER='+JSON.stringify(endpoint)+';\n')
console.log(endpoint?'Online rooms enabled':'Solo mode only')
})()
