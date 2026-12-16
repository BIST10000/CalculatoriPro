import React,{useState} from 'react'
import {MODEL,disturbanceNames} from './engine.js'
import LineChart from './LineChart.jsx'
const names=MODEL.map(m=>'u'+m.id)
const cols=names.concat(disturbanceNames.map((_,i)=>'Fak'+(i+1)))
const matrix=MODEL.map(m=>cols.map((_,i)=>{
 const has=t=>t&&(i<28?t.factors.some(([,j])=>j===i):t.disturbances?.includes(i-28))
 return has(m.positive)?'+1':has(m.negative)?'−1':'0'
}))
export function Links({download}){
 const [j,set]=useState(0)
 const groups=['+1','−1'].map(s=>cols.filter((_,k)=>matrix[j][k]===s))
 const h=Math.max(...groups.map(a=>a.length),1)*34+20
 return <section className="card">
 <div className="section-title"><h2>Причинно-следственные связи</h2>
 <button onClick={()=>download('matrix.csv','\ufeff'+[['Цель',...cols],...matrix.map((r,i)=>[names[i],...r])].map(r=>r.join(';').replaceAll('−','-')).join('\n'),'text/csv')}>Скачать матрицу</button></div>
 <select aria-label="Цель графа" value={j} onChange={e=>set(+e.target.value)}>{MODEL.map((m,i)=><option key={i} value={i}>{names[i]} · {m.label}</option>)}</select>
 <svg role="img" aria-label="Входящие связи" viewBox={'0 0 900 '+h} style={{width:'100%',maxHeight:550}}>
 {groups.map((a,i)=>a.map((name,k)=>{
 const x=i?730:170,y=27+k*34,c=i?'#ac501e':'#087b6d',end=i?495:405
 return <g key={name}><title>{(MODEL[cols.indexOf(name)]?.label||disturbanceNames[cols.indexOf(name)-28])}</title>
 <path d={'M'+x+' '+y+' L'+end+' '+h/2+' m'+(i?9:-9)+' -5 l'+(i?-9:9)+' 5 l'+(i?9:-9)+' 5'} fill="none" stroke={c} strokeWidth="2"/>
 <text x={i?795:105} y={y+5} fill={c} textAnchor="middle">{name} ({i?'−':'+'})</text></g>
 }))}
 <text x="450" y={h/2+6} textAnchor="middle" fontWeight="bold">{names[j]}</text></svg>
 <details><summary>Матрица связей · 28 × 34</summary><p className="hint">Строки — цели, столбцы — источники. Знак соответствует слагаемому уравнения. Функции F127–F187 равны единице.</p>
 <div className="table-wrap"><table><thead><tr>{['Цель',...cols].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{matrix.map((r,i)=><tr key={i}><td>{names[i]}</td>{r.map((v,k)=><td key={k} style={{color:v==='0'?'#899aa6':v==='+1'?'#087b6d':'#ac501e'}}>{v}</td>)}</tr>)}</tbody></table></div></details></section>
}
export function Plans({result,download,format}){
 const [j,set]=useState(0)
 const b=result.alt
 const rows=result.rows.map((r,i)=>({t:r.t,values:[r.values[j],b.rows[i].values[j]]}))
 const exportBoth=()=>download('plans.csv','\ufeff'+[['План','t',...names],...[result,b].flatMap((a,k)=>a.rows.map(r=>[k?'B':'A',r.t,...r.values]))].map(r=>r.join(';')).join('\r\n'),'text/csv')
 return <section className="card plans"><div className="section-title"><h2>Сравнение планов</h2><button onClick={exportBoth}>Скачать оба плана</button></div>
 <p className="hint">План A использует введённые параметры. В плане B опыт разработчиков Fak1 равен 1 на всём интервале. Остальные параметры совпадают.</p>
 <select aria-label="Сравнить показатель" value={j} onChange={e=>set(+e.target.value)}>{MODEL.map((m,i)=><option key={i} value={i}>{names[i]} · {m.label}</option>)}</select>
 <div className="table-wrap"><table><thead><tr><th>При t = 1</th><th>План A</th><th>План B</th><th>Разность B − A</th></tr></thead><tbody>
 {[[names[j],result.final[j],b.final[j]],['Z = (1 − u₅)²',(1-result.final[0])**2,(1-b.final[0])**2]].map(([label,x,y])=><tr key={label}><td>{label}</td><td>{format(x)}</td><td>{format(y)}</td><td>{format(y-x)}</td></tr>)}</tbody></table></div>
 <LineChart rows={rows} series={['A','B'].map((s,index)=>({index,shortLabel:s,label:'План '+s+' · '+names[j]}))} title="Сравнение планов" bounded/>
 </section>
}
