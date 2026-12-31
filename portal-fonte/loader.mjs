import {registerHooks} from 'node:module'
import {transformSync} from 'esbuild'
import {readFileSync,existsSync} from 'node:fs'
registerHooks({resolve(s,c,n){if(s.startsWith('.'))for(let ext of ['.ts','.tsx'])if(existsSync(new URL(s+ext,c.parentURL)))return n(s+ext,c);return n(s,c)},load(u,c,n){if(/\.(tsx?|json)$/.test(u)&&!u.includes('node_modules'))return {shortCircuit:true,format:'module',source:transformSync(readFileSync(new URL(u)),{loader:u.split('.').pop(),jsx:'automatic',format:'esm'}).code};return n(u,c)}})
