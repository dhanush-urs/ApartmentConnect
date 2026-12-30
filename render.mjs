// Single-instance, temporary Render deployment. No persistent disk or external storage.
import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync, mkdtempSync, readdirSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {api} from './worker/api.mjs'

const expires = Date.parse(process.env.EXPIRES_AT || '2026-12-31T12:30:00Z')
if (!Number.isFinite(expires)) throw Error('Invalid EXPIRES_AT')
const sqlite = new DatabaseSync(mkdtempSync('/tmp/apartmentconnect-')+'/app.db')
sqlite.exec(readFileSync('drizzle/0000_odd_lake.sql','utf8'))
sqlite.exec('CREATE TABLE media (id TEXT PRIMARY KEY, data BLOB)')
const env = {
  RECORD_KEY: randomBytes(32).toString('hex'),
  FIRST_MANAGER: process.env.FIRST_MANAGER,
  DB: {
    prepare(sql) {
      return {bind(...args) {
        const statement = sqlite.prepare(sql)
        return {first:()=>statement.get(...args), all:()=>({results:statement.all(...args)})}
      }}
    },
    batch(items) {
      sqlite.exec('BEGIN')
      try {
        const results = items.map(item=>item.all())
        sqlite.exec('COMMIT')
        return results
      } catch (error) {
        sqlite.exec('ROLLBACK')
        throw error
      }
    }
  },
  BUCKET: {
    put:(k,b)=>sqlite.prepare('INSERT INTO media VALUES(?,?)').run(k,b),
    get(k) {
      const row = sqlite.prepare('SELECT data FROM media WHERE id=?').get(k)
      return row && {arrayBuffer:()=>row.data}
    },
    delete:k=>sqlite.prepare('DELETE FROM media WHERE id=?').run(k)
  }
}

const mime = {css:'text/css',js:'text/javascript',woff2:'font/woff2',webp:'image/webp',svg:'image/svg+xml',txt:'text/plain'}
const assets = new Map()
for (const file of readdirSync('public')) {
  const type = mime[file.split('.').pop()]
  if(type) assets.set('/'+file,[type,readFileSync('public/'+file)])
}
const shell = readFileSync('worker/shell.html','utf8')
  .replace('<body>', '<body><aside class="preview-notice">Temporary preview · Use sample data only. Records may reset on restart.</aside>')
assets.set('/', ['text/html; charset=utf-8', Buffer.from(shell)])
assets.get('/style.css')[1] = Buffer.concat([assets.get('/style.css')[1],Buffer.from('\n.preview-notice{background:#003f38;color:white;text-align:center;font:13px/1.5 system-ui;padding:5px 12px}\n')])

createServer(async (req,res)=>{
  const end=(status,message)=>{res.statusCode=status;res.end(message)}
  try {
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('X-Frame-Options','DENY')
    if(req.url==='/healthz') return end(200,'OK')
    if(Date.now()>=expires) return end(410,'This temporary preview has ended.')
    const host = process.env.RENDER_EXTERNAL_HOSTNAME || req.headers.host
    if(!host || !/^[a-z0-9.-]+(:[0-9]+)?$/i.test(host) || !req.url.startsWith('/')) return end(400)
    const url=new URL('https://'+host+req.url)
    if(!url.pathname.startsWith('/api/')){
      if(!['GET','HEAD'].includes(req.method)) return end(405)
      const asset=assets.get(url.pathname)
      if(!asset) return end(404)
      res.setHeader('Content-Type',asset[0])
      res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'")
      return end(200,asset[1])
    }
    if(!['GET','POST'].includes(req.method)) return end(405)
    const chunks=[]
    let size=0
    for await(const chunk of req){
      size+=chunk.length
      if(size>9000000) return end(413,'{"error":"File too large."}')
      chunks.push(chunk)
    }
    const headers=new Headers()
    for(const k of ['origin','cookie','content-type','x-ac','authorization'])
      if(req.headers[k]) headers.set(k,req.headers[k])
    headers.set('content-length',String(size))
    headers.set('cf-connecting-ip',req.headers['x-forwarded-for']?.split(',').at(-1).trim() || req.socket.remoteAddress)
    if(Date.now()>=expires) return end(410)
    const response=await api(new Request(url,{method:req.method,headers,body:req.method==='POST'?Buffer.concat(chunks):undefined}),env)
    for(const [k,v] of response.headers) if(k!=='set-cookie') res.setHeader(k,v)
    const cookies=response.headers.getSetCookie()
    if(cookies.length) res.setHeader('Set-Cookie',cookies)
    end(response.status,Buffer.from(await response.arrayBuffer()))
  } catch(error) {
    console.error('Request failed',error.name)
    if(!res.headersSent) end(500,'{"error":"Request failed."}')
    else res.destroy()
  }
}).listen(Number(process.env.PORT || 10000),'0.0.0.0',()=>console.log('ApartmentConnect ready'))
