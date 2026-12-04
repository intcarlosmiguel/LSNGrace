import { build, Platform, Arch } from 'electron-builder';
import { WineVmManager } from 'app-builder-lib/out/vm/WineVm.js';
import { UninstallerReader } from 'app-builder-lib/out/targets/nsis/nsisUtil.js';
import { basename } from 'node:path';

// NSIS builds an intermediate executable containing the uninstaller. On Linux,
// extract it using electron-builder's own reader (also used on macOS), instead
// of running that intermediate executable through Wine.
if (process.platform === 'linux') {
  WineVmManager.prototype.exec = async function (file, args = []) {
    if (!/^LSNGrace-Setup-.+-x64\.exe$/.test(basename(file)) || args.length) {
      throw new Error(`Execução Wine inesperada durante a criação do NSIS: ${file}`);
    }
    await UninstallerReader.exec(file, file.replace(/exe$/, '__uninstaller.exe'));
  };
}

await build({
  targets: Platform.WINDOWS.createTarget('nsis', Arch.x64),
  publish: 'never',
});
