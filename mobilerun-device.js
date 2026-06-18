import { spawn } from 'child_process';
import os from 'os';
import path from 'path';

class MobilerunDevice {
  constructor() {
    this.name = 'mobilerun-device';
  }

  async execute(params, inputData, workflowEngine) {
    try {
      const { action, device_serial, avd_name, avd_image, avd_device } = params;
      if (!action) return { error: 'action is required', success: false };

      switch (action) {
        case 'list_devices': return await this._listDevices();
        case 'create_avd': return await this._createAvd(avd_name, avd_image, avd_device);
        case 'connect': return await this._connect(device_serial);
        case 'disconnect': return await this._disconnect(device_serial);
        case 'status': return await this._status(device_serial);
        default: return { error: `Unknown action: ${action}`, success: false };
      }
    } catch (error) {
      console.error(`[${this.name}] Error:`, error);
      return { error: error.message, success: false };
    }
  }

  _adb(args) {
    return new Promise((resolve) => {
      const proc = spawn('adb', args, { timeout: 30000 });
      let stdout = '', stderr = '';
      proc.stdout.on('data', (d) => stdout += d.toString());
      proc.stderr.on('data', (d) => stderr += d.toString());
      proc.on('close', (code) => {
        resolve({ code, stdout: stdout.trim(), stderr: stderr.trim() });
      });
    });
  }

  async _listDevices() {
    const r = await this._adb(['devices', '-l']);
    const lines = r.stdout.split('\n').slice(1).filter(l => l.trim());
    const devices = lines.map(l => {
      const [serial, ...rest] = l.split(/\s+/);
      return { serial, state: rest[0] || 'unknown', info: rest.slice(1).join(' ') };
    });
    return { success: true, devices: JSON.stringify(devices), result: `${devices.length} device(s) found` };
  }

  async _createAvd(name, image, device) {
    if (!name) return { error: 'avd_name required', success: false };
    const img = image || 'system-images;android-34;google_apis;x86_64';
    const dev = device || 'pixel_7';

    // Check if AVD exists
    const avdHome = path.join(os.homedir(), '.android', 'avd');
    const r = await this._adb(['emu', 'avd', 'name']);
    
    // Create via avdmanager
    const proc = spawn('avdmanager', [
      'create', 'avd',
      '--name', name,
      '--package', img,
      '--device', dev,
      '--force'
    ], { timeout: 120000, shell: true });
    
    let stdout = '', stderr = '';
    return new Promise((resolve) => {
      proc.stdout.on('data', (d) => stdout += d.toString());
      proc.stderr.on('data', (d) => stderr += d.toString());
      proc.on('close', (code) => {
        resolve({
          success: code === 0,
          result: code === 0 ? `AVD "${name}" created` : stderr,
          stdout,
          stderr
        });
      });
    });
  }

  async _connect(serial) {
    if (!serial) return { error: 'device_serial required', success: false };
    const r = await this._adb(['connect', serial]);
    return { success: r.code === 0, result: r.stdout || r.stderr };
  }

  async _disconnect(serial) {
    const args = ['disconnect'];
    if (serial) args.push(serial);
    const r = await this._adb(args);
    return { success: r.code === 0, result: r.stdout || r.stderr };
  }

  async _status(serial) {
    if (!serial) return { error: 'device_serial required', success: false };
    const r = await this._adb(['-s', serial, 'shell', 'dumpsys', 'battery']);
    const lines = r.stdout.split('\n').slice(0, 5);
    return { success: true, result: lines.join('\n') };
  }
}

export default new MobilerunDevice();
