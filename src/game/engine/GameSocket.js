 import MoveBatcher from './MoveBatcher';
export default class GameSocket {
  constructor(url) {
    this.url = url;
    this.socket = null;
    this.listeners = new Map();
    this.batcher = new MoveBatcher((message) => this.send(message), 150);
  }

  on(eventName, listener) {
    const listeners = this.listeners.get(eventName) ?? new Set();
    listeners.add(listener);
    this.listeners.set(eventName, listeners);
    return () => listeners.delete(listener);
  }

  emit(eventName, value) {
    this.listeners.get(eventName)?.forEach((listener) => listener(value));
  }

  connect(token, { mapId = 'classic', modeId = 'classic', skinId = null } = {}, retriesLeft = 1) {
    this.closed = false;
    clearTimeout(this.retryTimer);
    const socket = new WebSocket(this.url);
    this.socket = socket;
    let opened = false;

    socket.addEventListener('open', () => {
      if (this.closed || this.socket !== socket) {
        socket.close();
        return;
      }
      opened = true;
      socket.send(JSON.stringify({
        type: 'AUTH',
        token,
        mapId,
        modeId,
        ...(skinId ? { skinId } : {}),
      }));
      this.batcher.start();
    });
    socket.addEventListener('message', (event) => {
      if (this.closed || this.socket !== socket) return;
      try {
        this.emit('message', JSON.parse(event.data));
      } catch {
        this.emit('error', new Error('Máy chủ gửi dữ liệu không hợp lệ.'));
      }
    });
    socket.addEventListener('error', () => {
      if (this.closed || this.socket !== socket) return;
      if (!opened && retriesLeft > 0) {
        this.retryTimer = setTimeout(() => {
          if (!this.closed) this.connect(token, { mapId, modeId, skinId }, retriesLeft - 1);
        }, 300);
        return;
      }
      this.emit('error', new Error('Không kết nối được backend game.'));
    });
    socket.addEventListener('close', () => {
      if (this.socket === socket) this.batcher.stop();
      if (!this.closed && (opened || retriesLeft <= 0)) this.emit('close');
    });
  }
// Không gửi ngay nữa, chỉ bỏ vào hàng đợi
  sendMove({ sequence, direction, row, col, timestamp }) {
    this.batcher.add({ sequence, direction, row, col, timestamp });
  }

  sendEvent(message) {
  this.batcher.flush();
  this.send(message);
}

  sendSkinAbility({ skinId, ability, timestamp = Date.now() }) {
    this.send({ type: 'SKIN_ABILITY', skinId, ability, timestamp });
  }

  finish() {
    this.batcher.flush();// gửi nốt các bước còn trong hàng đợi trước khi kết thúc
    this.send({ type: 'FINISH' });
  }

  send(message) {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(message));
    }
  }

  close() {
    this.closed = true;
    clearTimeout(this.retryTimer);
    this.batcher.stop();
    if (this.socket && this.socket.readyState !== WebSocket.CONNECTING) {
      this.socket.close();
    }
    this.listeners.clear();
  }
}
