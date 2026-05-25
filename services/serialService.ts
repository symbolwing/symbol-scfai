
// Define types for Web Serial API
interface SerialPort {
  open(options: { baudRate: number }): Promise<void>;
  close(): Promise<void>;
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
}

interface Serial {
  requestPort(options?: any): Promise<SerialPort>;
  getPorts(): Promise<SerialPort[]>;
}

interface NavigatorWithSerial extends Navigator {
  serial: Serial;
}

type SerialDataCallback = (value: string) => void;

class SerialService {
  private port: SerialPort | null = null;
  private reader: ReadableStreamDefaultReader | null = null;
  private isReading: boolean = false;
  private subscribers: Set<SerialDataCallback> = new Set();

  public subscribe(callback: SerialDataCallback) {
    this.subscribers.add(callback);
    return () => this.subscribers.delete(callback);
  }

  private notify(value: string) {
    this.subscribers.forEach(cb => cb(value));
  }

  public getIsConnected(): boolean {
    return this.port !== null;
  }

  public async connect() {
    const nav = navigator as unknown as NavigatorWithSerial;
    if (!nav.serial) {
      console.warn('Web Serial API not supported in this browser.');
      return false;
    }

    // If already connected, don't try to open again
    if (this.port) {
      console.log("Serial: Already connected to a port.");
      return true;
    }

    try {
      this.port = await nav.serial.requestPort();
      if (this.port) {
        // Double check if port is already open to avoid the "already open" error
        // Note: Web Serial API doesn't have a direct .isOpen property, 
        // but trying to open it while it's in use by this instance is managed by our this.port check.
        await this.port.open({ baudRate: 9600 }); 
        this.isReading = true;
        this.readLoop();
        console.log("Serial: Connection successful.");
        return true;
      }
    } catch (error) {
      console.error('Serial port connection failed:', error);
      this.port = null;
    }
    return false;
  }

  public async disconnect() {
    this.isReading = false;
    if (this.reader) {
      try {
        await this.reader.cancel();
      } catch(e) {}
      this.reader = null;
    }
    if (this.port) {
      try {
        await this.port.close();
      } catch(e) {}
      this.port = null;
    }
    console.log("Serial: Disconnected.");
  }

  private async readLoop() {
    if (!this.port || !this.port.readable) return;

    const textDecoder = new TextDecoderStream();
    const readableStreamClosed = this.port.readable.pipeTo(textDecoder.writable);
    const reader = textDecoder.readable.getReader();
    this.reader = reader;

    let buffer = '';

    try {
      while (this.isReading) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value) {
          buffer += value;
          const lines = buffer.split('\n');
          buffer = lines.pop() || ''; 

          for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.length > 0) {
              this.notify(trimmed);
            }
          }
        }
      }
    } catch (error) {
      console.error('Serial read error:', error);
      this.disconnect(); // Cleanup on error
    } finally {
      try {
        reader.releaseLock();
      } catch(e) {}
    }
  }
}

export const serialService = new SerialService();
