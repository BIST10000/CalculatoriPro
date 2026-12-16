import React, { useRef, useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { MODEL, disturbanceNames, disturbances, csv } from './engine.js';
import {Links,Plans} from './Lab3.jsx';
import trials from './trials.json';
import { inputPreset, validateInput, toEngineConfig, capitalizeLabel } from './input-model.js';
import ParameterForm from './ParameterForm.jsx';
import LineChart from './LineChart.jsx';
import ModelTheory from './ModelTheory.jsx';
import { radarPosition, radarRatio, radarMaxima } from './chart-geometry.js';

const format = value => Number(value).toLocaleString('ru-RU', {maximumFractionDigits: Math.abs(value)<1e-6 ? 12 : 6, useGrouping:false});
function download(name, content, type) {
  const url=URL.createObjectURL(new Blob([content],{type}));
  const a=document.createElement('a'); a.href=url; a.download=name; a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function Radar({snapshot,reference,maxima,title}) {
  const scale={low:0,high:1};
  const position=(i,ratio)=>radarPosition(i,ratio).map(v=>140+(v-140)*1.4);
  const polygon=values=>values.map((value,i)=>position(i,radarRatio(value,scale)).join(',')).join(' ');
  const ticks=Array.from({length:11},(_,i)=>i/10);
  const labels=MODEL.map((m,i)=>{
    const p=position(i,1), dx=p[0]-140, dy=p[1]-140;
    const distance=Math.hypot(dx,dy);
    return {m,i,p,x:p[0]+dx/distance*14,y:p[1]+dy/distance*14};
  });
  return <div className="radar classic-radar"><h3>{title} <small>t = {format(snapshot.t)}</small></h3>
    <div className="snapshot-legend"><span>━━ Начальные значения (сплошная)</span>{snapshot.t!==0&&<span>┄┄ Текущие значения (пунктир)</span>}<span className="radar-max-legend">━━ Максимум за расчёт</span></div>
    <svg viewBox="-140 -65 560 425" role="img" aria-label={title}>
      {ticks.map((ratio,i)=><g key={ratio} className="radar-tick"><circle cx="140" cy="140" r={140*ratio} fill="none" stroke="#cbd2d9"/><text x={145+99*ratio} y={137-99*ratio} style={{paintOrder:'stroke',stroke:'white',strokeWidth:2}}>{format(scale.low+ratio*(scale.high-scale.low))}</text></g>)}
      {labels.map(({m,i,p,x,y})=><g key={m.id} data-axis={m.id}><line x1="140" y1="140" x2={p[0]} y2={p[1]} stroke="#d9dde2"/><text x={x} y={y-1} textAnchor="middle">u<tspan baselineShift="sub" fontSize="75%">{m.id}</tspan></text></g>)}
      <polygon className="radar-maxima" points={polygon(maxima)} fill="none" stroke="#d06622" strokeWidth="2.5" strokeDasharray="3 3"/>
      {snapshot.t!==0&&<polygon className="radar-initial" points={polygon(reference.values)} fill="none" stroke="#000" strokeWidth="1.5"/>}
      <polygon className="radar-values" points={polygon(snapshot.values)} fill="none" stroke="#000" strokeWidth="1.5" strokeDasharray={snapshot.t===0?undefined:'7 4'}/>
    </svg><p>Шкала от 0 до 1 с шагом 0,1. Сплошной контур — начальное состояние, пунктирный — текущее. Центр соответствует нулю.</p></div>;
}
const workerUrl=URL.createObjectURL(new Blob([WORKER_SOURCE],{type:'text/javascript'}));
function App() {
  const [config,setConfig]=useState(()=>validateInput(trials[0]));
  const [tab,setTab]=useState('parameters'),[result,setResult]=useState(null),[dirty,setDirty]=useState(false);
  const [error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [selected,setSelected]=useState([0,1,2,3,4,5]);
  const [snapshotIndex,setSnapshotIndex]=useState(0);
  const worker=useRef(null),fileInput=useRef(null);
  useEffect(()=>()=>worker.current?.terminate(),[]);
  const change=updater=>{document.getElementById('preset').value='';setConfig(c=>typeof updater==='function'?updater(c):updater);setDirty(true);setError('');};
  const loadPreset=name=>{worker.current?.terminate();setBusy(false);change(name.startsWith('trial')?validateInput(trials[+name.slice(5)]):inputPreset(name));document.getElementById('preset').value=name;setResult(null);setTab('parameters');};
  const run=()=>{
    try{
      const numeric=toEngineConfig(config);
      setBusy(true);setError('');worker.current?.terminate();
      const w=new Worker(workerUrl);worker.current=w;
      w.onmessage=({data})=>{setBusy(false);w.terminate();if(data.error){setError(data.error);return;}setResult(data.result);setSnapshotIndex(0);setDirty(false);setTab('results');};
      w.onerror=()=>{setBusy(false);w.terminate();setError('Не удалось выполнить расчёт. Перезапустите приложение и повторите попытку.');};
      w.postMessage(numeric);
    }catch(e){setError(e.message);}
  };
  const importFile=async e=>{
    const file=e.target.files[0];if(!file)return;
    try{if(file.size>500000)throw Error('Файл сценария слишком большой.');const data=JSON.parse(await file.text());const c=validateInput(data.input??data);worker.current?.terminate();setBusy(false);change(c);setResult(null);setTab('parameters');}
    catch(err){setError(`Не удалось открыть сценарий: ${err.message}`);}e.target.value='';
  };
  const series=selected.map(index=>({index,shortLabel:`u(${MODEL[index].id})`,label:MODEL[index].label}));

  return <>
    <main><div className="intro"><div><p className="eyebrow">ЛАБОРАТОРНАЯ РАБОТА № 3 · КАЧЕСТВО ПО</p><h1>Как меняется качество программы</h1><p>Задайте исходное состояние и влияния. Сравните два плана по сопровождаемости.</p></div><div className="model-stats"><strong>28 <small>характеристик</small></strong><strong>126 <small>функций</small></strong></div></div>
    <section className="toolbar"><div><label htmlFor="preset">Сценарий для начала</label><select id="preset" defaultValue="trial0" disabled={busy} onChange={e=>loadPreset(e.target.value)}><option value="" disabled>Выберите пример…</option>{trials.map((_,i)=><option value={"trial"+i} key={i}>Опыт {i+1}</option>)}<option value="original">Начальные значения calc2</option><option value="comparison">Сравнение · F1 = 1</option><option value="weaker">Сравнение · F1 = 0,1</option></select></div><div className="toolbar-actions"><button disabled={busy} onClick={()=>fileInput.current.click()}>Открыть JSON</button><button disabled={busy} onClick={()=>{try{const c=validateInput(config);download('scenario.json',JSON.stringify({version:4,input:c},null,2),'application/json');}catch(e){setError(e.message);}}}>Сохранить сценарий</button><input ref={fileInput} hidden type="file" accept=".json" onChange={importFile}/><button className="primary" disabled={busy} onClick={run}>{busy?'Вычисляем…':'Рассчитать →'}</button>{busy&&<button onClick={()=>{worker.current?.terminate();setBusy(false);}}>Отменить</button>}</div></section>
    {error&&<div className="alert error" role="alert">{error}</div>}
    {dirty&&result&&<div className="alert">Параметры изменены. Результаты относятся к предыдущему расчёту — нажмите «Рассчитать».</div>}
    <nav aria-label="Разделы приложения">{[['parameters','01','Параметры'],['results','02','Результаты'],['about','03','О модели']].map(([id,n,label])=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}><span>{n}</span>{label}</button>)}</nav>
    {tab==='parameters'&&<ParameterForm input={config} onChange={change} busy={busy}/>} 
    {tab==='results'&&(!result?<section className="card empty"><h2>Результатов пока нет</h2><p>Выберите сценарий и нажмите «Рассчитать».</p></section>:<>
      <div className={`result-status ${result.violations.length?'warning':'success'}`}><div><b>{result.violations.length?'Есть выход за допустимые границы':'Все характеристики в заданных границах'}</b><p>{result.rows.length} точек · t от 0 до {format(result.config.duration)} · {result.accepted} принятых шагов</p></div><button onClick={()=>download('results.csv',csv(result),'text/csv;charset=utf-8')}>Скачать CSV</button></div>
      {result.violations.length>0&&<div className="alert">Выход обнаружен у {result.violations.length} характеристик на принятых шагах расчёта. Значения сохранены без обрезки. Это проверка границ модели, а не оценка реального ПО.</div>}
      <Plans result={result} format={format} download={download}/>
      <section className="card"><div className="section-title"><h2>Характеристики во времени</h2><span>Допустимые участки · 0 &lt; u ≤ 1</span></div><LineChart rows={result.rows} series={series} title="Изменение характеристик" bounded/><details><summary>Выбрать линии ({selected.length} из 28)</summary><div className="checkbox-grid">{MODEL.map((m,i)=><label key={m.id}><input type="checkbox" checked={selected.includes(i)} onChange={()=>setSelected(s=>s.includes(i)?s.filter(v=>v!==i):[...s,i])}/><strong>u<sub>{m.id}</sub></strong> · {m.label}</label>)}</div></details></section>
      <section className="card"><h2>Значения в контрольные моменты</h2><p className="hint">Числа округлены для отображения; 1 может означать значение, близкое к единице. Полные значения доступны в CSV.</p><p className="hint">Первые шесть показателей описывают свойства качества; остальные — недостатки. Рост разных показателей имеет разный смысл.</p><div className="table-wrap"><table><thead><tr><th>Характеристика</th>{result.checkpoints.map((r,i)=><th key={i}>t = {format(r.t)}</th>)}<th>Проверка</th></tr></thead><tbody>{MODEL.map((m,i)=><tr key={m.id}><td><span className="variable">u<sub>{m.id}</sub></span><span className="characteristic-name">{capitalizeLabel(m.label)}</span></td>{result.checkpoints.map((r,j)=><td key={j} className={(result.config.excludeZero?r.values[i]<=0:r.values[i]<result.config.minimum[i]-1e-10)||r.values[i]>result.config.maximum[i]+(result.config.excludeZero?0:1e-10)?'outside':''}>{format(r.values[i])}</td>)}<td>{result.violations.some(v=>v.index===i)?<span className="badge bad">Выход за границу</span>:<span className="badge good">В границах</span>}</td></tr>)}</tbody></table></div></section>
      <section className="card"><h2>Снимки состояния</h2><p className="hint">Выберите момент времени. Сплошной контур показывает начальные значения, пунктирный — выбранный момент. Оранжевый контур показывает максимумы каждой характеристики среди всех сохранённых точек расчёта. Подписи содержат номера характеристик; шкала одинакова для всех снимков: от 0 до 1.</p><div className="snapshot-controls" role="group" aria-label="Момент снимка">{['Начало','1/4','1/2','3/4','Конец'].map((label,i)=><button type="button" key={label} aria-pressed={snapshotIndex===i} onClick={()=>setSnapshotIndex(i)}>{label}</button>)}</div><div className="radar-scroll"><Radar snapshot={result.checkpoints[snapshotIndex]} reference={result.checkpoints[0]} maxima={radarMaxima(result.rows,result.checkpoints)} title={['Начало','¼ времени','½ времени','¾ времени','Конец'][snapshotIndex]}/></div></section>
      <section className="card"><h2>Внешние воздействия</h2><LineChart rows={result.rows.map(r=>({t:r.t,values:disturbances(r.t,result.config)}))} series={disturbanceNames.map((label,index)=>({index,shortLabel:`Fak${index+1}`,label}))} title="Внешние воздействия" bounded/></section>
    </>)}
    {tab==='about'&&<><Links download={download}/><ModelTheory input={config}/></>} 
    <footer>Качество ПО <span>Сценарии и результаты остаются на вашем компьютере.</span></footer></main></>;
}
createRoot(document.getElementById('root')).render(<App/>);

