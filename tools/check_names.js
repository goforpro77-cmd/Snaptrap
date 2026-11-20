const acorn = require('acorn'), fs = require('fs'), path = require('path');
const dir = process.argv[2], seen = {};
for (const f of fs.readdirSync(dir).filter((x) => /^\d\d.*\.js$/.test(x)).sort()) {
  let ast; try { ast = acorn.parse(fs.readFileSync(path.join(dir, f), 'utf8'), { ecmaVersion: 2022, allowReturnOutsideFunction: true }); } catch (e) { console.log('PARSE', f, e.message); continue; }
  for (const n of ast.body) {
    const names = n.type === 'VariableDeclaration' ? n.declarations.flatMap((d) => d.id.type === 'Identifier' ? [d.id.name] : []) : (n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration') ? [n.id.name] : [];
    for (const k of names) (seen[k] = seen[k] || []).push(f);
  }
}
for (const [k, v] of Object.entries(seen)) if (v.length > 1) console.log('DUP', k, v.join(' '));
