async function searchWeb(query) {
  if (!process.env.TAVILY_API_KEY) {
    console.error('❌ [Nexon AI] TAVILY_API_KEY missing - skipping web search');
    throw new Error('Search API is not configured');
  }

  console.log(`🔍 [Nexon AI] Web search: "${query.slice(0, 80)}"`);

  const response = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: process.env.TAVILY_API_KEY,
      query,
      search_depth: 'basic',
      max_results: 5,
      include_answer: false,
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    console.error('\n❌ [Nexon AI] Web search API error');
    console.error('Status:', response.status);
    console.error('Body:', body);
    throw new Error('Web search failed');
  }

  const data = await response.json();
  return (data.results || []).map((item) => ({
    title: item.title,
    url: item.url,
    content: item.content,
  }));
}

module.exports = { searchWeb };
