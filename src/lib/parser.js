export async function parseFile(filename, content) {
  console.log('📄 Parser received:', {
    filename,
    contentType: typeof content,
    contentLength: typeof content === 'string' ? content.length : content?.byteLength
  });

  try {
    if (filename.endsWith('.pdf')) {
      throw new Error('PDF support disabled. Use .txt or .md files only.');
    }
    
    // ⭐ FORCE STRING CONVERSION
    if (typeof content !== 'string') {
      throw new Error(`Expected string content, got ${typeof content}`);
    }
    
    // Return empty string if content is null/undefined
    return content || '';
  } catch (error) {
    console.error('❌ Parser error:', error);
    throw error;
  }
}