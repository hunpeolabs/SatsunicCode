"""number-of-music-playlists dsa-358-v1; algorithmic Python json-solve-v1."""
MOD = 1000000007

def solve_number_of_music_playlists(data):
    songs, length, cooldown = (data['songs'], data['length'], data['cooldown'])
    previous = [1] + [0] * songs
    for _ in range(length):
        following = [0] * (songs + 1)
        for used in range(songs + 1):
            if used < songs:
                following[used + 1] = (following[used + 1] + previous[used] * (songs - used)) % MOD
            if used > cooldown:
                following[used] = (following[used] + previous[used] * (used - cooldown)) % MOD
        previous = following
    return previous[songs]

def solve(data):
    return solve_number_of_music_playlists(data)
