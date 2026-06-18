import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class MobilerunDriver {
  constructor() {
    this.name = 'mobilerun-driver';
  }

  async execute(params, inputData, workflowEngine) {
    try {
      const { action, device_serial, x, y, x2, y2, duration_ms, text, button, package_name } = params;
      if (!action) return { error: 'action is required', success: false };

      const scriptPath = path.join(__dirname, 'scripts', 'mobilerun_driver.py');
      const args = ['--action', action];
      if (device_serial) args.push('--serial', device_serial);
      if (x !== undefined) args.push('--x', String(x));
      if (y !== undefined) args.push('--y', String(y));
      if (x2 !== undefined) args.push('--x2', String(x2));
      if (y2 !== undefined) args.push('--y2', String(y2));
      if (duration_ms) args.push('--duration-ms', String(duration_ms));
      if (text) args.push('--text', text);
      if (button) args.push('--button', button);
      if (package_name) args.push('--package', package_name);

      const result = await this._runPython(scriptPath, args);
      return result.success ? result : result;
    } catch (error) {
      console.error(`[${this.name}] Error:`, error);
      return { error: error.message, success: false };
    }
  }

  _runPython(scriptPath, args) {
    return new Promise((resolve) => {
      const proc = spawn('python', [scriptPath, ...args], { timeout: 60000 });
      let stdout = '', stderr = '';
      proc.stdout.on('data', (d) => stdout += d.toString());
      proc.stderr.on('data', (d) => stderr += d.toString());
      proc.on('close', (code) => {
        if (code !== 0) {
          resolve({ success: false, error: stderr || `Exit code ${code}` });
          return;
        }
        try {
          resolve(JSON.parse(stdout.trim().split('\n').pop()));
        } catch {
          resolve({ success: true, result: stdout.trim() });
        }
      });
    });
  }
}

export default new MobilerunDriver();
