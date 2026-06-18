import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class MobilerunExecute {
  constructor() {
    this.name = 'mobilerun-execute';
  }

  async execute(params, inputData, workflowEngine) {
    try {
      const { goal, device_serial, reasoning = false } = params;
      if (!goal) return { error: 'goal is required', success: false };

      const scriptPath = path.join(__dirname, 'scripts', 'mobilerun_agent.py');
      const args = ['--goal', goal];
      if (device_serial) args.push('--serial', device_serial);
      if (reasoning) args.push('--reasoning');

      const result = await this._runPython(scriptPath, args);
      if (!result.success) return result;

      return {
        success: true,
        result: result.result,
        screenshot: result.screenshot || null
      };
    } catch (error) {
      console.error(`[${this.name}] Error:`, error);
      return { error: error.message, success: false };
    }
  }

  _runPython(scriptPath, args) {
    return new Promise((resolve) => {
      const proc = spawn('python', [scriptPath, ...args], { timeout: 120000 });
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

export default new MobilerunExecute();
