(function build(){
const fs=require('node:fs')
let endpoint=''
if(process.env.GAME_SERVER_URL?.trim()){
 const u=new URL(process.env.GAME_SERVER_URL.trim())
 if(!['https:','wss:'].includes(u.protocol)||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw Error('GAME_SERVER_URL must be an HTTPS or WSS server origin without credentials or path')
 endpoint='wss://'+u.host+'/'
}
fs.cpSync('game','dist',{recursive:true})
// Use only Vercel's same-origin analytics paths, never the full build configuration.
let analytics
try {
 analytics=JSON.parse(process.env.VERCEL_OBSERVABILITY_CLIENT_CONFIG||'{}')?.analytics
} catch { console.warn('Using standard Web Analytics paths') }
const paths={}
for(const key of ['scriptSrc','viewEndpoint','eventEndpoint','sessionEndpoint']){
 const value=analytics?.[key]
 if(typeof value==='string'&&/^\/(?!\/)[^\\\s]+$/.test(value))paths[key]=value
}
function loadAnalytics(paths){
 if(location.protocol!=='https:')return
 window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)}
 window.va('beforeSend',event=>{
  // Keep invitation codes and random return-to-menu IDs out of the dashboard.
  const url=new URL(event.url,location.origin)
  url.searchParams.delete('room')
  url.searchParams.delete('home')
  url.hash=''
  return {...event,url:url.href}
 })
 const script=document.createElement('script')
 script.async=true
 script.src=paths.scriptSrc||'/_vercel/insights/script.js'
 for(const key of ['viewEndpoint','eventEndpoint','sessionEndpoint']){
  if(paths[key])script.dataset[key]=paths[key]
 }
 document.head.appendChild(script)
}
const config='window.LD_SERVER='+JSON.stringify(endpoint)+';\n'
fs.writeFileSync('dist/config.js',config+'('+loadAnalytics.toString()+')('+JSON.stringify(paths)+');\n')
console.log(endpoint?'Online rooms enabled':'Solo mode only')
})()
