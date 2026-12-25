const Post = require('../models/Post');
const Business = require('../models/Business');
const Event = require('../models/Event');
const User = require('../models/User');

async function buildPlatformContext({ message, userId }) {
  const q = String(message || '').toLowerCase();
  const sections = [];

  const wantsPosts = /post|feed|trending|discover|write|content|share/.test(q);
  const wantsCompanies = /compan|business|hiring|job|employer|startup/.test(q);
  const wantsEvents = /event|hackathon|seminar|workshop|conference|webinar|meetup|festival|competition/.test(q);
  const wantsUsers = /people|user|who|find.*person|profile|friend|companion/.test(q);

  const stop = new Set([
    'what', 'who', 'where', 'when', 'how', 'is', 'are', 'the', 'a', 'an', 'to', 'for',
    'of', 'in', 'on', 'about', 'find', 'show', 'me', 'posts', 'post', 'companies',
    'company', 'events', 'event', 'people', 'users', 'nexora', 'please', 'can', 'you',
    'any', 'there', 'have', 'has', 'do', 'does',
  ]);
  const keywords = q
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 && !stop.has(word))
    .slice(0, 4);
  const kwRegex = keywords.length
    ? { $regex: keywords.join('|'), $options: 'i' }
    : null;

  const shouldFetchPosts = wantsPosts || (!wantsCompanies && !wantsEvents && !wantsUsers);
  if (shouldFetchPosts) {
    const filter = { visibility: 'public' };
    if (kwRegex) filter.$or = [{ content: kwRegex }];
    const posts = await Post.find(filter)
      .populate('author', 'name occupation')
      .sort({ createdAt: -1 })
      .limit(8)
      .select('content author createdAt likes comments')
      .lean();
    if (posts.length) {
      sections.push(
        'RECENT POSTS:\n' +
          posts.map((post) =>
            `- ${post.author?.name || 'User'} (${post.author?.occupation || 'member'}): ${String(post.content || '')
              .slice(0, 280)
              .replace(/\s+/g, ' ')} [${(post.likes || []).length} likes, ${(post.comments || []).length} comments]`
          ).join('\n')
      );
    }
  }

  if (wantsCompanies) {
    const filter = { status: { $in: ['Verified', 'Pending'] } };
    if (kwRegex) {
      filter.$or = [
        { brandName: kwRegex },
        { businessCategory: kwRegex },
        { description: kwRegex },
      ];
    }
    const companies = await Business.find(filter)
      .select('brandName businessCategory description followers')
      .limit(8)
      .lean();
    if (companies.length) {
      sections.push(
        'COMPANIES:\n' +
          companies.map((company) =>
            `- ${company.brandName} (${company.businessCategory || 'company'}): ${String(company.description || '').slice(0, 200)} [${(company.followers || []).length} followers]`
          ).join('\n')
      );
    }
  }

  if (wantsEvents) {
    const filter = { status: 'Published' };
    if (kwRegex) {
      filter.$or = [{ title: kwRegex }, { tags: kwRegex }, { description: kwRegex }];
    }
    const events = await Event.find(filter)
      .populate('business', 'brandName')
      .sort({ eventStart: 1 })
      .limit(8)
      .select('title eventType eventStart mode business')
      .lean();
    if (events.length) {
      sections.push(
        'EVENTS:\n' +
          events.map((event) =>
            `- ${event.title} (${event.eventType}, ${event.mode}) on ${new Date(event.eventStart).toLocaleDateString()} by ${event.business?.brandName || 'a company'}`
          ).join('\n')
      );
    }
  }

  if (wantsUsers && kwRegex) {
    const users = await User.find({
      _id: { $ne: userId },
      $or: [{ name: kwRegex }, { occupation: kwRegex }, { skills: kwRegex }],
    })
      .select('name occupation company')
      .limit(8)
      .lean();
    if (users.length) {
      sections.push(
        'PEOPLE:\n' +
          users.map((user) =>
            `- ${user.name} (${user.occupation || 'member'}${user.company ? ', ' + user.company : ''})`
          ).join('\n')
      );
    }
  }

  return sections.join('\n\n');
}

module.exports = { buildPlatformContext };
