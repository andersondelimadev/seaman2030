const ts=require('typescript');const fs=require('fs'),path=require('path');
function walk(d,o=[]){for(const f of fs.readdirSync(d)){const p=path.join(d,f);fs.statSync(p).isDirectory()?walk(p,o):/\.ts$/.test(p)&&o.push(p)}return o}
const out=[];
for(const file of walk('src')){const sf=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true);
 function isFn(n){return ts.isFunctionDeclaration(n)||ts.isMethodDeclaration(n)||ts.isArrowFunction(n)||ts.isFunctionExpression(n)||ts.isConstructorDeclaration(n)}
 function name(n){if(n.name)return n.name.getText();const p=n.parent;if(p&&ts.isVariableDeclaration(p))return p.name.getText();if(p&&ts.isPropertyAssignment(p))return p.name.getText();return '<anon@'+(sf.getLineAndCharacterOfPosition(n.getStart()).line+1)+'>'}
 function count(fn){let c=1;(function v(n){if(n!==fn&&isFn(n))return;
  switch(n.kind){case ts.SyntaxKind.IfStatement:case ts.SyntaxKind.ForStatement:case ts.SyntaxKind.ForInStatement:case ts.SyntaxKind.ForOfStatement:case ts.SyntaxKind.WhileStatement:case ts.SyntaxKind.DoStatement:case ts.SyntaxKind.CaseClause:case ts.SyntaxKind.CatchClause:case ts.SyntaxKind.ConditionalExpression:c++;break;
  case ts.SyntaxKind.BinaryExpression:{const k=n.operatorToken.kind;if(k===ts.SyntaxKind.AmpersandAmpersandToken||k===ts.SyntaxKind.BarBarToken||k===ts.SyntaxKind.QuestionQuestionToken)c++;}}
  ts.forEachChild(n,v)})(fn);return c}
 (function v(n){if(isFn(n)&&n.body){out.push({file,fn:name(n),cc:count(n),line:sf.getLineAndCharacterOfPosition(n.getStart()).line+1})}ts.forEachChild(n,v)})(sf)}
out.sort((a,b)=>b.cc-a.cc);
const n=out.length,sum=out.reduce((s,x)=>s+x.cc,0);
console.log('funcoes',n,'media',(sum/n).toFixed(2),'max',out[0].cc);
const b={'1-5':0,'6-10':0,'11-15':0,'16-20':0,'21+':0};for(const x of out){b[x.cc<=5?'1-5':x.cc<=10?'6-10':x.cc<=15?'11-15':x.cc<=20?'16-20':'21+']++}
console.log(JSON.stringify(b));
for(const x of out.slice(0,15))console.log(String(x.cc).padStart(3),x.file.replace('src/',''),x.fn,'L'+x.line);
