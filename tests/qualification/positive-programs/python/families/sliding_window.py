"""Actual sliding-window algorithms for current JSON interfaces."""
from collections import Counter, deque


def solve_best_time_to_buy_and_sell_stock(data):
    low, best = float('inf'), 0
    for price in data['prices']:
        best, low = max(best, price - low), min(low, price)
    return best


def solve_contains_duplicate_ii(data):
    last = {}
    for i, value in enumerate(data['values']):
        if value in last and i - last[value] <= data['k']:
            return True
        last[value] = i
    return False


def solve_number_of_sub_arrays_of_size_k_and_average_greater_than_or_equal_to_threshold(data):
    a, k, target = data['values'], data['k'], data['k'] * data['threshold']
    total = count = 0
    for i, value in enumerate(a):
        total += value
        if i >= k:
            total -= a[i - k]
        if i >= k - 1 and total >= target:
            count += 1
    return count


def solve_longest_substring_without_repeating_characters(data):
    last = {}
    left = best = 0
    for i, char in enumerate(data['text']):
        left = max(left, last.get(char, -1) + 1)
        last[char] = i
        best = max(best, i - left + 1)
    return best


def solve_longest_repeating_character_replacement(data):
    counts = Counter()
    text, k = data['text'], data['k']
    left = most = best = 0
    for right, char in enumerate(text):
        counts[char] += 1
        most = max(most, counts[char])
        while right - left + 1 - most > k:
            counts[text[left]] -= 1
            left += 1
        best = max(best, right - left + 1)
    return best


def solve_permutation_in_string(data):
    text, pattern = data['text'], data['pattern']
    if not pattern:
        return True
    needed, window = Counter(pattern), Counter()
    for i, char in enumerate(text):
        window[char] += 1
        if i >= len(pattern):
            old = text[i - len(pattern)]
            window[old] -= 1
            if window[old] == 0:
                del window[old]
        if window == needed:
            return True
    return False


def solve_frequency_of_the_most_frequent_element(data):
    a, k = sorted(data['values']), data['k']
    left = total = best = 0
    for right, value in enumerate(a):
        total += value
        while value * (right - left + 1) - total > k:
            total -= a[left]
            left += 1
        best = max(best, right - left + 1)
    return best


def solve_fruit_into_baskets(data):
    a, counts = data['fruits'], Counter()
    left = best = 0
    for right, value in enumerate(a):
        counts[value] += 1
        while len(counts) > 2:
            counts[a[left]] -= 1
            if counts[a[left]] == 0:
                del counts[a[left]]
            left += 1
        best = max(best, right - left + 1)
    return best


def solve_maximum_number_of_vowels_in_a_substring_of_given_length(data):
    text, k = data['text'], data['k']
    count = best = 0
    for i, char in enumerate(text):
        count += char in 'aeiou'
        if i >= k:
            count -= text[i - k] in 'aeiou'
        if i >= k - 1:
            best = max(best, count)
    return best


def solve_minimum_number_of_flips_to_make_the_binary_string_alternating(data):
    bits = data['bits']
    n = len(bits)
    if not n:
        return 0
    mismatches = 0
    best = n
    for i in range(2 * n):
        mismatches += int(bits[i % n]) != i % 2
        if i >= n:
            mismatches -= int(bits[(i - n) % n]) != (i - n) % 2
        if i >= n - 1:
            best = min(best, mismatches, n - mismatches)
    return best


def solve_minimum_size_subarray_sum(data):
    a, target = data['values'], data['target']
    left = total = 0
    best = len(a) + 1
    for right, value in enumerate(a):
        total += value
        while total >= target:
            best = min(best, right - left + 1)
            total -= a[left]
            left += 1
    return best if best <= len(a) else 0


def solve_find_k_closest_elements(data):
    a, k, x = data['values'], data['k'], data['x']
    if not k:
        return []
    low, high = 0, len(a) - k
    while low < high:
        mid = (low + high) // 2
        if x - a[mid] > a[mid + k] - x:
            low = mid + 1
        else:
            high = mid
    return a[low:low + k]


def solve_minimum_operations_to_reduce_x_to_zero(data):
    a = data['values']
    target = sum(a) - data['x']
    if target < 0:
        return -1
    left = total = 0
    best = 0 if target == 0 else -1
    for right, value in enumerate(a):
        total += value
        while total > target:
            total -= a[left]
            left += 1
        if total == target:
            best = max(best, right - left + 1)
    return len(a) - best if best >= 0 else -1


def solve_minimum_window_substring(data):
    text, pattern = data['text'], data['pattern']
    if not pattern:
        return ''
    needed = Counter(pattern)
    left, missing, best_start, best_length = 0, len(pattern), 0, len(text) + 1
    for right, char in enumerate(text):
        if needed[char] > 0:
            missing -= 1
        needed[char] -= 1
        while missing == 0:
            if right - left + 1 < best_length:
                best_start, best_length = left, right - left + 1
            departed = text[left]
            needed[departed] += 1
            left += 1
            if needed[departed] > 0:
                missing += 1
    return '' if best_length > len(text) else text[best_start:best_start + best_length]


def solve_sliding_window_maximum(data):
    a, k, queue, result = data['values'], data['k'], deque(), []
    for i, value in enumerate(a):
        while queue and queue[0] <= i - k:
            queue.popleft()
        while queue and a[queue[-1]] <= value:
            queue.pop()
        queue.append(i)
        if i >= k - 1:
            result.append(a[queue[0]])
    return result
