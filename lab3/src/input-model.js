import { preset, numericConfig, validate, MODEL } from './engine.js';
import defaults from './function-defaults.json' with { type: 'json' };
export const ORIGINAL_INITIAL = [.9,.9,.6,.5,.7,.4,.9,.24,.567,.234,.52,.25,.678,.7534,.67,.3,.4,.6,.234,.42,.56,.89,.9,.54,.67,.64,.873,.43];
export const FUNCTION_LINKS = (() => {
  const links=Array(126);
  for(const row of MODEL) for(const [sign,term] of [['positive',row.positive],['negative',row.negative]])
    for(const [id,index] of term?.factors??[]) if(id<=126) links[id-1]={index,target:row.id,targetLabel:row.label,sign};
  return links;
})();
export const capitalizeLabel = label => label.charAt(0).toLocaleUpperCase('ru-RU') + label.slice(1);
export const FUNCTION_ARGUMENTS = FUNCTION_LINKS.map(link=>link.index);
// A cubic Bézier curve remains inside the range of its four control values.
export function randomFakFormulas(random=Math.random) {
  const round = x => Math.round(x*1000)/1000;
  return Array.from({length:6},()=>{
    const [p0,p1,p2,p3]=Array.from({length:4},()=>round(.1+.8*random()));
    return [round(-p0+3*p1-3*p2+p3),round(3*p0-6*p1+3*p2),round(3*(p1-p0)),p0];
  });
}
export function inputPreset(name='original') {
  const input={initial:[...ORIGINAL_INITIAL],fakOverrides:Array(6).fill(null),fakFormulas:Array(6).fill(null),functions:defaults.map(row=>[...row])};
  if(name==='comparison'||name==='weaker'){input.initial=Array(28).fill(.5);input.functions[0]=[0,0,0,name==='comparison'?1:.1];}
  return input;
}
export function validateInput(input) {
  if(!input.functions&&input.assignments)throw Error('Сценарий старого формата с семью строками не совместим с 126 независимыми формулами.');
  const oldDefaults=[[2,1,2],[1.5,6,2,4,.2],[1,6,5,.5],[1,1,2],[1.5,6,2,4,.1],[1,6,2,5,.3]];
  if(input.fakParameters && JSON.stringify(numericConfig(input.fakParameters))!==JSON.stringify(oldDefaults))throw Error('Сценарий содержит изменённые параметры прежних формул Fak. Задайте их заново в текущем формате.');
  const value=numericConfig({initial:input.initial,fakOverrides:input.fakOverrides??Array(6).fill(null),fakFormulas:input.fakFormulas??Array(6).fill(null),functions:input.functions});
  if(!Array.isArray(value.initial)||value.initial.length!==28||!value.initial.every(Number.isFinite))throw Error('Начальное состояние: заполните все 28 полей конечными числами.');
  value.initial.forEach((u,i)=>{if(u<=0||u>1)throw Error('u('+MODEL[i].id+'): начальное значение должно быть больше 0 и не больше 1.');});
  if(!Array.isArray(value.fakOverrides)||value.fakOverrides.length!==6||!value.fakOverrides.every(v=>v===null||Number.isFinite(v)))throw Error('Для Fak требуется шесть конечных значений или null.');
  value.fakOverrides.forEach((v,i)=>{if(v!==null&&(v<=0||v>1))throw Error('Fak('+(i+1)+'): постоянное значение должно быть больше 0 и не больше 1.');});
  if(!Array.isArray(value.fakFormulas)||value.fakFormulas.length!==6)throw Error('Для Fak требуется шесть формул.');
  value.fakFormulas.forEach((p,i)=>{if(p===null)return;if(!Array.isArray(p)||p.length!==4||!p.every(Number.isFinite))throw Error('Fak'+(i+1)+': нужны четыре конечных коэффициента.');
    const [a,b,c]=p, points=[0,1], disc=4*b*b-12*a*c;
    if(Math.abs(a)<1e-14){if(Math.abs(b)>1e-14)points.push(-c/(2*b));}else if(disc>=0){points.push((-2*b+Math.sqrt(disc))/(6*a),(-2*b-Math.sqrt(disc))/(6*a));}
    if(points.filter(t=>t>=0&&t<=1).some(t=>{const x=((a*t+b)*t+c)*t+p[3];return x<=0||x>1;}))throw Error('Fak'+(i+1)+': формула должна давать значения в (0; 1] на всём интервале времени.');
  });
  if(!Array.isArray(value.functions)||value.functions.length!==126)throw Error('Требуются 126 функций.');
  value.functions.forEach((row,i)=>{if(!Array.isArray(row)||row.length!==4||!row.every(Number.isFinite))throw Error('f'+(i+1)+': нужны четыре конечных коэффициента.');});
  return {initial:[...value.initial],fakOverrides:[...value.fakOverrides],fakFormulas:value.fakFormulas.map(p=>p&&[...p]),functions:value.functions.map(row=>[...row])};
}
export function toEngineConfig(input) {
  const value=validateInput(input),config=preset();
  config.initial=value.initial;config.allowInitialOutside=false;config.excludeZero=true;config.disturbanceOverrides=value.fakOverrides;config.disturbanceFormulas=value.fakFormulas;
  config.duration=1;config.samples=80;config.disturbanceMode='original';config.disturbanceScale=1;
  config.functions=[...value.functions.map(row=>[...row]),...Array.from({length:61},()=>[0,0,0,1])];
  validate(config);return config;
}
