import React from 'react';
import { MODEL, disturbanceNames, originalDisturbances } from './engine.js';
import { FUNCTION_ARGUMENTS, randomFakFormulas, capitalizeLabel } from './input-model.js';

function NumberField({label,value,onChange,disabled,readOnly}) {
  return <input aria-label={label} type="text" inputMode="decimal" value={value} disabled={disabled} readOnly={readOnly} onChange={readOnly ? undefined : e=>onChange(e.target.value)}/>;
}
function randomInitial() {
  return +(0.05 + Math.random() * 0.9).toFixed(3);
}
const FAK_STR_FORMULAS = ['(t² + 1) / 2','cos²(1,5πt − π/6) / 4 + 0,2','sin(πt − π/6) / 5 + 0,5','(t + 1) / 2','cos²(1,5πt − π/6) / 4 + 0,1','sin²(πt − π/6) / 5 + 0,3'];

export default function ParameterForm({input,onChange,busy}) {
  const initial=(i,value)=>onChange(c=>({...c,initial:c.initial.map((v,j)=>i===j?value:v)}));

  const randomizeInitial = () => onChange(c => ({
    ...c,
    initial: Array.from({length: 28}, () => randomInitial()),
  }));

  const setCoefficients = make => onChange(c=>({...c,functions:c.functions.map(row=>row.map(make))}));
  const coefficient = (i,j,value) => onChange(c=>({...c,functions:c.functions.map((row,n)=>n===i?row.map((v,k)=>k===j?value:v):row)}));

  return <><p className="hint">Основной ввод: 28 начальных значений (характеристики качества и дефектов), 126 независимых функций. Начальные значения характеристик задаются в диапазоне (0; 1].</p><div className="input-columns">
    <section className="card">
      <div className="section-title">
        <div>
          <h2>Начальные значения</h2>
          <span>28 характеристик</span>
        </div>
        <button type="button" disabled={busy} onClick={randomizeInitial} className="random-btn">Случайные значения</button>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Характеристика</th><th>Значение при t = 0 · (0; 1]</th></tr></thead>
          <tbody>{MODEL.map((m,i)=><tr key={m.id}><td><span className="variable">u<sub>{m.id}</sub></span><span className="characteristic-name">{capitalizeLabel(m.label)}</span></td><td><NumberField label={`u${m.id} начало`} value={input.initial[i]} disabled={busy} onChange={v=>initial(i,v)}/></td></tr>)}</tbody>
        </table>
      </div>
    </section>

    <section className="card function-card">
      <div className="section-title">
        <div>
          <h2>Уравнения</h2>
          <span>126 независимых функций</span>
        </div>
        <div className="equation-actions"><button type="button" disabled={busy} onClick={()=>setCoefficients(()=>+(Math.random()).toFixed(2))} className="random-btn">Случайные значения</button><button type="button" disabled={busy} onClick={()=>setCoefficients(()=>0)}>Сбросить</button></div>
      </div>
      <p className="hint">Каждая функция — независимый многочлен от указанной характеристики. Коэффициенты можно менять вручную; в расчёте используются текущие значения u. Случайные значения задают коэффициенты от 0 до 1, сброс устанавливает их в 0.</p>
      {input.functions.map((coefficients,i)=>{
        const model=MODEL[FUNCTION_ARGUMENTS[i]];
        return <div className="function-row" key={i}>
          <div className="function-header"><strong>f<sub>{i+1}</sub>(u<sub>{model.id}</sub>) =</strong></div>
          <div className="polynomial">{coefficients.map((value,j)=><span className="polynomial-term" key={j}>
            {j>0&&<span className="poly-plus">+</span>}
            <NumberField label={'f'+(i+1)+' коэффициент '+(j+1)} value={value} disabled={busy} onChange={v=>coefficient(i,j,v)}/>
            {j<3&&<span className="param-term">· <span className="param-name">u<sub>{model.id}</sub>{j<2&&<sup>{3-j}</sup>}</span></span>}
          </span>)}</div>
        </div>;
      })}
      <details className="fak-options"><summary>Дополнительные параметры Fak</summary><p className="hint">Для каждого воздействия можно задать собственную формулу от времени, оставить встроенную формулу или задать константу. Значения должны находиться в диапазоне (0; 1]. Кнопка создаёт новые формулы для всех шести Fak.</p><div className="random-row"><button type="button" className="random-btn" disabled={busy} onClick={()=>onChange(c=>({...c,fakFormulas:randomFakFormulas(),fakOverrides:Array(6).fill(null)}))}>Случайные значения Fak</button></div>
        {disturbanceNames.map((name,i)=>{const value=input.fakOverrides?.[i]??null;return <div className="fak-option" key={i}>
          <label>Fak<sub>{i+1}</sub> · {name}
            <select aria-label={`Fak${i+1} способ задания`} disabled={busy} value={input.fakFormulas?.[i]?'formula':value===null?'original':'constant'} onChange={e=>{const mode=e.target.value;onChange(c=>({...c,fakOverrides:(c.fakOverrides??Array(6).fill(null)).map((v,j)=>j===i?(mode==='constant'?originalDisturbances(0)[i]:null):v),fakFormulas:(c.fakFormulas??Array(6).fill(null)).map((v,j)=>j===i?(mode==='formula'?[0,0,0.1,originalDisturbances(0)[i]]:v):v)}));if(mode!=='formula')onChange(c=>({...c,fakFormulas:(c.fakFormulas??Array(6).fill(null)).map((v,j)=>j===i?null:v)}));}}>
              <option value="original">Встроенная формула</option><option value="formula">Своя формула от времени</option><option value="constant">Постоянное значение</option>
            </select>
          </label>
          {input.fakFormulas?.[i]?<div className="polynomial">Fak<sub>{i+1}</sub>(t) = {input.fakFormulas[i].map((v,j)=><span className="polynomial-term" key={j}>{j>0&&" + "}<NumberField label={`Fak${i+1} коэффициент ${j+1}`} value={v} disabled={busy} onChange={x=>onChange(c=>({...c,fakFormulas:c.fakFormulas.map((p,n)=>n===i?p.map((z,k)=>k===j?x:z):p)}))}/>{j<3&&<> · t{j<2&&<sup>{3-j}</sup>}</>}</span>)}</div>:value===null?<div className="fak-formula-preview">Fak<sub>{i+1}</sub>(t) = {FAK_STR_FORMULAS[i]}</div>:<NumberField label={`Fak${i+1} значение`} value={value} disabled={busy} onChange={v=>onChange(c=>({...c,fakOverrides:c.fakOverrides.map((n,j)=>j===i?v:n)}))}/>}
        </div>;})}
      </details>
    </section>
  </div></>;
}
