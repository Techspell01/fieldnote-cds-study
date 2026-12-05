import {readFile,writeFile} from 'node:fs/promises';
const p='scripts/build-expanded-bank.mjs';let lines=(await readFile(p,'utf8')).split(/\r?\n/);
const writes=lines.map((line,i)=>line.startsWith("await writeFile(new URL('../content/expanded-practice-questions.json'")?i:-1).filter(i=>i>=0);const lastWrite=writes[writes.length-1];
lines=lines.filter((line,i)=>{
 if(line.startsWith('const existing=JSON.parse('))return false;
 if(line.startsWith('console.log(JSON.stringify({generated:out.length,byTopic:out.reduce((m,q)=>(m[q.topic]'))&&line.includes('seed:existing.length'))return false;
 if(line.startsWith("console.log('FINAL GENERATED BANK:"))return false;
 if(line.startsWith("await writeFile(new URL('../content/expanded-practice-questions.json'")&&i!==lastWrite)return false;
 if(line.includes('forms the boundary between parts of Assam'))return false;
 return true;
});
const at=lines.findIndex(line=>line.includes("Which river flows through the city of Ahmedabad"));
const before=lines.slice(0,at+1),after=lines.slice(at+1);before.push("['Which river flows through Dibrugarh and Guwahati after entering Assam?','Brahmaputra','The {{answer}} flows through Assam after entering India from Tibet.'],");
await writeFile(p,before.concat(after).join('\n'),'utf8');