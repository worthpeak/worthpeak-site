import test from 'node:test';import assert from 'node:assert';import fs from 'node:fs'
const s=fs.readFileSync(new URL('../src/Painel.tsx',import.meta.url),'utf8')
const y=fs.readFileSync(new URL('../../.github/workflows/painel.yml',import.meta.url),'utf8')
test('painel: decimais, variacao rotulada, escala robusta, coleta horaria',()=>{
 assert.ok(!s.includes('maximumFractionDigits:4'));assert.ok(s.includes("no dia"));assert.ok(s.includes('cMin'));assert.ok(s.includes('7200000'));assert.ok(y.includes("cron: '23 * * * *'"))})
