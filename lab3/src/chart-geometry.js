const patterns = [undefined, '10 5', '2 4', '10 4 2 4', '10 4 2 4 2 4', '16 5', '6 4', '16 4 2 4', '16 4 2 4 2 4', '6 3 2 3', '12 3 3 3', '3 3', '20 5 5 5', '8 3 2 3 2 3', '18 3 3 3', '4 5', '12 6 2 6', '20 4 2 4 2 4', '7 2 2 2', '15 3 5 3', '3 2 3 6', '9 6', '14 4 4 4 2 4', '5 2 1 2', '22 4 4 4', '8 5 2 5', '18 6 2 3 2 6', '4 2 1 2 1 2'];
export function seriesStyle(index) { return {color:'#000',dash:patterns[index % patterns.length]}; }

export function radarScale(snapshots) {
  const values=snapshots.flatMap(snapshot=>snapshot.values);
  if (!values.length || !values.every(Number.isFinite)) throw Error('Для диаграммы нужны конечные значения.');
  const minimum=Math.min(...values),maximum=Math.max(...values);
  if (maximum===minimum) {
    const padding=Math.max(Math.abs(minimum)*.05,.01);
    return {low:minimum-padding,high:maximum+padding};
  }
  return {low:minimum,high:maximum+(maximum-minimum)*.02};
}

// SVG y increases downward. Negative sine makes axes increase anticlockwise.
export function radarPosition(index,ratio,count=28) {
  const angle=index*2*Math.PI/count;
  return [140-Math.sin(angle)*100*ratio,140-Math.cos(angle)*100*ratio];
}

export function radarRatio(value,scale) {
  return (value-scale.low)/(scale.high-scale.low);
}

// Maxima across every stored output and checkpoint, independently for each axis.
export function radarMaxima(rows,checkpoints=[]) {
  const points=[...rows,...checkpoints];
  if(!points.length)return [];
  return points[0].values.map((_,i)=>Math.max(...points.map(point=>point.values[i])));
}
