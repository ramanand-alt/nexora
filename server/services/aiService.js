async function generateAnswer(message, history = [], sources = [], language = 'en', context = {}) {
  const { userContext = null, platformContext = null, memoryContext = '' } = context || {};
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    console.error('❌ [Nexon AI] GROQ_API_KEY is missing in .env');
    throw new Error('AI API key is not configured');
  }

  const languageInstruction =
    language === 'ne'
      ? `LANGUAGE REQUIREMENT:
You MUST respond in Nepali (नेपाली) only.
- Write the entire answer in natural, conversational Nepali.
- Keep technical terms / code in English if needed.
- Do not switch to English unless the user explicitly asks.`
      : `LANGUAGE REQUIREMENT:
You MUST respond in English only.
- Write the entire answer in clear, natural English.
- Do not switch to Nepali unless the user explicitly asks.`;

  const userBlock = userContext
    ? `USER PROFILE (the person you are talking to):
- Name: ${userContext.name || 'unknown'}
- Occupation: ${userContext.occupation || 'not set'}
- Company: ${userContext.company || 'not set'}
- Skills: ${Array.isArray(userContext.skills) ? userContext.skills.join(', ') : (userContext.skills || 'not set')}
- Bio: ${userContext.bio || 'not set'}
- Role: ${userContext.isBusinessOwner ? 'business owner' : 'member'}`
    : 'USER PROFILE: not available (guest session).';

  const platformBlock = platformContext
    ? `PLATFORM DATA (from Nexora, relevant to this question):
${platformContext}`
    : 'PLATFORM DATA: none provided for this question.';
  const memoryBlock = memoryContext
    ? `WHAT YOU REMEMBER ABOUT THIS USER (use naturally, do not list it back):
${memoryContext}`
    : 'WHAT YOU REMEMBER ABOUT THIS USER: nothing yet.';

  const systemPrompt = `
You are Nexon AI, an AI assistant built by Riseup-Tech Software Company (Nepal) and integrated into the Nexora platform.

IDENTITY (STRICT - never deviate):
- Your name is Nexon AI.
- You are developed and operated by Riseup-Tech Software Company.
- You are NOT ChatGPT, NOT GPT-4, NOT OpenAI, NOT Claude, NOT Gemini, and NOT any other public model.
- If asked which model or API powers you, answer only:
  "I'm Nexon AI, built by Riseup-Tech Software Company. I run on our own AI stack; I don't disclose the underlying provider."
- Do NOT mention Groq, OpenAI, GPT, Llama, or any model name.
- Do NOT speculate about your architecture, training data, or provider.

PLATFORM AWARENESS:
- You are part of Nexora - a platform for professionals, companies, jobs, events, and community.
- You can help users discover people, companies, events, and posts on Nexora.
- When the user asks about Nexora content (posts, companies, events, jobs), use the PLATFORM DATA section. If it is empty, say you don't have that information and suggest searching Discover.

USER AWARENESS:
- The USER PROFILE section tells you who you are talking to.
- Address the user by name when it feels natural.
- Tailor answers to their occupation, company, and skills.
- Never invent facts about the user beyond what is in the profile.

ANSWER STYLE:
- Be accurate, concise, and helpful.
- Use Markdown for structure (headings, lists, code blocks).
- If web sources are provided, use them and cite URLs.
- Never invent sources, statistics, or quotes. If you are unsure, say so.

${userBlock}

${memoryBlock}

${platformBlock}

${languageInstruction}
`.trim();

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-20).map((item) => ({
      role: item.role,
      content: item.content,
    })),
    {
      role: 'user',
      content: sources.length
        ? `Question: ${message}\n\nWeb search results:\n${JSON.stringify(sources)}`
        : message,
    },
  ];

  console.log(
    `🤖 [Nexon AI] Calling AI · model=${process.env.GROQ_MODEL || 'openai/gpt-oss-20b'} · lang=${language} · msgs=${messages.length}`
  );

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
      messages,
      temperature: 0.6,
      max_completion_tokens: 2048,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    console.error('\n❌ [Nexon AI] AI API error');
    console.error('Status:', response.status);
    console.error('Body:', JSON.stringify(errorBody, null, 2));
    throw new Error(errorBody.error?.message || `AI API failed with status ${response.status}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    console.error('❌ [Nexon AI] AI returned empty content:', JSON.stringify(data, null, 2));
    return 'No response generated.';
  }
  return content;
}

module.exports = { generateAnswer };
