// Matemática quantitativa WorthPeak — funções puras, testadas.
// Retornos log, SMA, EMA, RSI (Wilder), volatilidade, drawdown, VaR histórico, Sharpe.
export const clean=(v:number[])=>v.filter(x=>Number.isFinite(x)&&x>0)
export const logReturns=(v:number[])=>{const c=clean(v);return c.slice(1).map((x,i)=>Math.log(x/c[i]))}
export const sma=(v:number[],n:number)=>v.map((_,i)=>i<n-1?null:v.slice(i-n+1,i+1).reduce((a,b)=>a+b,0)/n)
export const ema=(v:number[],n:number)=>{const k=2/(n+1);let e=v[0];return v.map((x,i)=>{e=i?x*k+e*(1-k):x;return e})}
export function rsi(v:number[],n=14){if(v.length<=n)return v.map(()=>null);let g=0,l=0;for(let i=1;i<=n;i++){const d=v[i]-v[i-1];d>0?g+=d:l-=d}g/=n;l/=n;const out:(number|null)[]=Array(n).fill(null);out.push(l===0?100:100-100/(1+g/l));for(let i=n+1;i<v.length;i++){const d=v[i]-v[i-1];g=(g*(n-1)+Math.max(d,0))/n;l=(l*(n-1)+Math.max(-d,0))/n;out.push(l===0?100:100-100/(1+g/l))}return out}
export const stdev=(v:number[])=>{if(v.length<2)return 0;const m=v.reduce((a,b)=>a+b,0)/v.length;return Math.sqrt(v.reduce((a,b)=>a+(b-m)**2,0)/(v.length-1))}
export const volatility=(v:number[],periodsPerYear=252)=>stdev(logReturns(v))*Math.sqrt(periodsPerYear)*100
export function maxDrawdown(v:number[]){let peak=-Infinity,mdd=0;for(const x of clean(v)){peak=Math.max(peak,x);mdd=Math.min(mdd,x/peak-1)}return mdd*100}
export function historicalVaR(v:number[],conf=0.95){const r=logReturns(v).sort((a,b)=>a-b);if(!r.length)return 0;const i=Math.max(0,Math.floor((1-conf)*r.length));return Math.max(0,-r[i]*100)}
export function sharpe(v:number[],periodsPerYear=252){const r=logReturns(v),s=stdev(r);if(!s)return 0;return r.reduce((a,b)=>a+b,0)/r.length/s*Math.sqrt(periodsPerYear)}
export type Candle={o:number;h:number;l:number;c:number}
export function candles(v:number[],per=4):Candle[]{const c=clean(v),out:Candle[]=[];for(let i=0;i<c.length;i+=per){const g=c.slice(i,i+per);out.push({o:g[0],h:Math.max(...g),l:Math.min(...g),c:g[g.length-1]})}return out}
export const supportResistance=(v:number[])=>{const c=clean(v);return{suporte:Math.min(...c),resistencia:Math.max(...c)}}
// Mega Brain: MACD, Bollinger, Sortino, Calmar, Expected Shortfall, correlação/beta, CAGR, retorno real, juros compostos.
export function macd(v:number[],fast=12,slow=26,signal=9){const ef=ema(v,fast),es=ema(v,slow),line=v.map((_,i)=>ef[i]-es[i]),sig=ema(line,signal);return{line,signal:sig,hist:line.map((x,i)=>x-sig[i])}}
export function bollinger(v:number[],n=20,k=2){const m=sma(v,n);return v.map((_,i)=>{if(i<n-1)return null;const s=stdev(v.slice(i-n+1,i+1));return{mid:m[i]!,upper:m[i]!+k*s,lower:m[i]!-k*s}})}
export function sortino(v:number[],ppy=252){const r=logReturns(v),down=r.filter(x=>x<0);if(!down.length)return 0;const dd=Math.sqrt(down.reduce((a,b)=>a+b*b,0)/r.length);return dd?r.reduce((a,b)=>a+b,0)/r.length/dd*Math.sqrt(ppy):0}
export function calmar(v:number[],ppy=252){const c=clean(v);if(c.length<2)return 0;const ann=Math.pow(c[c.length-1]/c[0],ppy/(c.length-1))-1,dd=Math.abs(maxDrawdown(v))/100;return dd?ann/dd:0}
export function expectedShortfall(v:number[],conf=0.95){const r=logReturns(v).sort((a,b)=>a-b);if(!r.length)return 0;const n=Math.max(1,Math.floor((1-conf)*r.length));return Math.max(0,-r.slice(0,n).reduce((a,b)=>a+b,0)/n*100)}
export function correlation(a:number[],b:number[]){const ra=logReturns(a),rb=logReturns(b),n=Math.min(ra.length,rb.length);if(n<2)return 0;const x=ra.slice(-n),y=rb.slice(-n),mx=x.reduce((s,v)=>s+v,0)/n,my=y.reduce((s,v)=>s+v,0)/n;let num=0,dx=0,dy=0;for(let i=0;i<n;i++){num+=(x[i]-mx)*(y[i]-my);dx+=(x[i]-mx)**2;dy+=(y[i]-my)**2}return dx&&dy?num/Math.sqrt(dx*dy):0}
export const beta=(a:number[],b:number[])=>{const s=stdev(logReturns(b));return s?correlation(a,b)*stdev(logReturns(a))/s:0}
export const cagr=(start:number,end:number,years:number)=>start>0&&years>0?(Math.pow(end/start,1/years)-1)*100:0
export const realReturn=(nominal:number,inflation:number)=>((1+nominal)/(1+inflation)-1)*100
export const compound=(pv:number,rate:number,n:number)=>pv*Math.pow(1+rate,n)
export const pctChange=(cur:number,prev:number)=>prev?((cur/prev)-1)*100:0
