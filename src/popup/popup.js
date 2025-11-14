// src/popup/popup.js
const messagesEl = document.getElementById('messages');
const inputEl = document.getElementById('input');
const sendBtn = document.getElementById('send');
const fileInput = document.getElementById('file-input');

// Initialize with welcome message
addMessage('Welcome! Upload a document to start.', 'assistant');

function addMessage(text, sender) {
  const div = document.createElement('div');
  div.className = `message ${sender}`;
  div.textContent = text;
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

async function sendMessage(message) {
  try {
    const response = await chrome.runtime.sendMessage({ 
      action: 'chat', 
      message 
    });
    
    if (response.success) {
      return response.text;
    } else {
      return `Error: ${response.text}`;
    }
  } catch (error) {
    console.error('Popup error:', error);
    return `Error sending message: ${error.message}`;
  }
}

// Chat handler
sendBtn.onclick = async () => {
  const message = inputEl.value.trim();
  if (!message) return;
  
  addMessage(message, 'user');
  inputEl.value = '';
  
  const responseText = await sendMessage(message);
  addMessage(responseText, 'assistant');
};

// Enter key handler
inputEl.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') sendBtn.onclick();
});

// File upload handler
fileInput.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  
  addMessage(`📄 Processing ${file.name}...`, 'assistant');
  
  const reader = new FileReader();
  
  reader.onload = async (event) => {
    try {
      const content = event.target.result;
      
      const response = await chrome.runtime.sendMessage({
        action: "index",
        filename: file.name,
        content: content
      });
      
      if (response.success) {
        addMessage(response.text, 'assistant');
      } else {
        addMessage(`❌ ${response.text}`, 'assistant');
      }
    } catch (error) {
      console.error('Upload error:', error);
      addMessage(`❌ Upload failed: ${error.message}`, 'assistant');
    }
  };
  
  reader.onerror = () => {
    addMessage(`❌ Failed to read file: ${reader.error}`, 'assistant');
  };
  
  reader.readAsText(file);
});