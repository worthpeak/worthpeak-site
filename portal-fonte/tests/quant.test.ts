import test from 'node:test';import assert from 'node:assert'
import {sma,ema,rsi,volatility,maxDrawdown,candles,logReturns} from '../src/quant.ts'
test('quant',()=>{assert.deepEqual(sma([1,2,3,4],2),[null,1.5,2.5,3.5]);assert.equal(ema([10,10,10],5).at(-1),10);assert.equal(rsi(Array.from({length:20},(_,i)=>i+1)).at(-1),100);assert.ok(volatility([100,101,99,102])>0);assert.equal(maxDrawdown([100,120,60]),-50);assert.deepEqual(candles([1,3,2,4],4),[{o:1,h:4,l:1,c:4}]);assert.ok(Math.abs(logReturns([100,100])[0])<1e-12)})
