import { openDB } from 'idb';
import { callGemini } from '../lib/llm.js';
import { saveMessage, getRecentHistory } from '../lib/db.js';
import { parseFile } from '../lib/parser.js';
import { splitText } from '../lib/chunker.js';
import { getEmbeddings } from '../lib/embedder.js';
import apiKey from '../data/api-key.json' assert { type: 'json' };

self.addEventListener('error', (event) => {
  console.error('🚨 GLOBAL ERROR:', event.error);
  console.error('Stack:', event.error.stack);
});

self.addEventListener('unhandledrejection', (event) => {
  console.error('🚨 UNHANDLED PROMISE REJECTION:', event.reason);
  event.preventDefault();
});

console.log('🚀 Service Worker Starting...');

chrome.runtime.onInstalled.addListener(async () => {
  const db = await openDB('ragDB', 1, {
    upgrade(db) {
      // Create stores
      const convStore = db.createObjectStore('conversations', { keyPath: 'id', autoIncrement: true });
      db.createObjectStore('documents', { keyPath: 'docId' });
      db.createObjectStore('vectors', { keyPath: 'docId' });
      
      // ⭐ CRITICAL: Create timestamp index for efficient queries
      convStore.createIndex('timestamp', 'timestamp');
    },
  });
  console.log('✅ Database initialized');
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  (async () => {
    try {
      if (request.action === 'chat') {
        const response = await handleChat(request.message);
        sendResponse({ success: true, ...response });
      } else if (request.action === 'index') {
        const response = await handleIndex(request.filename, request.content);
        sendResponse({ success: true, ...response });
      }
    } catch (error) {
      console.error('Worker error:', error);
      sendResponse({ success: false, text: `Error: ${error.message}` });
    }
  })();
  return true;
});

async function handleChat(message) {
  console.log('📝 User message:', message);
  
  const history = await getRecentHistory(6);
  const response = await callGemini(message, apiKey.gemini, history);
  
  await saveMessage('user', message);
  await saveMessage('assistant', response);
  
  return { text: response };
}

async function handleIndex(filename, content) {
  console.log('📄 Processing:', filename);
  
  // Step 1: Parse
  const text = await parseFile(filename, content);
  console.log('✅ Parsed text length:', text.length);
  
  // Step 2: Chunk
  const chunks = splitText(text, 300, 50);
  console.log('✅ Chunks:', chunks.length);
  
  // ⭐ ADD VALIDATION
  if (!Array.isArray(chunks) || chunks.length === 0) {
    throw new Error(`No valid chunks created from ${filename}`);
  }
  
  // Step 3: Embed
  const embeddings = await getEmbeddings(chunks);
  console.log('✅ Embeddings generated:', embeddings.length);
  
  // ⭐ VALIDATE MATCHING LENGTHS
  if (!Array.isArray(embeddings) || embeddings.length !== chunks.length) {
    throw new Error(`Embedding mismatch: ${chunks.length} chunks but ${embeddings?.length} embeddings`);
  }

  // Step 4: Store
  const db = await openDB('ragDB', 1);
  const tx = db.transaction(['documents', 'vectors'], 'readwrite');
  
  // ⭐ USE for-of loop for better async handling
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const embedding = embeddings[i];
    
    // ⭐ VALIDATE EACH EMBEDDING
    if (!Array.isArray(embedding)) {
      console.error(`❌ Invalid embedding at index ${i}:`, embedding);
      continue; // Skip this one
    }
    
    const docId = `${filename}-${i}`;
    tx.objectStore('documents').put({
      docId,
      filename,
      chunkIndex: i,
      text: chunk,
      timestamp: Date.now()
    });
    tx.objectStore('vectors').put({
      docId,
      vector: embedding,  // ✅ Now guaranteed to exist
      metadata: { filename, chunkIndex: i }
    });
  }
  
  await tx.done;
  console.log('✅ Indexed successfully');
  
  return { text: `✅ Indexed "${filename}" (${chunks.length} chunks)` };
}