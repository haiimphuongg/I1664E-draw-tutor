/** App-side (camelCase) types. Wire (snake_case) types live in mappers.ts only. */

export interface Step {
  index: number;
  name: string;
  imagePath: string;
  shadowPath?: string;
}

export interface Generation {
  generationId: string;
  imagePath: string;
}

export interface GenerateRequest {
  sessionId: string;
  sketchPng: Blob;
  attributes: Record<string, string>;
}

export interface DecomposeRequest {
  sessionId: string;
  generationId: string;
}

export interface DecomposeResponse {
  generationId: string;
  steps: Step[];
}

export interface TutorApi {
  generate(req: GenerateRequest): Promise<Generation>;
  decompose(req: DecomposeRequest): Promise<DecomposeResponse>;
}
