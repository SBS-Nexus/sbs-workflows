import type { CourseDraft } from '@/domain/content/schema';
import { orientierungModule } from './modules/orientierung';
import { arbeitsplatzModule } from './modules/arbeitsplatz';
import { llmGrundlagenModule } from './modules/llm-grundlagen';
import { promptingModule } from './modules/prompting';
import { kiVerantwortungModule } from './modules/ki-verantwortung';
import { mlGrundlagenModule } from './modules/ml-grundlagen';
import { gitGrundlagenModule } from './modules/git-grundlagen';
import { gitZusammenarbeitModule } from './modules/git-zusammenarbeit';
import { embeddingsRetrievalModule } from './modules/embeddings-retrieval';
import { ragModule } from './modules/rag';
import { httpApisModule } from './modules/http-apis';
import { kiApisModule } from './modules/ki-apis';
import { structuredToolsModule } from './modules/structured-tools';
import { toolCallingPraxisModule } from './modules/tool-calling-praxis';
import { kiAgentenModule } from './modules/ki-agenten';
import { mcpModule } from './modules/mcp';
import { kiSicherheitModule } from './modules/ki-sicherheit';
import { evaluationenModule } from './modules/evaluationen';
import { kiGovernanceModule } from './modules/ki-governance';
import { enterpriseAiModule } from './modules/enterprise-ai';
import { aiCodingModule } from './modules/ai-coding';
import { ciCdModule } from './modules/ci-cd';
import { fortgeschritteneTechnikenModule } from './modules/fortgeschrittene-techniken';

export const course: CourseDraft = {
  slug: 'aipfad-grundlagen',
  title: 'AIPfad Grundlagen',
  description:
    'Der Einstieg in AIPfad: Orientierung, technischer Arbeitsplatz, LLM-Grundlagen, Prompting, verantwortungsvoller KI-Einsatz, maschinelles Lernen, Git und GitHub, Embeddings und semantische Suche, RAG, HTTP und APIs, KI-APIs und SDKs, strukturierte Ausgaben und Tool Calling, KI-Agenten, MCP, KI-Sicherheit, Evaluationen, KI-Governance in Deutschland, Österreich und der Schweiz, Enterprise AI, AI-Coding, CI/CD sowie fortgeschrittene Techniken wie Fine-Tuning, Quantisierung und längeres Nachdenken. Der vollständige Lehrplan geht weit darüber hinaus — siehe docs/LEHRPLAN.md.',
  version: '1.0.0',
  modules: [
    orientierungModule,
    arbeitsplatzModule,
    llmGrundlagenModule,
    promptingModule,
    kiVerantwortungModule,
    mlGrundlagenModule,
    gitGrundlagenModule,
    gitZusammenarbeitModule,
    embeddingsRetrievalModule,
    ragModule,
    httpApisModule,
    kiApisModule,
    structuredToolsModule,
    toolCallingPraxisModule,
    kiAgentenModule,
    mcpModule,
    kiSicherheitModule,
    evaluationenModule,
    kiGovernanceModule,
    enterpriseAiModule,
    aiCodingModule,
    ciCdModule,
    fortgeschritteneTechnikenModule,
  ],
};
