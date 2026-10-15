"""Actual dynamic programming with exact integers for declared string outputs."""
from bisect import bisect_left, bisect_right
from collections import Counter
from functools import lru_cache
from math import gcd


def solve_climbing_stairs(data):
    a = b = 1
    for _ in range(data['steps']):
        a, b = b, a + b
    return str(a)


def solve_min_cost_climbing_stairs(data):
    a = b = 0
    for i in range(2, len(data['cost']) + 1):
        a, b = b, min(b + data['cost'][i - 1], a + data['cost'][i - 2])
    return b


def linear_rob(values):
    two = one = 0
    for value in values:
        two, one = one, max(one, two + value)
    return one


def solve_house_robber(data):
    return linear_rob(data['values'])


def solve_house_robber_ii(data):
    a = data['values']
    return (a[0] if a else 0) if len(a) < 2 else max(linear_rob(a[:-1]), linear_rob(a[1:]))


def solve_longest_palindromic_substring(data):
    text, best = data['text'], ''
    for center in range(len(text)):
        for offset in (0, 1):
            left, right = center, center + offset
            while left >= 0 and right < len(text) and text[left] == text[right]:
                if right - left + 1 > len(best):
                    best = text[left:right + 1]
                left -= 1
                right += 1
    return best


def solve_palindromic_substrings(data):
    text, count = data['text'], 0
    for center in range(len(text)):
        for offset in (0, 1):
            left, right = center, center + offset
            while left >= 0 and right < len(text) and text[left] == text[right]:
                count += 1
                left -= 1
                right += 1
    return count


def solve_decode_ways(data):
    digits, two, one = data['digits'], 1, int(data['digits'][0] != '0')
    for i in range(1, len(digits)):
        following = one if digits[i] != '0' else 0
        if 10 <= int(digits[i - 1:i + 1]) <= 26:
            following += two
        two, one = one, following
    return str(one)


def solve_coin_change(data):
    amount, coins = data['amount'], data['coins']
    dp = [amount + 1] * (amount + 1)
    dp[0] = 0
    for total in range(1, amount + 1):
        for coin in coins:
            if coin <= total:
                dp[total] = min(dp[total], dp[total - coin] + 1)
    return dp[amount] if dp[amount] <= amount else -1


def solve_maximum_product_subarray(data):
    a = data['values']
    high = low = best = a[0]
    for value in a[1:]:
        high, low = max(value, high * value, low * value), min(value, high * value, low * value)
        best = max(best, high)
    return str(best)


def word_parts(text, words):
    dictionary = set(words)
    dp = [-1] * (len(text) + 1)
    dp[0] = 0
    for end in range(1, len(text) + 1):
        for start in range(end):
            if dp[start] >= 0 and text[start:end] in dictionary:
                dp[end] = max(dp[end], dp[start] + 1)
    return dp[-1]


def solve_word_break(data):
    return word_parts(data['text'], data['words']) >= 0


def subsequence_lengths(values, nondecreasing=False):
    tails, lengths = [], []
    for value in values:
        i = bisect_right(tails, value) if nondecreasing else bisect_left(tails, value)
        if i == len(tails):
            tails.append(value)
        else:
            tails[i] = value
        lengths.append(i + 1)
    return len(tails), lengths


def solve_longest_increasing_subsequence(data):
    return subsequence_lengths(data['values'])[0]


def solve_partition_equal_subset_sum(data):
    total, reachable = sum(data['values']), 1
    if total % 2:
        return False
    for value in data['values']:
        reachable |= reachable << value
    return bool(reachable >> (total // 2) & 1)


def solve_triangle(data):
    triangle = data['triangle']
    if not triangle:
        return 0
    work = triangle[-1][:]
    for row in reversed(triangle[:-1]):
        for c, value in enumerate(row):
            work[c] = value + min(work[c], work[c + 1])
    return work[0]


def solve_delete_and_earn(data):
    earned = [0] * 10001
    for value in data['values']:
        earned[value] += value
    return linear_rob(earned)


def solve_paint_house(data):
    previous = [0, 0, 0]
    for row in data['costs']:
        previous = [cost + min(previous[(i + 1) % 3], previous[(i + 2) % 3]) for i, cost in enumerate(row)]
    return min(previous)


def solve_combination_sum_iv(data):
    dp = [0] * (data['target'] + 1)
    dp[0] = 1
    for total in range(1, len(dp)):
        dp[total] = sum(dp[total - value] for value in data['numbers'] if value <= total)
    return str(dp[-1])


def solve_perfect_squares(data):
    value = data['value']
    squares = [root * root for root in range(1, int(value ** 0.5) + 1)]
    dp = [0] + [value + 1] * value
    for total in range(1, value + 1):
        dp[total] = min(dp[total - square] + 1 for square in squares if square <= total)
    return dp[value]


def solve_check_if_there_is_a_valid_partition_for_the_array(data):
    a = data['values']
    dp = [True] + [False] * len(a)
    for n in range(2, len(a) + 1):
        if a[n - 1] == a[n - 2] and dp[n - 2]:
            dp[n] = True
        if n >= 3 and dp[n - 3]:
            x, y, z = a[n - 3:n]
            if x == y == z or x + 1 == y and y + 1 == z:
                dp[n] = True
    return dp[-1]


def solve_maximum_subarray_min_product(data):
    a, prefix, stack, best = data['values'], [0], [], 0
    for value in a:
        prefix.append(prefix[-1] + value)
    for right in range(len(a) + 1):
        while stack and (right == len(a) or a[stack[-1]] >= a[right]):
            at = stack.pop()
            left = stack[-1] if stack else -1
            best = max(best, a[at] * (prefix[right] - prefix[left + 1]))
        if right < len(a):
            stack.append(right)
    return best % 1000000007


def solve_minimum_cost_for_tickets(data):
    days, costs = data['days'], data['costs']
    last = days[-1] if days else 0
    travel, dp = set(days), [0] * (last + 1)
    for day in range(1, last + 1):
        dp[day] = min(dp[max(0, day - duration)] + cost for duration, cost in zip((1, 7, 30), costs)) if day in travel else dp[day - 1]
    return dp[last]


def solve_integer_break(data):
    n = data['value']
    dp = [0] * (n + 1)
    for total in range(2, n + 1):
        dp[total] = max(max(left, dp[left]) * max(total - left, dp[total - left]) for left in range(1, total))
    return str(dp[n])


def solve_number_of_longest_increasing_subsequence(data):
    a = data['values']
    if not a:
        return '0'
    lengths, ways = [1] * len(a), [1] * len(a)
    for i in range(len(a)):
        for j in range(i):
            if a[j] < a[i]:
                if lengths[j] + 1 > lengths[i]:
                    lengths[i], ways[i] = lengths[j] + 1, ways[j]
                elif lengths[j] + 1 == lengths[i]:
                    ways[i] += ways[j]
    longest = max(lengths)
    return str(sum(ways[i] for i in range(len(a)) if lengths[i] == longest))


def solve_stickers_to_spell_word(data):
    supplies = [Counter(sticker) for sticker in data['stickers']]
    @lru_cache(None)
    def needed(remaining):
        if not remaining:
            return 0
        counts, best = Counter(remaining), float('inf')
        for supply in supplies:
            if supply[remaining[0]]:
                next_counts = counts - supply
                following = ''.join(c * next_counts[c] for c in sorted(next_counts))
                best = min(best, 1 + needed(following))
        return best
    result = needed(''.join(sorted(data['target'])))
    return -1 if result == float('inf') else result


def solve_n_th_tribonacci_number(data):
    n = data['n']
    if n == 0:
        return '0'
    if n < 3:
        return '1'
    a, b, c = 0, 1, 1
    for _ in range(3, n + 1):
        a, b, c = b, c, a + b + c
    return str(c)


def solve_uncrossed_lines(data):
    a, b = data['a'], data['b']
    previous = [0] * (len(b) + 1)
    for x in a:
        following = [0] * (len(b) + 1)
        for j in range(1, len(b) + 1):
            following[j] = previous[j - 1] + 1 if x == b[j - 1] else max(previous[j], following[j - 1])
        previous = following
    return previous[-1]


def solve_solving_questions_with_brainpower(data):
    questions = data['questions']
    dp = [0] * (len(questions) + 1)
    for i in range(len(questions) - 1, -1, -1):
        points, skip = questions[i]
        dp[i] = max(dp[i + 1], points + (dp[i + skip + 1] if i + skip + 1 < len(dp) else 0))
    return dp[0]


def solve_count_ways_to_build_good_strings(data):
    dp = [0] * (data['high'] + 1)
    dp[0] = 1
    mod = 1000000007
    for size in range(1, len(dp)):
        dp[size] = sum(dp[size - step] for step in (data['zero'], data['one']) if size >= step) % mod
    return sum(dp[data['low']:]) % mod


def solve_new_21_game(data):
    n, k, max_points = data['n'], data['k'], data['maxPts']
    if not k or n >= k + max_points - 1:
        return {'numerator': '1', 'denominator': '1'}
    if n < k:
        return {'numerator': '0', 'denominator': '1'}
    denominator = max_points ** k
    mass, window, answer = [0] * (k + max_points), denominator, 0
    mass[0] = denominator
    for score in range(1, len(mass)):
        mass[score] = window // max_points
        if score < k:
            window += mass[score]
        elif score <= n:
            answer += mass[score]
        expired = score - max_points
        if 0 <= expired < k:
            window -= mass[expired]
    divisor = gcd(answer, denominator)
    return {'numerator': str(answer // divisor), 'denominator': str(denominator // divisor)}


def solve_best_team_with_no_conflicts(data):
    players = sorted(zip(data['ages'], data['scores']))
    dp = [score for age, score in players]
    for i, (age, score) in enumerate(players):
        for j in range(i):
            if players[j][1] <= score:
                dp[i] = max(dp[i], dp[j] + score)
    return max(dp, default=0)


def solve_stone_game_iii(data):
    a = data['values']
    dp = [0] * (len(a) + 1)
    for i in range(len(a) - 1, -1, -1):
        dp[i] = max(sum(a[i:i + count]) - dp[i + count] for count in range(1, min(3, len(a) - i) + 1))
    return 'Alice' if dp[0] > 0 else 'Bob' if dp[0] < 0 else 'Tie'


def solve_concatenated_words(data):
    return [word for word in data['words'] if word_parts(word, data['words']) >= 2]


def solve_maximize_score_after_n_operations(data):
    numbers = data['numbers']
    n = len(numbers)
    gcds = [[gcd(a, b) for b in numbers] for a in numbers]
    dp = [-1] * (1 << n)
    dp[0] = 0
    for mask in range(len(dp)):
        if dp[mask] < 0:
            continue
        operation = mask.bit_count() // 2 + 1
        for i in range(n):
            if mask >> i & 1:
                continue
            for j in range(i + 1, n):
                if not mask >> j & 1:
                    following = mask | (1 << i) | (1 << j)
                    dp[following] = max(dp[following], dp[mask] + operation * gcds[i][j])
    return dp[-1]


def solve_find_the_longest_valid_obstacle_course_at_each_position(data):
    return subsequence_lengths(data['values'], True)[1]


def solve_count_all_valid_pickup_and_delivery_options(data):
    count = 1
    for i in range(1, data['n'] + 1):
        count = count * i * (2 * i - 1) % 1000000007
    return count
