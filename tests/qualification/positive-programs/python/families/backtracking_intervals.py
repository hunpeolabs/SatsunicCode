"""Actual combinatorial search and interval sweep algorithms."""
from collections import Counter
from functools import lru_cache
from itertools import combinations, permutations
import heapq


def solve_subsets(data):
    values = sorted(data['values'])
    return [list(row) for size in range(len(values) + 1) for row in combinations(values, size)]


def combination_search(values, target, reusable):
    a, result, path = sorted(values), [], []
    def visit(start, remaining):
        if remaining == 0:
            result.append(path[:])
            return
        for i in range(start, len(a)):
            if i > start and a[i] == a[i - 1]:
                continue
            if a[i] > remaining:
                break
            path.append(a[i])
            visit(i if reusable else i + 1, remaining - a[i])
            path.pop()
    visit(0, target)
    return result


def solve_combination_sum(data):
    return combination_search(data['candidates'], data['target'], True)


def solve_combinations(data):
    return [list(row) for row in combinations(range(1, data['n'] + 1), data['k'])]


def solve_permutations(data):
    return [list(row) for row in permutations(data['values'])]


def solve_subsets_ii(data):
    a, result, path = sorted(data['values']), [], []
    def visit(start):
        result.append(path[:])
        for i in range(start, len(a)):
            if i > start and a[i] == a[i - 1]:
                continue
            path.append(a[i])
            visit(i + 1)
            path.pop()
    visit(0)
    return result


def solve_combination_sum_ii(data):
    return combination_search(data['values'], data['target'], False)


def solve_permutations_ii(data):
    counts, path, result = Counter(data['values']), [], []
    def visit():
        if len(path) == len(data['values']):
            result.append(path[:])
            return
        for value in sorted(counts):
            if counts[value]:
                counts[value] -= 1
                path.append(value)
                visit()
                path.pop()
                counts[value] += 1
    visit()
    return result


def solve_word_search(data):
    board, word = data['board'], data['word']
    rows, columns = len(board), len(board[0]) if board else 0
    used = set()
    def visit(r, c, i):
        if not 0 <= r < rows or not 0 <= c < columns or (r, c) in used or board[r][c] != word[i]:
            return False
        if i == len(word) - 1:
            return True
        used.add((r, c))
        found = any(visit(nr, nc, i + 1) for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)))
        used.remove((r, c))
        return found
    return any(visit(r, c, 0) for r in range(rows) for c in range(columns))


def solve_palindrome_partitioning(data):
    text, result, path = data['text'], [], []
    def visit(start):
        if start == len(text):
            result.append(path[:])
        for end in range(start + 1, len(text) + 1):
            piece = text[start:end]
            if piece == piece[::-1]:
                path.append(piece)
                visit(end)
                path.pop()
    visit(0)
    return result


def solve_restore_ip_addresses(data):
    digits, result, parts = data['digits'], [], []
    def visit(start):
        remaining = 4 - len(parts)
        if not remaining <= len(digits) - start <= 3 * remaining:
            return
        if not remaining:
            result.append('.'.join(parts))
            return
        for size in range(1, 4):
            piece = digits[start:start + size]
            if len(piece) != size or (size > 1 and piece[0] == '0') or int(piece) > 255:
                continue
            parts.append(piece)
            visit(start + size)
            parts.pop()
    visit(0)
    return result


def solve_letter_combinations_of_a_phone_number(data):
    digits = data['digits']
    if not digits:
        return []
    letters = {'2': 'abc', '3': 'def', '4': 'ghi', '5': 'jkl', '6': 'mno', '7': 'pqrs', '8': 'tuv', '9': 'wxyz'}
    result = ['']
    for digit in digits:
        result = [prefix + char for prefix in result for char in letters[digit]]
    return result


def bucket_packing(values, k):
    if not values or len(values) < k or sum(values) % k:
        return False
    target, a = sum(values) // k, sorted(values, reverse=True)
    if a[0] > target:
        return False
    buckets = [0] * k
    def visit(i):
        if i == len(a):
            return True
        seen = set()
        for b, total in enumerate(buckets):
            if total in seen or total + a[i] > target:
                continue
            seen.add(total)
            buckets[b] += a[i]
            if visit(i + 1):
                return True
            buckets[b] -= a[i]
        return False
    return visit(0)


def solve_matchsticks_to_square(data):
    return bucket_packing(data['sticks'], 4)


def solve_splitting_a_string_into_descending_consecutive_values(data):
    digits = data['digits']
    @lru_cache(None)
    def following(start, previous):
        if start == len(digits):
            return True
        if previous == 0:
            return False
        expected, value = previous - 1, 0
        for end in range(start, len(digits)):
            value = value * 10 + int(digits[end])
            if value > expected:
                break
            if value == expected and following(end + 1, value):
                return True
        return False
    return any(following(cut, int(digits[:cut])) for cut in range(1, len(digits)))


def solve_find_unique_binary_string(data):
    return ''.join('1' if word[i] == '0' else '0' for i, word in enumerate(data['words']))


def solve_maximum_length_of_a_concatenated_string_with_unique_characters(data):
    masks = {0}
    for word in data['words']:
        if len(set(word)) != len(word):
            continue
        mask = sum(1 << (ord(c) - 97) for c in word)
        masks |= {existing | mask for existing in masks if existing & mask == 0}
    return max(mask.bit_count() for mask in masks)


def solve_partition_to_k_equal_sum_subsets(data):
    return bucket_packing(data['values'], data['k'])


def queen_solutions(n, boards):
    all_bits, count, path, result = (1 << n) - 1, 0, [], []
    def visit(columns, left, right):
        nonlocal count
        if columns == all_bits:
            count += 1
            if boards:
                result.append(['.' * c + 'Q' + '.' * (n - c - 1) for c in path])
            return
        choices = all_bits & ~(columns | left | right)
        while choices:
            bit = choices & -choices
            choices -= bit
            path.append(bit.bit_length() - 1)
            visit(columns | bit, (left | bit) << 1, (right | bit) >> 1)
            path.pop()
    visit(0, 0, 0)
    return result if boards else count


def solve_n_queens(data):
    return queen_solutions(data['n'], True)


def solve_n_queens_ii(data):
    return queen_solutions(data['n'], False)


def merge_intervals(intervals, adjacent=False):
    result = []
    for start, end in sorted(intervals):
        if result and start <= result[-1][1] + adjacent:
            result[-1][1] = max(result[-1][1], end)
        else:
            result.append([start, end])
    return result


def solve_insert_interval(data):
    return merge_intervals(data['intervals'] + [data['newInterval']])


def solve_merge_intervals(data):
    return merge_intervals(data['intervals'])


def solve_non_overlapping_intervals(data):
    end, kept = float('-inf'), 0
    for start, finish in sorted(data['intervals'], key=lambda row: (row[1], row[0])):
        if start >= end:
            kept += 1
            end = finish
    return len(data['intervals']) - kept


def solve_meeting_rooms(data):
    intervals = sorted(data['intervals'])
    return all(intervals[i][0] >= intervals[i - 1][1] for i in range(1, len(intervals)))


def solve_meeting_rooms_ii(data):
    events = sorted(event for start, end in data['intervals'] for event in ((start, 1), (end, -1)))
    active = best = 0
    for _, change in events:
        active += change
        best = max(best, active)
    return best


def solve_remove_covered_intervals(data):
    furthest, count = float('-inf'), 0
    for start, end in sorted(data['intervals'], key=lambda row: (row[0], -row[1])):
        if end > furthest:
            count += 1
            furthest = end
    return count


def solve_minimum_interval_to_include_each_query(data):
    intervals, points = sorted(data['intervals']), sorted((v, i) for i, v in enumerate(data['queries']))
    result, heap, index = [-1] * len(points), [], 0
    for value, i in points:
        while index < len(intervals) and intervals[index][0] <= value:
            start, end = intervals[index]
            heapq.heappush(heap, (end - start + 1, end))
            index += 1
        while heap and heap[0][1] < value:
            heapq.heappop(heap)
        if heap:
            result[i] = heap[0][0]
    return result


def solve_data_stream_as_disjoint_intervals(data):
    values, result = set(), []
    for op in data['operations']:
        if op['op'] == 'add':
            values.add(op['value'])
            result.append(None)
        else:
            result.append(merge_intervals([[value, value] for value in values], True))
    return result
