/// <reference lib="webworker" />

type InMessage =
  | { type: 'warm' }
  | { type: 'query'; id: number; query: string; candidates: string[] };

type OutMessage =
  | { type: 'status'; status: 'loading' | 'ready' | 'fallback'; detail?: string }
  | { type: 'result'; id: number; scores: number[] };

interface TensorLike {
  data: Float32Array | number[];
  dims: number[];
}

type FeatureExtractor = (
  text: string,
  options?: { pooling?: string; normalize?: boolean },
) => Promise<TensorLike>;

const ctx = self as unknown as {
  onmessage: ((event: MessageEvent<InMessage>) => void) | null;
  postMessage: (message: OutMessage) => void;
};

const MODEL = 'Xenova/paraphrase-multilingual-MiniLM-L12-v2';

let extractor: FeatureExtractor | null = null;
let starting: Promise<void> | null = null;

function post(message: OutMessage) {
  ctx.postMessage(message);
}

async function start() {
  if (extractor || starting) return starting ?? undefined;
  starting = (async () => {
    try {
      post({ type: 'status', status: 'loading', detail: 'WebGPU' });
      const { pipeline, env } = await import('@huggingface/transformers');
      env.allowLocalModels = false;
      env.useBrowserCache = true;
      try {
        extractor = (await pipeline('feature-extraction', MODEL, {
          device: 'webgpu',
          dtype: 'q8',
        })) as unknown as FeatureExtractor;
      } catch {
        post({ type: 'status', status: 'loading', detail: 'WASM fallback' });
        extractor = (await pipeline('feature-extraction', MODEL, {
          device: 'wasm',
        })) as unknown as FeatureExtractor;
      }
      post({ type: 'status', status: 'ready' });
    } catch (error) {
      post({
        type: 'status',
        status: 'fallback',
        detail: error instanceof Error ? error.message.slice(0, 160) : 'model unavailable',
      });
    } finally {
      starting = null;
    }
  })();
  return starting;
}

function pool(tensor: TensorLike): number[] {
  const values = tensor.data instanceof Float32Array ? tensor.data : new Float32Array(tensor.data);
  const dims = tensor.dims;
  const seq = dims.length >= 3 ? dims[1] : 1;
  const hidden = dims.length >= 3 ? dims[2] : dims.length === 2 ? dims[1] : values.length;
  const vector = new Array<number>(hidden).fill(0);
  for (let i = 0; i < seq; i += 1) {
    for (let h = 0; h < hidden; h += 1) {
      vector[h] += values[i * hidden + h] ?? 0;
    }
  }
  return vector.map((value) => value / Math.max(seq, 1));
}

function cosine(a: number[], b: number[]): number {
  const length = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  return denominator === 0 ? 0 : dot / denominator;
}

async function embed(text: string): Promise<number[]> {
  if (!extractor) throw new Error('Model not loaded');
  const output = await extractor(text, { pooling: 'mean', normalize: true });
  return pool(output);
}

ctx.onmessage = (event) => {
  const message = event.data;
  if (message.type === 'warm') {
    void start();
    return;
  }
  if (message.type === 'query') {
    void (async () => {
      await start();
      if (!extractor) return;
      try {
        const queryVector = await embed(message.query);
        const scores: number[] = [];
        for (const candidate of message.candidates) {
          scores.push(cosine(queryVector, await embed(candidate)));
        }
        post({ type: 'result', id: message.id, scores });
      } catch (error) {
        post({
          type: 'status',
          status: 'fallback',
          detail: error instanceof Error ? error.message.slice(0, 160) : 'inference failed',
        });
      }
    })();
  }
};

export {};
