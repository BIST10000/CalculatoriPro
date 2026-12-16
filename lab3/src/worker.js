import {simulate} from './engine.js'
self.onmessage=({data})=>{
 try{
  const result=simulate(data)
  const alt=structuredClone(data)
  alt.disturbanceFormulas[0]=null
  alt.disturbanceOverrides[0]=1
  result.alt=simulate(alt)
  self.postMessage({result})
 }catch(error){self.postMessage({error:error.message})}
}
