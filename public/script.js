const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');

// Store conversation history to send to API
const conversationHistory = [];

form.addEventListener('submit', async function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  // Add user message to chat UI
  appendMessage('user', userMessage);
  input.value = '';

  // Add user message to conversation history
  conversationHistory.push({ role: 'user', text: userMessage });

  // Show thinking message and get reference to it
  const thinkingElement = appendMessage('bot', 'Thinking...', true);

  try {
    // Build conversation payload for API
    const payload = {
      conversation: conversationHistory
    };

    // Send request to backend
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    // Check if response is OK
    if (!response.ok) {
      throw new Error(`Server error: ${response.status}`);
    }

    const data = await response.json();

    // Check if result exists
    if (!data.result) {
      throw new Error('No result received from server');
    }

    const aiResponse = data.result;

    // Add AI response to conversation history
    conversationHistory.push({ role: 'model', text: aiResponse });

    // Remove thinking animation and replace with formatted response
    thinkingElement.classList.remove('thinking');
    thinkingElement.innerHTML = markdownToHtml(aiResponse);

  } catch (error) {
    console.error('Error:', error);

    // Replace thinking message with error message
    const errorMessage = error.message.includes('Failed to fetch')
      ? 'Failed to get response from server.'
      : 'Sorry, no response received.';

    thinkingElement.classList.remove('thinking');
    thinkingElement.textContent = errorMessage;
  }
});

/**
 * Append a message to the chat box
 * @param {string} sender - 'user' or 'bot'
 * @param {string} text - Message text
 * @param {boolean} isThinking - Whether this is a thinking message with animation
 * @returns {HTMLElement} - The created message element
 */
function appendMessage(sender, text, isThinking = false) {
  const msg = document.createElement('div');
  msg.classList.add('message', sender);

  if (isThinking) {
    msg.classList.add('thinking');
    msg.textContent = text;
  } else if (sender === 'bot') {
    msg.innerHTML = markdownToHtml(text);
  } else {
    msg.textContent = text;
  }

  chatBox.appendChild(msg);

  // Auto-scroll to bottom
  chatBox.scrollTop = chatBox.scrollHeight;

  return msg;
}

/**
 * Convert markdown text to HTML
 * Supports: **bold**, *italic*, # headings, - lists, ---, line breaks
 * @param {string} markdown - Markdown text
 * @returns {string} - HTML string
 */
function markdownToHtml(markdown) {
  let html = markdown;

  // Escape HTML special characters first to prevent injection
  html = html
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Split by double newlines for paragraphs
  const paragraphs = html.split(/\n\n+/);

  html = paragraphs
    .map(para => {
      // Handle horizontal rule (---)
      if (para.trim() === '---') {
        return '<hr>';
      }

      // Handle headings (# ## ### etc)
      para = para.replace(/^(#{1,6})\s+(.+)$/gm, (match, hashes, content) => {
        const level = hashes.length;
        return `<h${level + 1}>${content}</h${level + 1}>`;
      });

      // Handle bold (**text**)
      para = para.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

      // Handle italic (*text*)
      para = para.replace(/\*(.+?)\*/g, '<em>$1</em>');

      // Handle lists (lines starting with -)
      if (para.includes('- ')) {
        const listItems = para.split('\n').filter(line => line.trim());
        const htmlList = listItems
          .map(item => {
            if (item.trim().startsWith('- ')) {
              return `<li>${item.trim().substring(2)}</li>`;
            }
            return `<li>${item.trim()}</li>`;
          })
          .join('');
        return `<ul>${htmlList}</ul>`;
      }

      // Handle line breaks within paragraphs
      para = para.replace(/\n/g, '<br>');

      // Wrap in paragraph tags if not empty
      return para.trim() ? `<p>${para}</p>` : '';
    })
    .join('');

  return html;
}
