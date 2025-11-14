// src/lib/embedder.js
import { pipeline } from '@xenova/transformers';

let embedder = null;

export async function getEmbeddings(texts) {
  try {
    if (!embedder) {
      embedder = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
    }
    
    const textArray = Array.isArray(texts) ? texts : [texts];
    const validTexts = textArray.filter(t => typeof t === 'string' && t.length > 0);
    
    if (validTexts.length === 0) {
      return [new Array(384).fill(0)];
    }

    const rawOutput = await embedder(validTexts, { pooling: 'mean', normalize: true });
    
    // ⭐ SAFE EXTRACTION FUNCTION
    const safeExtract = (item) => {
      try {
        let floatArray;
        if (item?.data instanceof Float32Array) {
          floatArray = item.data;
        } else if (item instanceof Float32Array) {
          floatArray = item;
        } else if (Array.isArray(item)) {
          return item.slice(0, 384); // Already an array
        } else {
          return new Array(384).fill(0);
        }
        
        // ✅ SAFE conversion with bounds check
        const arr = Array.from(floatArray);
        return arr.slice(0, Math.min(384, arr.length));
      } catch (e) {
        console.error('Failed to extract embedding:', e);
        return new Array(384).fill(0);
      }
    };

    // Handle output formats
    if (rawOutput?.data instanceof Float32Array) {
      return [safeExtract(rawOutput)];
    } else if (Array.isArray(rawOutput)) {
      return rawOutput.map(safeExtract);
    } else {
      return validTexts.map(() => new Array(384).fill(0));
    }
  } catch (error) {
    console.error('Embedding failed:', error);
    const count = Array.isArray(texts) ? texts.length : 1;
    return Array(count).fill(null).map(() => new Array(384).fill(0));
  }
}