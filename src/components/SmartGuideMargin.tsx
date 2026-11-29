import { useCanvasPreferences } from '../state/canvasPreferences';
import { NumberField } from './Fields';
import { HelpTip } from './HelpTip';
export function SmartGuideMargin() {
  const margin = useCanvasPreferences((state) => state.guideMargin);
  const setMargin = useCanvasPreferences((state) => state.setGuideMargin);
  return (
    <div className="smart-guide-margin">
      <NumberField
        label="Margem das guias inteligentes (pt)"
        value={margin}
        min={0}
        max={144}
        step="1"
        onChange={setMargin}
      />
      <HelpTip>
        Alinha com uma margem interna à página e folga entre gráficos. Também orienta a posição da
        legenda dentro do gráfico. 0 remove as guias de margem; os alinhamentos normais continuam
        ativos. Ctrl/Cmd permite arrastar livremente.
      </HelpTip>
    </div>
  );
}
