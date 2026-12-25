const AiMemory = require('../models/AiMemory');

async function getRelevantMemory(userId, query, limit = 8) {
  if (!userId) return '';
  const memories = await AiMemory.find({ user: userId, active: true })
    .sort({ updatedAt: -1 })
    .limit(40)
    .lean();

  if (!memories.length) return '';

  const words = String(query || '').toLowerCase().split(/\W+/).filter((word) => word.length > 2);
  return memories
    .map((memory) => {
      const text = `${memory.key || ''} ${memory.value}`.toLowerCase();
      const overlap = words.reduce((count, word) => count + (text.includes(word) ? 1 : 0), 0);
      return { memory, score: overlap + (memory.confidence || 0) };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ memory }) =>
      `- [${memory.kind}${memory.key ? ':' + memory.key : ''}] ${memory.value}`
    )
    .join('\n');
}

async function saveMemory(userId, { kind, key, value, confidence } = {}) {
  if (!userId || !kind || !value) return null;
  const existing = await AiMemory.findOne({
    user: userId,
    kind,
    ...(key ? { key } : {}),
  });
  if (existing) {
    existing.value = value;
    existing.confidence = confidence ?? existing.confidence;
    existing.active = true;
    await existing.save();
    return existing;
  }
  return AiMemory.create({ user: userId, kind, key, value, confidence });
}

module.exports = { getRelevantMemory, saveMemory };
