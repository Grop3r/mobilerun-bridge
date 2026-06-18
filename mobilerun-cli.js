import { spawn } from 'child_process';

class MobilerunCli {
  constructor() {
    this.name = 'mobilerun-cli';
  }

  async execute(params, inputData, workflowEngine) {
    try {
      const { command } = params;
      if (!command) return { error: 'command is required', success: false };

      const result = await this._runCommand(command);
      return result;
    } catch (error) {
      console.error(`[${this.name}] Error:`, error);
      return { error: error.message, success: false };
    }
  }

  _runCommand(command) {
    return new Promise((resolve) => {
      const proc = spawn('mobilerun', command.split(/\s+/).filter(Boolean), {
        timeout: 120000,
        shell: true
      });
      let stdout = '', stderr = '';
      proc.stdout.on('data', (d) => stdout += d.toString());
      proc.stderr.on('data', (d) => stderr += d.toString());
      proc.on('close', (code) => {
        resolve({
          success: code === 0,
          stdout: stdout.trim(),
          stderr: stderr.trim()
        });
      });
    });
  }
}

export default new MobilerunCli();
