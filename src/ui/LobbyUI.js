// ============================================================
// LobbyUI.js — Room code UI for multiplayer
// ============================================================

export class LobbyUI {
  constructor() {
    this.lobbyScreen = document.getElementById('lobby-screen');
    this.roomHostArea = document.getElementById('room-host-area');
    this.roomCodeDisplay = document.getElementById('room-code-display');
    this.joinInput = document.getElementById('join-input');
    this.onCreateRoom = null;
    this.onJoinRoom = null;
    this.onBack = null;

    this._setup();
  }

  _setup() {
    document.getElementById('btn-create').addEventListener('click', () => {
      if (this.onCreateRoom) this.onCreateRoom();
    });

    document.getElementById('btn-join').addEventListener('click', () => {
      const code = this.joinInput.value.trim();
      if (code.length === 4 && this.onJoinRoom) {
        this.onJoinRoom(code);
      }
    });

    document.getElementById('btn-lobby-back').addEventListener('click', () => {
      if (this.onBack) this.onBack();
    });

    // Auto-uppercase and limit to 4 digits
    this.joinInput.addEventListener('input', () => {
      this.joinInput.value = this.joinInput.value.replace(/[^0-9]/g, '').slice(0, 4);
    });
  }

  show() {
    this.lobbyScreen.classList.add('active');
    this.roomHostArea.style.display = 'none';
    this.joinInput.value = '';
  }

  hide() {
    this.lobbyScreen.classList.remove('active');
  }

  showRoomCode(code) {
    this.roomHostArea.style.display = 'block';
    this.roomCodeDisplay.textContent = code;
  }

  showConnected() {
    const waitText = this.roomHostArea.querySelector('.waiting-text');
    if (waitText) {
      waitText.textContent = 'Player 2 connected!';
      waitText.style.color = '#44ff44';
      waitText.style.animation = 'none';
    }
  }

  showError(msg) {
    const waitText = this.roomHostArea.querySelector('.waiting-text');
    if (waitText) {
      waitText.textContent = msg;
      waitText.style.color = '#ff4444';
    }
  }
}
