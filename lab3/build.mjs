import fs from 'node:fs'
import {buildSync} from 'esbuild'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const bundle=(entry,define={})=>buildSync({absWorkingDir:process.cwd(),entryPoints:['src/'+entry],bundle:true,write:false,minify:true,define}).outputFiles[0].text
const js=bundle('main.jsx',{WORKER_SOURCE:JSON.stringify(bundle('worker.js'))})
fs.writeFileSync('index.html','<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Качество ПО · Лабораторная работа № 3</title><style>'+fs.readFileSync('src/style.css','utf8')+'</style><div id="root"></div><script>'+js.replaceAll('</script','<\\/script')+'</script></html>')

