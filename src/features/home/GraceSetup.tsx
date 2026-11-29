import { useState } from 'react';

const linuxInstaller = `#!/usr/bin/env bash
set -euo pipefail
printf 'Instalando o motor Grace para o LSNGrace…\\n'
sudo apt-get update
sudo apt-get install -y grace
gracebat -version
printf '\\nInstalação concluída. Volte ao LSNGrace e clique em Verificar instalação.\\n'
`;

export function GraceSetup({
  engine,
  onReconnect,
}: {
  engine: { available: boolean; checked: boolean; version: string };
  onReconnect: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [system, setSystem] = useState('linux');
  const [notice, setNotice] = useState('');
  const command =
    system === 'windows'
      ? 'wsl --install -d Ubuntu'
      : system === 'mac'
        ? 'brew install grace'
        : 'sudo apt update && sudo apt install grace';
  const download = () => {
    const url = URL.createObjectURL(
      new Blob([linuxInstaller], { type: 'text/x-shellscript;charset=utf-8' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'instalar-grace.sh';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice(
      'Instalador baixado. Execute bash instalar-grace.sh na pasta do download e depois verifique a instalação.',
    );
  };
  if (!engine.checked)
    return (
      <section className="grace-setup" role="status">
        Verificando o motor Grace…
      </section>
    );
  if (engine.available)
    return (
      <section className="grace-setup is-ready" role="status">
        ✓ Motor {engine.version || 'Grace'} pronto para desenhar e exportar.
      </section>
    );
  return (
    <section className="grace-setup" aria-label="Instalação do motor Grace">
      <div role="status">
        <strong>O motor Grace é necessário para desenhar e exportar gráficos.</strong>
        <p>
          O Grace não foi encontrado pelo servidor do LSNGrace. Instale-o no computador onde o
          servidor está rodando.
        </p>
      </div>
      <div className="grace-setup-actions">
        <button
          type="button"
          className="button primary"
          aria-expanded={expanded}
          aria-controls="grace-install-guide"
          onClick={() => setExpanded(!expanded)}
        >
          Instalar Grace
        </button>
        <button
          type="button"
          className="button"
          onClick={() => {
            setNotice(
              'Verificação solicitada. O aviso desaparecerá quando o servidor encontrar o Grace.',
            );
            onReconnect();
          }}
        >
          Verificar instalação
        </button>
      </div>
      {expanded && (
        <div id="grace-install-guide" className="grace-install-guide">
          <label>
            Sistema do servidor{' '}
            <select
              value={system}
              onChange={(event) => {
                setSystem(event.target.value);
                setNotice('');
              }}
            >
              <option value="linux">Ubuntu / Debian / Linux Mint</option>
              <option value="windows">Windows (WSL / Ubuntu)</option>
              <option value="mac">macOS (Homebrew)</option>
            </select>
          </label>
          <p>
            O navegador não instala pacotes do sistema diretamente. Execute no terminal; a
            instalação pode solicitar sua senha de administrador.
          </p>
          <pre>
            <code>{command}</code>
          </pre>
          <div className="grace-setup-actions">
            <button
              type="button"
              className="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(command);
                  setNotice('Comando copiado. Cole no terminal.');
                } catch {
                  setNotice(
                    'Não foi possível copiar. Selecione o comando acima e copie manualmente.',
                  );
                }
              }}
            >
              Copiar comando
            </button>
            {system === 'linux' && (
              <button type="button" className="button" onClick={download}>
                Baixar instalador Linux (.sh)
              </button>
            )}
          </div>
          {system === 'linux' && (
            <p>
              Para usar o instalador baixado, execute <code>bash instalar-grace.sh</code> na pasta
              do download.
            </p>
          )}
          {system === 'windows' && (
            <p>
              Depois de configurar o Ubuntu, execute{' '}
              <code>sudo apt update && sudo apt install grace</code> dentro dele. Reinicie o Windows
              se solicitado pelo WSL.
            </p>
          )}
          {system === 'mac' && <p>O comando requer Homebrew instalado no servidor.</p>}
          <p>
            Ao terminar, clique em <strong>Verificar instalação</strong>. Se o aviso persistir,
            confira <code>gracebat -version</code> no terminal que iniciou o LSNGrace.
          </p>
        </div>
      )}
      {notice && <p role="status">{notice}</p>}
    </section>
  );
}
