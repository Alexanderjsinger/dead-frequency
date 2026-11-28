'use strict';

const DFNet = {
  role: null,
  code: '',
  guest: false,
  socket: null,
  lastSnap: 0,
  onStatus() {},
  onGuest() {},
  onLeft() {},
  onJoined() {},
  onInput() {},
  onShell() {},
  onMotion() {},
  onPhase() {},
  connect() {
    if (this.socket && this.socket.readyState <= 1) return;
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    try {
      this.socket = new WebSocket(`${proto}://${location.host}/frequency`);
    } catch {
      this.socket = null;
      this.onStatus('No frequency relay on this page. Solo and local duo still work. To link two browsers, run npm start and open that address.');
      return;
    }
    this.socket.addEventListener('error', () => {
      this.onStatus('No frequency relay on this page. Solo and local duo still work. To link two browsers, run npm start and open that address.');
    });
    this.socket.addEventListener('message', event => {
      let msg;
      try { msg = JSON.parse(event.data); } catch { return; }
      if (msg.t === 'room') {
        this.role = 'host';
        this.code = msg.code;
        this.onStatus(`Frequency ${msg.code}. Your partner tunes in with that code.`);
      } else if (msg.t === 'guest') {
        this.guest = true;
        this.onStatus(`Partner tuned to ${this.code}.`);
        this.onGuest();
      } else if (msg.t === 'left') {
        this.guest = false;
        this.onStatus(`Frequency ${this.code} is open again.`);
        this.onLeft();
      } else if (msg.t === 'joined') {
        this.role = 'guest';
        this.code = msg.code;
        this.onStatus(`Tuned to ${msg.code}. The host starts the run.`);
        this.onJoined();
      } else if (msg.t === 'nope') {
        this.onStatus('That frequency is closed or already full.');
      } else if (msg.t === 'input') this.onInput(msg);
      else if (msg.t === 'shell') this.onShell(msg);
      else if (msg.t === 'motion') this.onMotion(msg);
      else if (msg.t === 'phase') this.onPhase(msg);
    });
    this.socket.addEventListener('close', () => {
      if (this.role) this.onStatus('The link dropped.');
      this.role = null;
      this.guest = false;
    });
  },
  send(payload) {
    if (this.socket?.readyState === 1) this.socket.send(JSON.stringify(payload));
  },
  host() {
    this.connect();
    if (!this.socket) return;
    const open = () => this.send({t:'host'});
    if (this.socket.readyState === 1) open();
    else this.socket.addEventListener('open', open, {once:true});
  },
  join(code) {
    const id = String(code || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{4}$/.test(id)) {
      this.onStatus('Enter the four-character code.');
      return;
    }
    this.connect();
    if (!this.socket) return;
    const open = () => this.send({t:'join', code:id});
    if (this.socket.readyState === 1) open();
    else this.socket.addEventListener('open', open, {once:true});
  },
  linked() {
    return this.role === 'host' && this.guest;
  }
};

globalThis.DFNet = DFNet;
