'use client';

import { useState } from 'react';
import { recordLabCompletionAction } from '@/server/actions/lab-actions';
import { TokenizerLab } from './tokenizer-lab';
import { ContextWindowLab } from './context-window-lab';
import { TerminalLab } from './terminal-lab';
import { GitStateLab } from './git-state-lab';
import { BranchLab } from './branch-lab';
import { MergeConflictLab } from './merge-conflict-lab';
import { SemanticRetrievalLab } from './semantic-retrieval-lab';
import { RagPipelineLab } from './rag-pipeline-lab';
import { istWerkzeugschleife } from '@/domain/labs/werkzeugschleife-config';
import { ToolCallingLab } from './tool-calling-lab';
import { WerkzeugschleifeLab } from './werkzeugschleife-lab';
import { HttpApiLab } from './http-api-lab';
import { KiApiLab } from './ki-api-lab';
import { MlModellLab } from './ml-modell-lab';
import { ModellWerkstattLab } from './modell-werkstatt-lab';

export function LabRunner({
  slug,
  kind,
  config,
}: {
  slug: string;
  kind:
    | 'TERMINAL'
    | 'TOKENIZER'
    | 'CONTEXT_WINDOW'
    | 'GIT_STATE'
    | 'BRANCH'
    | 'MERGE_CONFLICT'
    | 'SEMANTIC_RETRIEVAL'
    | 'RAG_PIPELINE'
    | 'TOOL_CALLING'
    | 'HTTP_API'
    | 'AI_API'
    | 'ML_MODEL'
    | 'MODEL_WORKSHOP';
  config: unknown;
}): React.ReactElement {
  const [saved, setSaved] = useState(false);

  /**
   * Meldet zurück, ob der Abschluss wirklich gespeichert wurde. Die Sperre
   * wird erst NACH dem erfolgreichen Speichern gesetzt — vorher blieb ein
   * fehlgeschlagener Versuch für immer gesperrt (Code-Review auf PR #29).
   */
  async function complete(): Promise<boolean> {
    if (saved) return true;
    try {
      await recordLabCompletionAction(slug, { completedAt: new Date().toISOString() });
      setSaved(true);
      return true;
    } catch {
      return false;
    }
  }

  switch (kind) {
    case 'TOKENIZER':
      return <TokenizerLab config={config} onCompleteAction={complete} />;
    case 'CONTEXT_WINDOW':
      return <ContextWindowLab config={config} onCompleteAction={complete} />;
    case 'TERMINAL':
      return <TerminalLab config={config} onCompleteAction={complete} />;
    case 'GIT_STATE':
      return <GitStateLab config={config} onCompleteAction={complete} />;
    case 'BRANCH':
      return <BranchLab config={config} onCompleteAction={complete} />;
    case 'MERGE_CONFLICT':
      return <MergeConflictLab config={config} onCompleteAction={complete} />;
    case 'SEMANTIC_RETRIEVAL':
      return <SemanticRetrievalLab config={config} onCompleteAction={complete} />;
    case 'RAG_PIPELINE':
      return <RagPipelineLab config={config} onCompleteAction={complete} />;
    case 'TOOL_CALLING':
      return istWerkzeugschleife(config) ? (
        <WerkzeugschleifeLab config={config} onCompleteAction={complete} />
      ) : (
        <ToolCallingLab config={config} onCompleteAction={complete} />
      );
    case 'HTTP_API':
      return <HttpApiLab config={config} onCompleteAction={complete} />;
    case 'AI_API':
      return <KiApiLab config={config} onCompleteAction={complete} />;
    case 'ML_MODEL':
      return <MlModellLab config={config} onCompleteAction={complete} />;
    case 'MODEL_WORKSHOP':
      return <ModellWerkstattLab config={config} onCompleteAction={complete} />;
  }
}
