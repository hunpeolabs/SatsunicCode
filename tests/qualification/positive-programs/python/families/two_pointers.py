"""Actual two-pointer algorithms for current JSON interfaces."""
from collections import Counter


def solve_valid_palindrome(data):
    text = ''.join(c.lower() for c in data['text'] if c.isalnum())
    return text == text[::-1]


def solve_valid_palindrome_ii(data):
    text = data['text']
    i, j = 0, len(text) - 1
    while i < j:
        if text[i] != text[j]:
            a, b = text[i + 1:j + 1], text[i:j]
            return a == a[::-1] or b == b[::-1]
        i += 1
        j -= 1
    return True


def solve_minimum_difference_between_highest_and_lowest_of_k_scores(data):
    a, k = sorted(data['scores']), data['k']
    return min(a[i + k - 1] - a[i] for i in range(len(a) - k + 1))


def solve_merge_strings_alternately(data):
    a, b = data['a'], data['b']
    return ''.join(a[i:i + 1] + b[i:i + 1] for i in range(max(len(a), len(b))))


def solve_reverse_string(data):
    return data['text'][::-1]


def solve_merge_sorted_array(data):
    a, b, i, j, result = data['a'], data['b'], 0, 0, []
    while i < len(a) or j < len(b):
        if j == len(b) or (i < len(a) and a[i] <= b[j]):
            result.append(a[i])
            i += 1
        else:
            result.append(b[j])
            j += 1
    return result


def solve_move_zeroes(data):
    nonzero = [v for v in data['values'] if v != 0]
    return nonzero + [0] * (len(data['values']) - len(nonzero))


def solve_remove_duplicates_from_sorted_array(data):
    return sorted(set(data['values']))


def solve_remove_duplicates_from_sorted_array_ii(data):
    result = []
    for v in data['values']:
        if len(result) < 2 or result[-2] != v:
            result.append(v)
    return result


def solve_two_sum_ii_input_array_is_sorted(data):
    a, target = data['values'], data['target']
    i, j = 0, len(a) - 1
    while i < j:
        total = a[i] + a[j]
        if total == target:
            while j - 1 > i and a[j - 1] == a[j]:
                j -= 1
            return [i, j]
        if total < target:
            i += 1
        else:
            j -= 1
    return None


def k_sum(a, target, k):
    if k == 2:
        result = []
        left, right = 0, len(a) - 1
        while left < right:
            total = a[left] + a[right]
            if total == target:
                lo, hi = a[left], a[right]
                result.append([lo, hi])
                while left < right and a[left] == lo:
                    left += 1
                while left < right and a[right] == hi:
                    right -= 1
            elif total < target:
                left += 1
            else:
                right -= 1
        return result
    result = []
    for i in range(len(a) - k + 1):
        if i and a[i] == a[i - 1]:
            continue
        result.extend([a[i]] + rest for rest in k_sum(a[i + 1:], target - a[i], k - 1))
    return result


def solve_3sum(data):
    return k_sum(sorted(data['values']), 0, 3)


def solve_4sum(data):
    return k_sum(sorted(data['values']), data['target'], 4)


def solve_container_with_most_water(data):
    a = data['heights']
    i, j, best = 0, len(a) - 1, 0
    while i < j:
        best = max(best, (j - i) * min(a[i], a[j]))
        if a[i] <= a[j]:
            i += 1
        else:
            j -= 1
    return best


def solve_number_of_subsequences_that_satisfy_the_given_sum_condition(data):
    a, target, mod = sorted(data['values']), data['target'], 1000000007
    i, j, total = 0, len(a) - 1, 0
    powers = [1]
    for _ in a:
        powers.append(powers[-1] * 2 % mod)
    while i <= j:
        if a[i] + a[j] <= target:
            total = (total + powers[j - i]) % mod
            i += 1
        else:
            j -= 1
    return total


def solve_rotate_array(data):
    a = data['values']
    if not a:
        return []
    k = data['k'] % len(a)
    return a[-k:] + a[:-k] if k else a[:]


def solve_array_with_elements_not_equal_to_average_of_neighbors(data):
    a = sorted(data['values'])
    for i in range(1, len(a) - 1, 2):
        a[i], a[i + 1] = a[i + 1], a[i]
    return a


def solve_boats_to_save_people(data):
    a, limit = sorted(data['weights']), data['limit']
    i, j, count = 0, len(a) - 1, 0
    while i <= j:
        if i < j and a[i] + a[j] <= limit:
            i += 1
        j -= 1
        count += 1
    return count


def solve_trapping_rain_water(data):
    a = data['heights']
    left, right, lo, hi, total = 0, len(a) - 1, 0, 0, 0
    while left <= right:
        lo, hi = max(lo, a[left]), max(hi, a[right])
        if lo <= hi:
            total += lo - a[left]
            left += 1
        else:
            total += hi - a[right]
            right -= 1
    return total
