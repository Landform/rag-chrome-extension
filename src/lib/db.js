// src/lib/db.js
import { openDB } from 'idb';

const DB_NAME = 'ragDB';
const DB_VERSION = 1;

// Helper to get database instance
export async function getDB() {
  return openDB(DB_NAME, DB_VERSION);
}

// Save a message to conversation history
export async function saveMessage(role, message) {
  const db = await getDB();
  await db.add('conversations', {
    role, // 'user' or 'assistant'
    message,
    timestamp: Date.now()
  });
}

// Get recent conversation history (last N messages)
export async function getRecentHistory(limit = 6) {
  const db = await getDB();
  
  // ⭐ Use the timestamp index (MUCH faster than getAll)
  const messages = await db.getAllFromIndex('conversations', 'timestamp');
  
  return messages
    .sort((a, b) => b.timestamp - a.timestamp) // Newest first
    .slice(0, limit)
    .reverse(); // Return oldest → newest for chat history
}