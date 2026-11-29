import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {createRun} from '../sim/headless.mjs';

test('regular operator reactions respect the opening, wave limit, and cross-wave cooldown', () => {
  const sandbox = createRun(48291);
  const evalRun = code => vm.runInContext(code,sandbox);
  const event = () => evalRun('currentRadio()?.event');
  evalRun("reactOnRadio('streak')");
  assert.equal(event(),undefined);
  evalRun("run.elapsed=8; reactOnRadio('streak')");
  assert.equal(event(),'streak');
  evalRun("run.elapsed=13; nextWave(); reactOnRadio('familiar')");
  assert.equal(event(),undefined);
  evalRun("run.elapsed=23; reactOnRadio('familiar')");
  assert.equal(event(),'familiar');
  evalRun("run.elapsed=40; reactOnRadio('ammo')");
  assert.equal(event(),undefined);
});

test('the first portal calls once across reload, and a final hit replaces a boss call', () => {
  const sandbox = createRun(48291);
  const evalRun = code => vm.runInContext(code,sandbox);
  evalRun('openFieldExit()');
  assert.equal(evalRun('currentRadio()?.event'),'portal');
  evalRun(`
    DF_HEADLESS = false;
    DFOverhaul.saveCheckpoint(run,record);
    const saved = DFOverhaul.peekCheckpoint();
    DF_HEADLESS = true;
    run = DFOverhaul.restore(saved,makeOperator,W);
    run.rng = makeRng(run.seed);
    run.wave = 3;
    nextWave();
    openFieldExit();
  `);
  assert.equal(evalRun('currentRadio()'),null);
  evalRun('nextWave(); startBoss();');
  assert.equal(evalRun('currentRadio()?.event'),'gatekeeper');
  evalRun("damagePlayer(999,run.squad[0],'Burning Bush charge')");
  assert.equal(sandbox.DFSim.mode,'dead');
  assert.equal(evalRun('currentRadio()?.event'),'death');
  evalRun("mode='final-hit'; paintRadio()");
  assert.match(evalRun(" $('speechText').textContent "), /guess I’m dying/);
  evalRun("mode='dead'; paintRadio()");
  assert.equal(evalRun("$('radioLive').textContent"),'');
});
