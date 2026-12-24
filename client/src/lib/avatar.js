export function getUserAvatar(userOrName) {
  if (userOrName && typeof userOrName === 'object') {
    const url =
      userOrName.profileImageUrl ||
      userOrName.avatar ||
      userOrName.avatarUrl ||
      userOrName.profilePictureUrl;

    if (typeof url === 'string' && url.trim()) {
      return url;
    }

    const seed = encodeURIComponent(userOrName.name || 'User');
    return `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;
  }

  const seed = encodeURIComponent(userOrName || 'User');
  return `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;
}
