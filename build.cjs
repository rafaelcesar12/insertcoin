// Publish only the public catalogue and the local game.
const fs = require('node:fs')
fs.mkdirSync('dist',{recursive:true})
fs.copyFileSync('index.html','dist/index.html')
fs.cpSync('cassino','dist/cassino',{recursive:true})
const file='dist/cassino/index.html'
const html=fs.readFileSync(file,'utf8')
fs.writeFileSync(file,html.replace('</head>', '<style>html{filter:grayscale(1) sepia(.55) hue-rotate(225deg)}</style></head>'))

for(const file of ['firebase-config.js','auth.js','voice.html','voice.js','voice.css','screen-share.js']) fs.copyFileSync(file,'dist/'+file)

for (const file of ['bg.png','covers.png']) fs.copyFileSync(file,'dist/'+file)
