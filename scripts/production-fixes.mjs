import {readFile,writeFile} from 'node:fs/promises';
let p='scripts/build-expanded-bank.mjs';let s=await readFile(p,'utf8');
s=s.replace("['Which river forms the boundary between parts of Assam and Arunachal Pradesh?','Brahmaputra','The {{answer}} flows through Assam after entering India from Tibet.'],","['Which river flows through Dibrugarh and Guwahati after entering Assam?','Brahmaputra','The {{answer}} flows through Assam after entering India from Tibet.'],");
s=s.replace("const existing=JSON.parse(await readFile(new URL('../content/practice-questions.json',import.meta.url),'utf8'));\nawait writeFile(new URL('../content/expanded-practice-questions.json',import.meta.url),JSON.stringify(out,null,2)+'\\n','utf8');\nconsole.log(JSON.stringify({generated:out.length,byTopic:out.reduce((m,q)=>(m[q.topic]=(m[q.topic]||0)+1,m),{}),seed:existing.length},null,2));\n",'');
s=s.replace("await writeFile(new URL('../content/expanded-practice-questions.json',import.meta.url),JSON.stringify(out,null,2)+'\\n','utf8');\nconsole.log('FINAL GENERATED BANK: '+out.length+' questions; every listed topic should contain 80 questions.');\n",'');
s += "\nawait writeFile(new URL('../content/expanded-practice-questions.json',import.meta.url),JSON.stringify(out,null,2)+'\\n','utf8');\nconsole.log(JSON.stringify({generated:out.length,byTopic:out.reduce((m,q)=>(m[q.topic]=(m[q.topic]||0)+1,m),{})},null,2));\n";
await writeFile(p,s,'utf8');

p='server.mjs';s=await readFile(p,'utf8');
const old=`const seedTime = new Date().toISOString();
for (const q of questionSeed) {
  seed.run(q.id,q.subject,q.topic,q.concept,q.q ?? q.prompt,JSON.stringify(q.options),q.answer ?? q.answerIndex,q.explanation,q.difficulty || "Core",seedTime);
}`;
const next=`const seedTime = new Date().toISOString();
db.exec("BEGIN IMMEDIATE");
try {
  for (const q of questionSeed) {
    seed.run(q.id,q.subject,q.topic,q.concept,q.q ?? q.prompt,JSON.stringify(q.options),q.answer ?? q.answerIndex,q.explanation,q.difficulty || "Core",seedTime);
  }
  db.exec("UPDATE questions SET topic='Indian history' WHERE topic='Modern history'");
  db.exec("COMMIT");
} catch (error) {
  db.exec("ROLLBACK");
  throw error;
}`;
if(!s.includes(old))throw Error('database seed loop not found');s=s.replace(old,next);await writeFile(p,s,'utf8');