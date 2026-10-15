"""Actual multidimensional dynamic programming and interval optimization."""
from collections import Counter, defaultdict
from functools import lru_cache
from math import comb


MOD = 1000000007


def solve_unique_paths(data):
    return str(comb(data['rows'] + data['columns'] - 2, data['rows'] - 1))


def solve_unique_paths_ii(data):
    grid = data['obstacles']
    dp = [1] + [0] * (len(grid[0]) - 1)
    for row in grid:
        for c, blocked in enumerate(row):
            if blocked:
                dp[c] = 0
            elif c:
                dp[c] += dp[c - 1]
    return str(dp[-1])


def lcs(a, b):
    previous = [0] * (len(b) + 1)
    for char in a:
        following = [0] * (len(b) + 1)
        for j in range(1, len(b) + 1):
            following[j] = previous[j - 1] + 1 if char == b[j - 1] else max(previous[j], following[j - 1])
        previous = following
    return previous[-1]


def solve_longest_common_subsequence(data):
    return lcs(data['a'], data['b'])


def solve_longest_palindromic_subsequence(data):
    return lcs(data['text'], data['text'][::-1])


def solve_last_stone_weight_ii(data):
    total, reachable = sum(data['stones']), 1
    for stone in data['stones']:
        reachable |= reachable << stone
    for value in range(total // 2, -1, -1):
        if reachable >> value & 1:
            return total - 2 * value
    return total


def solve_best_time_to_buy_and_sell_stock_with_cooldown(data):
    hold, sold, rest = float('-inf'), float('-inf'), 0
    for price in data['prices']:
        hold, sold, rest = max(hold, rest - price), hold + price, max(rest, sold)
    return max(rest, sold)


def solve_coin_change_ii(data):
    dp = [1] + [0] * data['amount']
    for coin in data['coins']:
        for total in range(coin, len(dp)):
            dp[total] += dp[total - coin]
    return str(dp[-1])


def solve_target_sum(data):
    counts = {0: 1}
    for value in data['values']:
        following = defaultdict(int)
        for total, count in counts.items():
            following[total + value] += count
            following[total - value] += count
        counts = following
    return str(counts.get(data['target'], 0))


def solve_interleaving_string(data):
    a, b, text = data['a'], data['b'], data['text']
    if len(a) + len(b) != len(text):
        return False
    dp = [True] + [False] * len(b)
    for i in range(len(a) + 1):
        for j in range(len(b) + 1):
            if i or j:
                dp[j] = (i > 0 and dp[j] and a[i - 1] == text[i + j - 1]) or (j > 0 and dp[j - 1] and b[j - 1] == text[i + j - 1])
    return dp[-1]


def solve_stone_game(data):
    piles = data['piles']
    if not piles:
        return False
    dp = [[0] * len(piles) for _ in piles]
    for i in range(len(piles) - 1, -1, -1):
        dp[i][i] = piles[i]
        for j in range(i + 1, len(piles)):
            dp[i][j] = max(piles[i] - dp[i + 1][j], piles[j] - dp[i][j - 1])
    return dp[0][-1] > 0


def solve_minimum_path_sum(data):
    grid = data['grid']
    dp = [0] + [float('inf')] * (len(grid[0]) - 1)
    for row in grid:
        for c, value in enumerate(row):
            dp[c] = value + min(dp[c], dp[c - 1] if c else float('inf'))
    return dp[-1]


def solve_longest_increasing_path_in_a_matrix(data):
    matrix = data['matrix']
    rows, columns = len(matrix), len(matrix[0]) if matrix else 0
    dp = [[1] * columns for _ in matrix]
    best = 0
    for value, r, c in sorted((matrix[r][c], r, c) for r in range(rows) for c in range(columns)):
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < rows and 0 <= nc < columns and matrix[nr][nc] < value:
                dp[r][c] = max(dp[r][c], dp[nr][nc] + 1)
        best = max(best, dp[r][c])
    return best


def solve_maximal_square(data):
    columns = len(data['matrix'][0]) if data['matrix'] else 0
    dp, best = [0] * (columns + 1), 0
    for row in data['matrix']:
        diagonal = 0
        for c in range(1, columns + 1):
            above = dp[c]
            dp[c] = 1 + min(above, dp[c - 1], diagonal) if row[c - 1] else 0
            best = max(best, dp[c])
            diagonal = above
    return best * best


def solve_ones_and_zeroes(data):
    zeros, ones = data['zeros'], data['ones']
    dp = [[0] * (ones + 1) for _ in range(zeros + 1)]
    for word in data['words']:
        z, o = word.count('0'), word.count('1')
        for i in range(zeros, z - 1, -1):
            for j in range(ones, o - 1, -1):
                dp[i][j] = max(dp[i][j], 1 + dp[i - z][j - o])
    return dp[zeros][ones]


def solve_maximum_alternating_subsequence_sum(data):
    odd, even = float('-inf'), 0
    for value in data['values']:
        odd, even = max(odd, even + value), max(even, odd - value)
    return max(0, odd, even)


def solve_distinct_subsequences(data):
    target = data['target']
    dp = [1] + [0] * len(target)
    for char in data['source']:
        for j in range(len(target), 0, -1):
            if char == target[j - 1]:
                dp[j] += dp[j - 1]
    return str(dp[-1])


def solve_edit_distance(data):
    a, b = data['a'], data['b']
    previous = list(range(len(b) + 1))
    for i, char in enumerate(a, 1):
        following = [i] + [0] * len(b)
        for j in range(1, len(b) + 1):
            following[j] = min(previous[j] + 1, following[j - 1] + 1, previous[j - 1] + (char != b[j - 1]))
        previous = following
    return previous[-1]


def solve_count_vowels_permutation(data):
    if data['length'] == 0:
        return 1
    a = e = i = o = u = 1
    for _ in range(1, data['length']):
        a, e, i, o, u = (e + i + u) % MOD, (a + i) % MOD, (e + o) % MOD, i, (i + o) % MOD
    return (a + e + i + o + u) % MOD


def solve_burst_balloons(data):
    padded = [1] + data['values'] + [1]
    n = len(padded)
    dp = [[0] * n for _ in padded]
    for width in range(2, n):
        for left in range(n - width):
            right = left + width
            dp[left][right] = max(dp[left][last] + dp[last][right] + padded[left] * padded[last] * padded[right] for last in range(left + 1, right))
    return dp[0][-1]


def solve_number_of_ways_to_rearrange_sticks_with_k_sticks_visible(data):
    n, k = data['n'], data['k']
    previous = [1] + [0] * k
    for size in range(1, n + 1):
        following = [0] * (k + 1)
        for visible in range(1, min(size, k) + 1):
            following[visible] = (previous[visible - 1] + (size - 1) * previous[visible]) % MOD
        previous = following
    return previous[k]


def solve_regular_expression_matching(data):
    text, pattern = data['text'], data['pattern']
    dp = [[False] * (len(pattern) + 1) for _ in range(len(text) + 1)]
    dp[0][0] = True
    for j in range(2, len(pattern) + 1):
        if pattern[j - 1] == '*':
            dp[0][j] = dp[0][j - 2]
    for i in range(1, len(text) + 1):
        for j in range(1, len(pattern) + 1):
            if pattern[j - 1] == '*':
                dp[i][j] = dp[i][j - 2] or ((pattern[j - 2] == '.' or pattern[j - 2] == text[i - 1]) and dp[i - 1][j])
            else:
                dp[i][j] = (pattern[j - 1] == '.' or pattern[j - 1] == text[i - 1]) and dp[i - 1][j - 1]
    return dp[-1][-1]


def solve_stone_game_ii(data):
    piles = data['piles']
    suffix = [0] * (len(piles) + 1)
    for i in range(len(piles) - 1, -1, -1):
        suffix[i] = suffix[i + 1] + piles[i]
    @lru_cache(None)
    def gain(index, m):
        if index >= len(piles):
            return 0
        if len(piles) - index <= 2 * m:
            return suffix[index]
        return max(suffix[index] - gain(index + take, max(m, take)) for take in range(1, 2 * m + 1))
    return gain(0, 1)


def solve_flip_string_to_monotone_increasing(data):
    ones = flips = 0
    for bit in data['bits']:
        if bit == '1':
            ones += 1
        else:
            flips = min(flips + 1, ones)
    return flips


def solve_maximum_value_of_k_coins_from_piles(data):
    k = data['k']
    dp = [0] + [float('-inf')] * k
    for pile in data['piles']:
        prefix = [0]
        for coin in pile:
            prefix.append(prefix[-1] + coin)
        following = [float('-inf')] * (k + 1)
        for used in range(k + 1):
            for take in range(min(len(pile), k - used) + 1):
                following[used + take] = max(following[used + take], dp[used] + prefix[take])
        dp = following
    return dp[k]


def solve_number_of_music_playlists(data):
    songs, length, cooldown = data['songs'], data['length'], data['cooldown']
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


def solve_number_of_ways_to_form_a_target_string_given_a_dictionary(data):
    words, target = data['words'], data['target']
    width = len(words[0]) if words else 0
    dp = [1] + [0] * len(target)
    for column in range(width):
        counts = Counter(word[column] for word in words)
        for j in range(len(target), 0, -1):
            dp[j] = (dp[j] + dp[j - 1] * counts[target[j - 1]]) % MOD
    return dp[-1]


def solve_profitable_schemes(data):
    workers, minimum = data['workers'], data['minProfit']
    dp = [[0] * (minimum + 1) for _ in range(workers + 1)]
    dp[0][0] = 1
    for group, profit in zip(data['groups'], data['profits']):
        following = [row[:] for row in dp]
        for used in range(workers - group + 1):
            for p in range(minimum + 1):
                capped = min(minimum, p + profit)
                following[used + group][capped] = (following[used + group][capped] + dp[used][p]) % MOD
        dp = following
    return sum(row[minimum] for row in dp) % MOD


def solve_minimum_cost_to_cut_a_stick(data):
    points = [0] + sorted(data['cuts']) + [data['length']]
    n = len(points)
    dp = [[0] * n for _ in points]
    for width in range(2, n):
        for left in range(n - width):
            right = left + width
            dp[left][right] = points[right] - points[left] + min(dp[left][first] + dp[first][right] for first in range(left + 1, right))
    return dp[0][-1]
