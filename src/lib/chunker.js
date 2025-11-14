// src/lib/chunker.js

export function splitText(text, chunkSize = 300, overlap = 50) {
  // ⭐ VALIDATE INPUT - Must be a non-empty string
  if (typeof text !== 'string' || text.length === 0) {
    console.warn('splitText: Invalid input - must be non-empty string');
    return [];
  }
  
  // ⭐ SANITIZE PARAMETERS - Prevent negative/zero values
  chunkSize = Math.max(1, Math.floor(chunkSize));
  overlap = Math.max(0, Math.floor(overlap));
  
  // ⭐ PREVENT INFINITE LOOP - Overlap MUST be less than chunkSize
  if (overlap >= chunkSize) {
    console.warn(`splitText: overlap (${overlap}) >= chunkSize (${chunkSize}), forcing overlap to ${Math.floor(chunkSize / 2)}`);
    overlap = Math.floor(chunkSize / 2);
  }
  
  const chunks = [];
  let start = 0;
  let iterations = 0;
  const maxIterations = 10000; // ⭐ SAFETY KILL SWITCH
  
  // ⭐ MAIN LOOP with safety guard
  while (start < text.length && iterations < maxIterations) {
    iterations++;
    
    const end = Math.min(start + chunkSize, text.length);
    let chunk = text.substring(start, end);
    
    // Smart split at sentence/line boundary
    if (end < text.length) {
      const lastPeriod = chunk.lastIndexOf('.');
      const lastNewline = chunk.lastIndexOf('\n');
      const splitPoint = Math.max(lastPeriod, lastNewline);
      
      if (splitPoint > chunkSize * 0.7) {
        chunk = chunk.substring(0, splitPoint + 1);
      }
    }
    
    // Only push non-empty chunks
    if (chunk.trim().length > 0) {
      chunks.push(chunk);
    }
    
    // Calculate next position
    const newStart = end - overlap;
    
    // ⭐ ENSURE FORWARD PROGRESS - Prevent infinite loops
    if (newStart <= start) {
      start = start + 1; // Force at least 1 character forward
    } else {
      start = newStart;
    }
  }
  
  if (iterations >= maxIterations) {
    console.error('⚠️ splitText: ABORTED - Hit max iterations to prevent infinite loop');
  }
  
  return chunks;
}