"""Actual greedy and bitwise algorithms; signed sums wrap at 32 bits."""
from collections import Counter, deque


def kadane(values):
    current = best = values[0]
    for value in values[1:]:
        current = max(value, current + value)
        best = max(best, current)
    return best


def solve_maximum_subarray(data):
    return kadane(data['values'])


def solve_maximum_sum_circular_subarray(data):
    a = data['values']
    maximum, minimum, total = kadane(a), -kadane([-v for v in a]), sum(a)
    return maximum if minimum == total else max(maximum, total - minimum)


def solve_longest_turbulent_subarray(data):
    a = data['values']
    if not a:
        return 0
    up = down = best = 1
    for i in range(1, len(a)):
        if a[i] > a[i - 1]:
            up, down = down + 1, 1
        elif a[i] < a[i - 1]:
            up, down = 1, up + 1
        else:
            up = down = 1
        best = max(best, up, down)
    return best


def solve_jump_game(data):
    reach = 0
    for i, value in enumerate(data['jumps']):
        if i > reach:
            return False
        reach = max(reach, i + value)
        if reach >= len(data['jumps']) - 1:
            return True
    return False


def solve_jump_game_ii(data):
    a = data['jumps']
    if len(a) == 1:
        return 0
    far = end = steps = 0
    for i in range(len(a) - 1):
        if i > far:
            return -1
        far = max(far, i + a[i])
        if i == end:
            if far == end:
                return -1
            steps += 1
            end = far
            if end >= len(a) - 1:
                return steps
    return -1


def solve_jump_game_vii(data):
    text, minimum, maximum = data['s'], data['minJump'], data['maxJump']
    reachable, active = [True] + [False] * (len(text) - 1), 0
    for i in range(1, len(text)):
        if i >= minimum:
            active += reachable[i - minimum]
        if i > maximum:
            active -= reachable[i - maximum - 1]
        reachable[i] = text[i] == '0' and active > 0
    return reachable[-1]


def solve_gas_station(data):
    total = tank = start = 0
    for i, (gas, cost) in enumerate(zip(data['gas'], data['cost'])):
        total += gas - cost
        tank += gas - cost
        if tank < 0:
            start, tank = i + 1, 0
    return -1 if total < 0 else start % len(data['gas'])


def solve_hand_of_straights(data):
    counts, size = Counter(data['hand']), data['groupSize']
    if len(data['hand']) % size:
        return False
    for value in sorted(counts):
        count = counts[value]
        if count:
            for following in range(value, value + size):
                if counts[following] < count:
                    return False
                counts[following] -= count
    return True


def solve_minimize_maximum_of_array(data):
    total = best = 0
    for i, value in enumerate(data['values'], 1):
        total += value
        best = max(best, (total + i - 1) // i)
    return best


def solve_dota2_senate(data):
    text = data['senate']
    radiant = deque(i for i, c in enumerate(text) if c == 'R')
    dire = deque(i for i, c in enumerate(text) if c == 'D')
    while radiant and dire:
        r, d = radiant.popleft(), dire.popleft()
        (radiant if r < d else dire).append(min(r, d) + len(text))
    return 'Radiant' if radiant else 'Dire'


def solve_maximum_points_you_can_obtain_from_cards(data):
    a, k = data['cards'], data['k']
    width, total = len(a) - k, sum(a)
    if width == 0:
        return total
    window = minimum = sum(a[:width])
    for i in range(width, len(a)):
        window += a[i] - a[i - width]
        minimum = min(minimum, window)
    return total - minimum


def solve_merge_triplets_to_form_target_triplet(data):
    covered, target = [False] * 3, data['target']
    for row in data['triplets']:
        if all(v <= t for v, t in zip(row, target)):
            covered = [old or v == t for old, v, t in zip(covered, row, target)]
    return all(covered)


def solve_partition_labels(data):
    text, result = data['s'], []
    last = {c: i for i, c in enumerate(text)}
    end = start = 0
    for i, c in enumerate(text):
        end = max(end, last[c])
        if i == end:
            result.append(end - start + 1)
            start = i + 1
    return result


def solve_valid_parenthesis_string(data):
    low = high = 0
    for c in data['s']:
        if c == '(':
            low += 1
            high += 1
        elif c == ')':
            low = max(0, low - 1)
            high -= 1
        else:
            low = max(0, low - 1)
            high += 1
        if high < 0:
            return False
    return low == 0


def solve_eliminate_maximum_number_of_monsters(data):
    deadlines = sorted((distance - 1) // speed for distance, speed in zip(data['dist'], data['speed']))
    for i, deadline in enumerate(deadlines):
        if deadline < i:
            return i
    return len(deadlines)


def solve_two_city_scheduling(data):
    costs = sorted(data['costs'], key=lambda p: p[0] - p[1])
    return sum(p[0] if i < len(costs) // 2 else p[1] for i, p in enumerate(costs))


def solve_maximum_length_of_pair_chain(data):
    end, count = float('-inf'), 0
    for start, finish in sorted(data['pairs'], key=lambda p: (p[1], p[0])):
        if start > end:
            count += 1
            end = finish
    return count


def solve_minimum_deletions_to_make_character_frequencies_unique(data):
    allowed, deletions = float('inf'), 0
    for count in sorted(Counter(data['s']).values(), reverse=True):
        kept = max(0, min(count, allowed))
        deletions += count - kept
        allowed = kept - 1
    return deletions


def solve_candy(data):
    a = data['values']
    left = [1] * len(a)
    for i in range(1, len(a)):
        if a[i] > a[i - 1]:
            left[i] = left[i - 1] + 1
    right, total = 1, 0
    for i in range(len(a) - 1, -1, -1):
        right = right + 1 if i + 1 < len(a) and a[i] > a[i + 1] else 1
        total += max(left[i], right)
    return total


def solve_single_number(data):
    result = 0
    for value in data['values']:
        result ^= value
    return result


def solve_number_of_1_bits(data):
    return data['n'].bit_count()


def solve_counting_bits(data):
    dp = [0] * (data['n'] + 1)
    for i in range(1, len(dp)):
        dp[i] = dp[i >> 1] + (i & 1)
    return dp


def solve_reverse_bits(data):
    value, result = data['n'], 0
    for _ in range(32):
        result = (result << 1) | (value & 1)
        value >>= 1
    return result


def solve_missing_number(data):
    missing = len(data['values'])
    for i, value in enumerate(data['values']):
        missing ^= i ^ value
    return missing


def solve_shuffle_the_array(data):
    a, n = data['values'], data['n']
    return [v for i in range(n) for v in (a[i], a[n + i])]


def solve_add_to_array_form_of_integer(data):
    a, b, result, carry = data['digits'], data['k'], [], 0
    i, j = len(a) - 1, len(b) - 1
    while i >= 0 or j >= 0 or carry:
        total = carry + (a[i] if i >= 0 else 0) + (int(b[j]) if j >= 0 else 0)
        result.append(total % 10)
        carry = total // 10
        i -= 1
        j -= 1
    return result[::-1]


def solve_sum_of_two_integers(data):
    mask = 0xffffffff
    a, b = data['a'] & mask, data['b'] & mask
    while b:
        a, b = (a ^ b) & mask, ((a & b) << 1) & mask
    return a if a < 0x80000000 else a - 0x100000000


def solve_reverse_integer(data):
    value, sign, result = abs(data['x']), -1 if data['x'] < 0 else 1, 0
    while value:
        result = result * 10 + value % 10
        value //= 10
    result *= sign
    return result if -2147483648 <= result <= 2147483647 else 0


def solve_add_binary(data):
    a, b, result, carry = data['a'], data['b'], [], 0
    i, j = len(a) - 1, len(b) - 1
    while i >= 0 or j >= 0 or carry:
        total = carry + (int(a[i]) if i >= 0 else 0) + (int(b[j]) if j >= 0 else 0)
        result.append(str(total % 2))
        carry = total // 2
        i -= 1
        j -= 1
    return ''.join(reversed(result))
