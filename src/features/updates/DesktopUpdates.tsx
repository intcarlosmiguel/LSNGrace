import { useEffect, useState } from 'react';
import { useDocument } from '../../state/document';
import { DRAFT_KEY, serializeDraft } from '../../state/draft';
import {
  DISMISSED_UPDATE_KEY,
  showUpdateDetails,
  updateNoticeKey,
  type UpdateState,
} from './notification';
declare global {
  interface Window {
    desktopUpdates?: {
      status(): Promise<UpdateState>;
      check(): Promise<void>;
      download(): Promise<void>;
      install(): Promise<void>;
      subscribe(listener: (state: UpdateState) => void): () => void;
    };
  }
}
export function DesktopUpdates() {
  const [state, setState] = useState<UpdateState>({ phase: 'idle' });
  const [opened, setOpened] = useState(false);
  const [dismissed, setDismissed] = useState<string | null>(() => {
    try {
      return localStorage.getItem(DISMISSED_UPDATE_KEY);
    } catch {
      return null;
    }
  });
  const api = window.desktopUpdates;
  useEffect(() => {
    if (!api) return;
    let active = true;
    let receivedEvent = false;
    const unsubscribe = api.subscribe((value) => {
      receivedEvent = true;
      if (active) setState(value);
    });
    void api
      .status()
      .then((value) => {
        // A delayed initial snapshot must not overwrite a newer updater event.
        if (active && !receivedEvent) setState(value);
      })
      .catch((error) => {
        if (active && !receivedEvent) setState({ phase: 'error', message: String(error) });
      });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [api]);
  if (!api) return null;
  const invoke = async (operation: () => Promise<void>) => {
    try {
      await operation();
    } catch (error) {
      setState({ phase: 'error', message: String(error) });
    }
  };
  const dismiss = () => {
    const key = updateNoticeKey(state);
    if (key) {
      setDismissed(key);
      try {
        localStorage.setItem(DISMISSED_UPDATE_KEY, key);
      } catch {
        // The notice remains dismissed for this session when storage is unavailable.
      }
    }
    setOpened(false);
  };
  const details = showUpdateDetails(state, dismissed, opened);
  const install = () =>
    invoke(async () => {
      const { scene, name } = useDocument.getState();
      // Flush the current figure synchronously before the application is restarted.
      localStorage.setItem(DRAFT_KEY, serializeDraft(scene, name));
      await api.install();
    });
  return (
    <aside className="desktop-updates" aria-label="Atualizações do aplicativo">
      {!details ? (
        <button onClick={() => setOpened(true)} aria-label="Abrir atualizações do aplicativo">
          {state.phase === 'downloading'
            ? `Baixando: ${Math.round(state.percent ?? 0)}%`
            : 'Atualizações'}
        </button>
      ) : (
        <>
          <span role="status">
            {state.phase === 'available'
              ? `Versão ${state.version} disponível`
              : state.phase === 'ready'
                ? `Versão ${state.version} pronta para instalar`
                : state.phase === 'downloading'
                  ? `Baixando atualização: ${Math.round(state.percent ?? 0)}%`
                  : state.phase === 'checking'
                    ? 'Buscando atualizações…'
                    : state.phase === 'current'
                      ? 'Aplicativo atualizado'
                      : state.phase === 'error'
                        ? 'Não foi possível atualizar'
                        : state.phase === 'disabled'
                          ? state.message
                          : 'LSNGrace'}
          </span>
          {state.phase === 'error' && (
            <span title={state.message}> — {state.message || 'Tente novamente mais tarde.'}</span>
          )}
          {state.phase === 'available' ? (
            <button
              onClick={() => {
                setOpened(true);
                void invoke(() => api.download());
              }}
            >
              Atualizar
            </button>
          ) : state.phase === 'ready' ? (
            <button onClick={() => void install()}>Reiniciar e instalar</button>
          ) : (
            <button
              disabled={['checking', 'downloading', 'disabled'].includes(state.phase)}
              onClick={() => void invoke(() => api.check())}
            >
              Buscar atualização
            </button>
          )}
          <button onClick={dismiss} aria-label="Fechar aviso de atualização">
            {state.phase === 'available' ? 'Agora não' : 'Fechar'}
          </button>
        </>
      )}
    </aside>
  );
}
