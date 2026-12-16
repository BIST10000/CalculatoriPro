// Build visible segments without changing the simulated data.
export function chartSegments(rows,index,bounded=false,minIncluded=false) {
  const segments=[];let segment=[];
  for(const row of rows){
    const value=row.values[index];
    const valid = Number.isFinite(value) && (!bounded || (minIncluded ? (value >= 0 && value <= 1) : (value > 0 && value <= 1)));
    if(valid){segment.push({t:row.t,value});}
    else if(segment.length){segments.push(segment);segment=[];}
  }
  if(segment.length)segments.push(segment);
  return segments;
}
export function curveLabels(series,segments,x,y,box,fontSize=12) {
  const entries=series.map((s,rank)=>{const points=segments[rank].flat();if(!points.length)return null;const point=points.at(-1);return {...s,anchorX:x(point.t),anchorY:y(point.value)};}).filter(Boolean).sort((a,b)=>a.anchorY-b.anchorY);
  const height=fontSize+5, gap=2;
  entries.forEach((entry,i)=>{entry.left=box.right+12;entry.top=Math.max(box.top,entry.anchorY-height/2,i?entries[i-1].top+height+gap:box.top);});
  for(let i=entries.length-1;i>=0;i--) entries[i].top=Math.min(entries[i].top,i===entries.length-1?box.bottom-height:entries[i+1].top-height-gap);
  return entries;
}
