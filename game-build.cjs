const fs = require('node:fs')
const code = ['forest','engine','art','temple-art','client'].map(part=>fs.readFileSync('web-src/'+part+'.js','utf8')).join('\n').replace(/^const .*require\(.+$/gm,'')
fs.writeFileSync('docs/temple.js', '(()=>{\n'+code+'\n})()')
