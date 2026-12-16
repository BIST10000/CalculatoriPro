import {MODEL as M, simulate,disturbanceNames} from './src/engine.js'
import {toEngineConfig} from './src/input-model.js'
import fs from 'node:fs'
const trials=[],names=M.map(x=>'u'+x.id),cols=names.concat(disturbanceNames.map((_,i)=>'Fak'+(i+1)))
const matrix=M.map(m=>cols.map((_,i)=>{
 const has=t=>t&&(i<28?t.factors.some(([f,j])=>j===i):t.disturbances?.includes(i-28))
 return has(m.positive)?has(m.negative)?'±':'+1':has(m.negative)?'-1':'0'
}))
let csv=[['t',...names].join(';')]
for(let n=1;n<=5;n++){
 const input=JSON.parse(fs.readFileSync('examples/report/current-trial-'+n+'.json')).input
 let pair=[null,1].map(v=>{
 input.fakOverrides[0]=v
 let r=simulate(toEngineConfig(input))
 if(r.rows.length!==80||r.violations.length||r.rows.some(x=>x.values.some(y=>!(y>0&&y<=1))))throw Error('range')
 return r.rows})
 trials.push(pair)
}
console.log(matrix.flat().filter(x=>x==='±').length,matrix.flat().filter(x=>x!=='0').length,trials[0][0][0],matrix[0])
fs.writeFileSync('lab3/data.json',JSON.stringify({trials,names,cols,matrix,M,disturbanceNames}))
fs.writeFileSync('lab3/matrix.csv','\ufeff'+[['Цель',...cols],...matrix.map((r,i)=>[names[i],...r])].map(r=>r.join(';')).join('\n'))

