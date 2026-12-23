const fs=require('fs');const page=require('../outils/assembler.js').avecOptions();const seed=fs.readFileSync('seed-academy.json','utf8');
/* le dictionnaire anglais, pour vérifier que les textes de l’interface y sont */
const en=Object.assign({},...fs.readdirSync('../src/i18n/en').filter(f=>f.endsWith('.json')).sort().map(f=>JSON.parse(fs.readFileSync('../src/i18n/en/'+f,'utf8'))));
fs.writeFileSync('test-ac.html','<!doctype html><html><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"></head><body><script>window.__SEED='+seed+';window.__EN='+JSON.stringify(en).replace(/</g,'\\u003c')+';</script><script>'+fs.readFileSync('mock.js','utf8')+'</script>'+page+'<script>'+fs.readFileSync('steps-academy.js','utf8')+'</script></body></html>');
