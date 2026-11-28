import assert from 'node:assert/strict';
import test from 'node:test';
import { WebSocket } from 'ws';
import { createGameServer } from '../frequency-server.mjs';

function openSocket(port) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(`ws://127.0.0.1:${port}/frequency`);
    socket.once('open', () => resolve(socket));
    socket.once('error', reject);
  });
}

function once(socket) {
  return new Promise((resolve, reject) => {
    socket.once('message', raw => {
      try { resolve(JSON.parse(raw.toString())); }
      catch (error) { reject(error); }
    });
  });
}

test('two browsers can open a frequency and pass a wave snapshot', async () => {
  const {server} = createGameServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  try {
    const host = await openSocket(port);
    const guest = await openSocket(port);
    const roomPromise = once(host);
    host.send(JSON.stringify({t:'host'}));
    const room = await roomPromise;
    assert.equal(room.t, 'room');
    assert.match(room.code, /^[A-Z0-9]{4}$/);

    const joined = once(guest);
    const seated = once(host);
    guest.send(JSON.stringify({t:'join', code:room.code}));
    assert.equal((await joined).t, 'joined');
    assert.equal((await seated).t, 'guest');

    const seen = once(guest);
    host.send(JSON.stringify({t:'shell', wave:1, seed:7}));
    assert.equal((await seen).wave, 1);

    const heard = once(host);
    guest.send(JSON.stringify({t:'input', move:[1, 0], fire:true}));
    const input = await heard;
    assert.equal(input.t, 'input');
    assert.equal(input.fire, true);

    const full = await openSocket(port);
    const refused = once(full);
    full.send(JSON.stringify({t:'join', code:room.code}));
    assert.equal((await refused).t, 'nope');
    host.close();
    guest.close();
    full.close();
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});

test('the title page names the new ways to play', async () => {
  const {server} = createGameServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  try {
    const response = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /Local duo/);
    assert.match(html, /Broadcast style/);
    assert.match(html, /progression\.js/);
    const missing = await fetch(`http://127.0.0.1:${port}/../frequency-server.mjs`);
    assert.equal(missing.status, 404);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
