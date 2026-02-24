// ============================================================
// PeerManager.js — PeerJS room management
// ============================================================

import Peer from 'peerjs';

export class PeerManager {
  constructor() {
    this.peer = null;
    this.conn = null;
    this.isHost = false;
    this.roomCode = '';
    this.connected = false;
    this.onMessage = null;
    this.onConnect = null;
    this.onDisconnect = null;
    this.onError = null;
  }

  _generateCode() {
    return Math.floor(1000 + Math.random() * 9000).toString();
  }

  _getPeerId(code) {
    return 'dragonvolcano-' + code;
  }

  createRoom() {
    return new Promise((resolve, reject) => {
      this.roomCode = this._generateCode();
      const peerId = this._getPeerId(this.roomCode);
      this.isHost = true;

      try {
        this.peer = new Peer(peerId, {
          debug: 0
        });
      } catch (e) {
        reject(e);
        return;
      }

      this.peer.on('open', () => {
        resolve(this.roomCode);
      });

      this.peer.on('connection', (conn) => {
        this.conn = conn;
        this._setupConnection(conn);
      });

      this.peer.on('error', (err) => {
        if (err.type === 'unavailable-id') {
          // Try a different code
          this.peer.destroy();
          this.roomCode = this._generateCode();
          const newId = this._getPeerId(this.roomCode);
          this.peer = new Peer(newId, { debug: 0 });
          this.peer.on('open', () => resolve(this.roomCode));
          this.peer.on('connection', (conn) => {
            this.conn = conn;
            this._setupConnection(conn);
          });
          this.peer.on('error', (e) => {
            if (this.onError) this.onError(e);
          });
        } else {
          if (this.onError) this.onError(err);
          reject(err);
        }
      });

      // Timeout
      setTimeout(() => {
        if (!this.peer || !this.peer.open) {
          reject(new Error('Timeout creating room'));
        }
      }, 15000);
    });
  }

  joinRoom(code) {
    return new Promise((resolve, reject) => {
      this.roomCode = code;
      this.isHost = false;

      try {
        this.peer = new Peer(undefined, { debug: 0 });
      } catch (e) {
        reject(e);
        return;
      }

      this.peer.on('open', () => {
        const peerId = this._getPeerId(code);
        this.conn = this.peer.connect(peerId, { reliable: true });
        this._setupConnection(this.conn);
        resolve();
      });

      this.peer.on('error', (err) => {
        if (this.onError) this.onError(err);
        reject(err);
      });

      setTimeout(() => {
        if (!this.connected) {
          reject(new Error('Timeout joining room'));
        }
      }, 15000);
    });
  }

  _setupConnection(conn) {
    conn.on('open', () => {
      this.connected = true;
      if (this.onConnect) this.onConnect();
    });

    conn.on('data', (data) => {
      if (this.onMessage) this.onMessage(data);
    });

    conn.on('close', () => {
      this.connected = false;
      if (this.onDisconnect) this.onDisconnect();
    });

    conn.on('error', (err) => {
      if (this.onError) this.onError(err);
    });
  }

  send(data) {
    if (this.conn && this.connected) {
      try {
        this.conn.send(data);
      } catch (e) {
        // Connection might have dropped
      }
    }
  }

  disconnect() {
    if (this.conn) this.conn.close();
    if (this.peer) this.peer.destroy();
    this.conn = null;
    this.peer = null;
    this.connected = false;
  }
}
