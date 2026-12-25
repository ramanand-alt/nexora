const { isSeenBy, orderFeed, shuffle, stripViewers } = require('./feedOrder');

describe('feed ordering', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('places unseen posts before seen posts for the current viewer', () => {
    const posts = [
      { _id: 'seen', viewers: ['viewer'] },
      { _id: 'unseen-a', viewers: [] },
      { _id: 'unseen-b' },
    ];

    const ordered = orderFeed(posts, 'viewer');

    expect(ordered.slice(0, 2).map((post) => post._id).sort()).toEqual([
      'unseen-a',
      'unseen-b',
    ]);
    expect(ordered[2]._id).toBe('seen');
    expect(posts[0]._id).toBe('seen');
  });

  test('treats every post as unseen for a guest', () => {
    const posts = [{ viewers: ['viewer'] }];

    expect(isSeenBy(posts[0], null)).toBe(false);
    expect(orderFeed(posts, null)).toEqual(posts);
  });

  test('shuffles a copy and strips viewer IDs from feed results', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0);
    const posts = [{ _id: 'a' }, { _id: 'b' }, { _id: 'c' }];
    const shuffled = shuffle(posts);

    expect(shuffled).toEqual([{ _id: 'b' }, { _id: 'c' }, { _id: 'a' }]);
    expect(posts[0]._id).toBe('a');
    expect(stripViewers({ _id: 'post', viewers: ['private-viewer-id'] })).toEqual({
      _id: 'post',
    });
  });
});
