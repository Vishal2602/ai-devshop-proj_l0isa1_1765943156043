import englishWords from '../data/wordlists/english.json'
import quotes from '../data/wordlists/quotes.json'

// Shuffle array using Fisher-Yates
function shuffle(array) {
  const arr = [...array]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

// Add punctuation to a word
function addPunctuation(word, position) {
  const endPunctuation = ['.', ',', '!', '?', ';', ':']
  const startPunctuation = ['"', "'"]

  if (position === 'end' && Math.random() > 0.7) {
    return word + endPunctuation[Math.floor(Math.random() * endPunctuation.length)]
  }
  if (position === 'start' && Math.random() > 0.9) {
    return startPunctuation[Math.floor(Math.random() * startPunctuation.length)] + word
  }
  return word
}

// Add numbers to words
function addNumbers(words) {
  const result = []
  for (let i = 0; i < words.length; i++) {
    if (Math.random() > 0.85) {
      result.push(String(Math.floor(Math.random() * 1000)))
    }
    result.push(words[i])
  }
  return result
}

export function generateWords(count, options = {}) {
  const { punctuation = false, numbers = false } = options

  let words = shuffle(englishWords.words).slice(0, count * 2)

  if (punctuation) {
    words = words.map((word, i) => {
      if (i === 0 || words[i - 1].match(/[.!?]$/)) {
        word = word.charAt(0).toUpperCase() + word.slice(1)
      }
      return addPunctuation(word, 'end')
    })
  }

  if (numbers) {
    words = addNumbers(words)
  }

  return words.slice(0, count)
}

export function generateTimeWords(options = {}) {
  // Generate enough words for a long typing session
  return generateWords(200, options)
}

export function getRandomQuote() {
  const quote = quotes.quotes[Math.floor(Math.random() * quotes.quotes.length)]
  return {
    text: quote.text,
    author: quote.author,
    words: quote.text.split(' ')
  }
}

export function parseCustomText(text) {
  return text.trim().split(/\s+/).filter(word => word.length > 0)
}
