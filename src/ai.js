// Model bahasa bawaan browser (Chrome Prompt API / Gemini Nano), opsional & eksperimental.
// Hanya dipakai bila model SUDAH tersedia di perangkat; tidak memicu unduhan, tidak ada server.
// Model hanya diminta merapikan jawaban yang angkanya sudah dihitung assistant.js.

export async function llmAvailable() {
  try {
    const LM = globalThis.LanguageModel
    if (!LM?.availability) return false
    return (await LM.availability()) === 'available'
  } catch { return false }
}

let session = null
async function getSession() {
  if (session) return session
  session = await globalThis.LanguageModel.create({
    initialPrompts: [{
      role: 'system',
      content: 'Kamu asisten keuangan aplikasi Duitin. Jawab dalam Bahasa Indonesia santai, maksimal 3 kalimat. ' +
        'Pakai HANYA angka dari FAKTA dan JAWABAN DASAR; jangan mengarang angka baru. Bukan nasihat investasi.'
    }]
  })
  return session
}

export async function askLLM(question, facts, baseAnswer, timeoutMs = 12000) {
  const s = await getSession()
  const prompt = `FAKTA:\n${facts}\n\nJAWABAN DASAR:\n${baseAnswer}\n\nPERTANYAAN: ${question}\nTulis ulang jawaban dasar secara natural.`
  return await Promise.race([
    s.prompt(prompt),
    new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), timeoutMs))
  ])
}
