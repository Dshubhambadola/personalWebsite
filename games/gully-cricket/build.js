import fs from 'node:fs';
fs.mkdirSync('dist',{recursive:true});for(const file of ['index.html','src','vendor','public','fonts'])fs.cpSync(file,'dist/'+file,{recursive:true});console.log('Static game built in dist/ — serve over HTTP.');
