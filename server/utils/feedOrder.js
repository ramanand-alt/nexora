function shuffle(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function isSeenBy(post, viewerId) {
  if (!viewerId) return false;
  const viewerKey = String(viewerId);
  return (post.viewers || []).some((viewer) => {
    const id = viewer && typeof viewer === 'object' && viewer._id
      ? viewer._id
      : viewer;
    return String(id) === viewerKey;
  });
}

function orderFeed(posts, viewerId) {
  const unseen = [];
  const seen = [];
  const promoted = [];

  for (const post of posts || []) {
    if (post?.promoted) {
      promoted.push(post);
      continue;
    }
    (isSeenBy(post, viewerId) ? seen : unseen).push(post);
  }

  return [...promoted, ...shuffle(unseen), ...shuffle(seen)];
}

function stripViewers(post) {
  if (typeof post.toObject === 'function') {
    const result = post.toObject();
    delete result.viewers;
    return result;
  }

  const { viewers, ...result } = post;
  return result;
}

module.exports = { isSeenBy, orderFeed, shuffle, stripViewers };
