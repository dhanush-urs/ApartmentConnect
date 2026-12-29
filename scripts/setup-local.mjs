import {randomBytes} from 'node:crypto'
import {writeFileSync} from 'node:fs'
const key = randomBytes(32).toString('hex')
const activation = randomBytes(24).toString('base64url')
writeFileSync('.dev.vars', 'RECORD_KEY='+key+'\nFIRST_MANAGER='+activation+'\n', {flag:'wx',mode:0o600})
console.log('Local credentials created. Read FIRST_MANAGER in .dev.vars to activate the first manager. Never commit this file.')
