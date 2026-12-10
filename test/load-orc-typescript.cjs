const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const cache = new Map();
function loadOrc(file) {
 const filename = path.resolve(file);
 if (cache.has(filename)) return cache.get(filename);
 const exports = {};
 cache.set(filename, exports);
 const source = fs.readFileSync(filename, 'utf8');
 const {outputText} = ts.transpileModule(source, {
  compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022},
 });
 const load = id => id.startsWith('.') ? loadOrc(path.resolve(path.dirname(filename), id + '.ts')) : require(id);
 new Function('exports', 'require', outputText)(exports, load);
 return exports;
}
module.exports = loadOrc;
