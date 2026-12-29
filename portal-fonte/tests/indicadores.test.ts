import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseSgs, anualizarDiaria, juroReal, sgsUrl, focusUrl, parseFocus, proximoCopom, diasAte, heatStyle, COPOM_2027 } from '../src/indicadores.ts'

test('parseSgs descarta futuro (meta Selic datada até o Copom) e lixo', () => {
  const rows = [
    { data: '28/12/2026', valor: '13.75' },
    { data: '27/01/2027', valor: '13.75' },
    { data: 'lixo', valor: '1' },
    { data: '29/12/2026', valor: 'abc' },
  ]
  assert.deepEqual(parseSgs(rows, '2026-12-29'), [{ data: '2026-12-28', valor: 13.75 }])
  assert.deepEqual(parseSgs(null, '2026-12-29'), [])
  assert.deepEqual(parseSgs({ erro: 1 }, '2026-12-29'), [])
})

test('CDI diário anualiza capitalizando 252 dias úteis, não multiplicando', () => {
  const a = anualizarDiaria(0.050788)!
  assert.ok(Math.abs(a - 13.65) < 0.05, String(a))
  assert.notEqual(Math.round(a * 100), Math.round(0.050788 * 252 * 100))
  assert.equal(anualizarDiaria(NaN), null)
})

test('juro real usa divisão, não subtração', () => {
  assert.ok(Math.abs(juroReal(13.75, 4.82)! - 8.52) < 0.01)
  assert.equal(juroReal(10, -100), null)
})

test('URLs SGS e Focus bem formadas (Olinda sem + no filtro)', () => {
  assert.match(sgsUrl(432, '2026-12-29', 400), /bcdata\.sgs\.432\/dados\?formato=json&dataInicial=\d{2}\/\d{2}\/\d{4}&dataFinal=29\/12\/2026/)
  const u = focusUrl('IPCA', 2027)
  assert.ok(u.includes('%20eq%20') && !u.includes('+'), u)
})

test('parseFocus valida mediana, data e futuro', () => {
  const ok = parseFocus({ value: [{ Indicador: 'IPCA', Data: '2026-12-24', DataReferencia: '2027', Mediana: 5.3818, numeroRespondentes: 151 }] }, '2026-12-29')
  assert.deepEqual(ok, { indicador: 'IPCA', data: '2026-12-24', referencia: '2027', mediana: 5.3818, respondentes: 151 })
  assert.equal(parseFocus({ value: [{ Data: '2027-01-01', Mediana: 1 }] }, '2026-12-29'), null)
  assert.equal(parseFocus({}, '2026-12-29'), null)
})

test('Copom 2027: próximo e contagem de dias', () => {
  assert.equal(COPOM_2027.length, 8)
  assert.deepEqual(proximoCopom('2026-12-29'), ['2027-01-26', '2027-01-27'])
  assert.equal(diasAte('2026-12-29', '2027-01-27'), 29)
  assert.equal(proximoCopom('2028-01-01'), null)
})

test('mapa de calor: cor só no texto, fundo nunca pintado', () => {
  assert.equal(heatStyle(0).background, 'transparent')
  assert.equal(heatStyle(NaN).background, 'transparent')
  assert.equal(heatStyle(5).background, 'transparent')
  assert.equal(heatStyle(-5).background, 'transparent')
  assert.equal(heatStyle(0.1).color, '#007a49')
  assert.equal(heatStyle(-3).color, '#c92b38')
})
