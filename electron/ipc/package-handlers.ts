import { ipcMain } from 'electron';
import { exec } from 'child_process';
import { promisify } from 'util';
import * as path from 'path';

const execAsync = promisify(exec);

interface PackageInfo {
  name: string;
  version: string;
  status: string;
  description: string;
  size: string;
}

interface CommandResult {
  success: boolean;
  output: string;
  error?: string;
}

const DPKG_QUERY_FORMAT = '${Package}\\t${Version}\\t${db:Status-Abbrev}\\t${Installed-Size}\\t${binary:Summary}\\n';

async function runCommand(command: string): Promise<CommandResult> {
  try {
    const { stdout, stderr } = await execAsync(command, {
      maxBuffer: 10 * 1024 * 1024,
      timeout: 120000,
    });
    return { success: true, output: stdout, error: stderr || undefined };
  } catch (err: unknown) {
    const error = err as { stdout?: string; stderr?: string; message: string };
    return {
      success: false,
      output: error.stdout || '',
      error: error.stderr || error.message,
    };
  }
}

async function runPrivilegedCommand(command: string): Promise<CommandResult> {
  return runCommand(`pkexec ${command}`);
}

function parsePackageList(output: string): PackageInfo[] {
  const lines = output.trim().split('\n').filter(Boolean);
  const packages: PackageInfo[] = [];

  for (const line of lines) {
    const parts = line.split('\t');
    if (parts.length >= 5) {
      const status = parts[2].trim();
      if (status.startsWith('ii')) {
        packages.push({
          name: parts[0].trim(),
          version: parts[1].trim(),
          status: 'installed',
          size: formatSize(parseInt(parts[3].trim(), 10)),
          description: parts[4].trim(),
        });
      }
    }
  }

  return packages.sort((a, b) => a.name.localeCompare(b.name));
}

function formatSize(kilobytes: number): string {
  if (isNaN(kilobytes) || kilobytes <= 0) return '—';
  if (kilobytes < 1024) return `${kilobytes} KB`;
  const mb = (kilobytes / 1024).toFixed(1);
  return `${mb} MB`;
}

export function registerPackageHandlers(): void {
  ipcMain.handle('list-packages', async (): Promise<PackageInfo[]> => {
    const result = await runCommand(`dpkg-query -W -f '${DPKG_QUERY_FORMAT}'`);
    if (!result.success) return [];
    return parsePackageList(result.output);
  });

  ipcMain.handle('install-deb', async (_event, filePath: string): Promise<CommandResult> => {
    const sanitized = filePath.replace(/'/g, "'\\''");
    return runPrivilegedCommand(`apt install -y '${sanitized}'`);
  });

  ipcMain.handle('remove-package', async (_event, packageName: string): Promise<CommandResult> => {
    const sanitized = packageName.replace(/[^a-zA-Z0-9._+\-:]/g, '');
    return runPrivilegedCommand(`apt remove -y ${sanitized}`);
  });

  ipcMain.handle('update-package', async (_event, filePath: string): Promise<CommandResult> => {
    const sanitized = filePath.replace(/'/g, "'\\''");
    return runPrivilegedCommand(`apt install -y '${sanitized}'`);
  });

  ipcMain.handle('get-deb-file-info', async (_event, filePath: string) => {
    const sanitized = filePath.replace(/'/g, "'\\''");
    const result = await runCommand(`dpkg-deb --info '${sanitized}'`);
    if (!result.success) return null;

    const output = result.output;
    const getValue = (key: string): string => {
      const match = output.match(new RegExp(`^\\s*${key}:\\s*(.+)$`, 'm'));
      return match ? match[1].trim() : '';
    };

    return {
      package: getValue('Package'),
      version: getValue('Version'),
      architecture: getValue('Architecture'),
      description: getValue('Description'),
      size: getValue('Installed-Size'),
    };
  });
}
