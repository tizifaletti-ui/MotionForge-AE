const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../src/MotionForge_Audit.jsx'), 'utf8');
const coreSource = source.split('// CORE_START')[1].split('// CORE_END')[0];
const context = {};
vm.runInNewContext(coreSource, context);
const core = context.MotionForgeCore;
const comp = {name: 'Comp 1', width: 1920, height: 1080, duration: 10, frameRate: 25,
  numLayers: 1, layer: () => ({name: 'Text 1', inPoint: 0, outPoint: 10, source: {footageMissing: true}})};
assert.equal(core.inspect(comp, {}).length, 0);
const issues = core.inspect(comp, {names: true, missing: true, name: true});
assert.deepEqual(Array.from(issues, x => x.code), ['NAME', 'LAYER_NAME', 'MISSING']);
assert.match(core.format([{name: 'Demo', width: 1920, height: 1080, fps: 25, issues}]), /\[ERROR\] MISSING/);
assert.equal(core.inspect({...comp, numLayers: 0}, {})[0].code, 'EMPTY');
assert.equal(core.inspect({...comp, duration: 0}, {})[0].code, 'TIMING');
assert.equal(core.inspect({...comp, layer: () => {throw Error('test');}}, {})[0].code, 'READ');
console.log('MotionForge core tests passed');
