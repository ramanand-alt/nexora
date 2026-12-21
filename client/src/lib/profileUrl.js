export function profileUrl(userOrId) {
  if (!userOrId) return '/profile';
  if (typeof userOrId === 'string') return `/profile/${encodeURIComponent(userOrId)}`;
  if (userOrId.username) return `/profile/${encodeURIComponent(userOrId.username)}`;
  if (userOrId._id) return `/profile/${encodeURIComponent(userOrId._id)}`;
  if (userOrId.id) return `/profile/${encodeURIComponent(userOrId.id)}`;
  return '/profile';
}
