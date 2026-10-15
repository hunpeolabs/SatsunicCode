"""design-twitter dsa-220-v1; algorithmic Python json-solve-v1."""
from collections import defaultdict

def solve_design_twitter(data):
    follows, posts, result = (defaultdict(set), [], [])
    for op in data['operations']:
        action = op['op']
        if action == 'post':
            posts.append((op['user'], op['tweet']))
            result.append(None)
        elif action in ('follow', 'unfollow'):
            if op['follower'] != op['followee']:
                if action == 'follow':
                    follows[op['follower']].add(op['followee'])
                else:
                    follows[op['follower']].discard(op['followee'])
            result.append(None)
        else:
            users = follows[op['user']] | {op['user']}
            result.append([tweet for user, tweet in reversed(posts) if user in users][:10])
    return result

def solve(data):
    return solve_design_twitter(data)
