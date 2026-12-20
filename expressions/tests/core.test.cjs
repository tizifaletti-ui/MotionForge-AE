const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../MotionForge_Expressions.jsx'), 'utf8');
const ctx = {};
vm.runInNewContext(source.split('// CORE_START')[1].split('// CORE_END')[0], ctx);
function leaf(name, expression, enabled, error) {
  return {name, matchName:name, canSetExpression:true, expression, expressionEnabled:enabled,
    expressionError:error, valueAtTime:()=>0};
}
const bad = leaf('Opacity', 'bad()', true, 'Undefined value');
const off = leaf('Rotation', 'time', false, '');
const group = {name:'Transform', matchName:'ADBE Transform Group', numProperties:2, property:i=>[bad,off][i-1]};
const layer = {name:'Layer 1', index:1, numProperties:1, property:k=>k===1||k==='ADBE Transform Group'?group:null};
const comp = {name:'Demo', time:1, numLayers:1, layer:()=>layer};
let r = ctx.ExpressionAudit.inspect([comp], {disabled:true,evaluate:true});
assert.equal(r.expressions, 2);
assert.deepEqual(Array.from(r.findings, x=>x.kind), ['ERROR','DISABLED']);
assert.match(ctx.ExpressionAudit.format(r), /Undefined value/);
r = ctx.ExpressionAudit.inspect([comp], {disabled:false});
assert.equal(r.findings.length, 1);
assert.equal(ctx.ExpressionAudit.inspect([], {}).expressions, 0);
const throws = leaf('Position','time',true,'');
throws.valueAtTime=()=>{throw Error('evaluation failed')};
const layer2={name:'L',index:1,numProperties:1,property:k=>k===1?throws:null};
r=ctx.ExpressionAudit.inspect([{name:'C',time:0,numLayers:1,layer:()=>layer2}],{evaluate:true});
assert.equal(r.findings[0].kind,'EVALUATION');
console.log('Expression audit tests passed');
