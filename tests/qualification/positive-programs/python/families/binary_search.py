"""Actual binary-search algorithms for current JSON interfaces."""
from bisect import bisect_left, bisect_right
from collections import defaultdict
from math import isqrt


def solve_binary_search(data):
    a, target = data['values'], data['target']
    i = bisect_left(a, target)
    return i if i < len(a) and a[i] == target else -1


def solve_search_insert_position(data):
    return bisect_left(data['values'], data['target'])


def solve_guess_number_higher_or_lower(data):
    low, high, secret, trace = 1, data['n'], data['secret'], []
    while low <= high:
        guess = (low + high) // 2
        reply = 0 if guess == secret else -1 if secret < guess else 1
        trace.append({'guess': guess, 'reply': reply})
        if reply == 0:
            break
        if reply < 0:
            high = guess - 1
        else:
            low = guess + 1
    return trace


def solve_arranging_coins(data):
    return (isqrt(8 * data['coins'] + 1) - 1) // 2


def solve_squares_of_a_sorted_array(data):
    a = data['values']
    result = [0] * len(a)
    low, high = 0, len(a) - 1
    for i in range(len(a) - 1, -1, -1):
        if abs(a[low]) > abs(a[high]):
            result[i] = a[low] ** 2
            low += 1
        else:
            result[i] = a[high] ** 2
            high -= 1
    return result


def solve_valid_perfect_square(data):
    root = isqrt(data['value'])
    return root * root == data['value']


def solve_sqrtx(data):
    return isqrt(data['value'])


def solve_single_element_in_a_sorted_array(data):
    a, low = data['values'], 0
    high = len(a) - 1
    while low < high:
        mid = (low + high) // 2
        mid -= mid % 2
        if a[mid] == a[mid + 1]:
            low = mid + 2
        else:
            high = mid
    return a[low]


def capacity_search(a, groups):
    low, high = max(a), sum(a)
    while low < high:
        capacity = (low + high) // 2
        used, total = 1, 0
        for value in a:
            if total + value > capacity:
                used += 1
                total = 0
            total += value
        if used <= groups:
            high = capacity
        else:
            low = capacity + 1
    return low


def solve_capacity_to_ship_packages_within_d_days(data):
    return capacity_search(data['weights'], data['days'])


def solve_find_peak_element(data):
    a, low = data['values'], 0
    high = len(a) - 1
    while low < high:
        mid = (low + high) // 2
        if a[mid] < a[mid + 1]:
            low = mid + 1
        else:
            high = mid
    return low


def solve_successful_pairs_of_spells_and_potions(data):
    potions = sorted(data['potions'])
    return [len(potions) - bisect_left(potions, (data['success'] + spell - 1) // spell) for spell in data['spells']]


def solve_search_a_2d_matrix(data):
    a = [v for row in data['matrix'] for v in row]
    i = bisect_left(a, data['target'])
    return i < len(a) and a[i] == data['target']


def solve_koko_eating_bananas(data):
    low, high = 1, max(data['piles'])
    while low < high:
        mid = (low + high) // 2
        if sum((p + mid - 1) // mid for p in data['piles']) <= data['hours']:
            high = mid
        else:
            low = mid + 1
    return low


def solve_minimize_the_maximum_difference_of_pairs(data):
    a, pairs = sorted(data['values']), data['pairs']
    if not pairs:
        return 0
    low, high = 0, a[-1] - a[0]
    while low < high:
        diff = (low + high) // 2
        i = formed = 0
        while i + 1 < len(a):
            if a[i + 1] - a[i] <= diff:
                formed += 1
                i += 2
            else:
                i += 1
        if formed >= pairs:
            high = diff
        else:
            low = diff + 1
    return low


def solve_find_minimum_in_rotated_sorted_array(data):
    a, low = data['values'], 0
    high = len(a) - 1
    while low < high:
        mid = (low + high) // 2
        if a[mid] > a[high]:
            low = mid + 1
        else:
            high = mid
    return a[low]


def rotated_search(a, target, duplicates=False):
    low, high = 0, len(a) - 1
    while low <= high:
        mid = (low + high) // 2
        if a[mid] == target:
            return mid
        if duplicates and a[low] == a[mid] == a[high]:
            low += 1
            high -= 1
        elif a[low] <= a[mid]:
            if a[low] <= target < a[mid]:
                high = mid - 1
            else:
                low = mid + 1
        elif a[mid] < target <= a[high]:
            low = mid + 1
        else:
            high = mid - 1
    return -1


def solve_search_in_rotated_sorted_array(data):
    return rotated_search(data['values'], data['target'])


def solve_search_in_rotated_sorted_array_ii(data):
    return rotated_search(data['values'], data['target'], True) >= 0


def solve_time_based_key_value_store(data):
    store, times, result = defaultdict(list), defaultdict(list), []
    for op in data['operations']:
        key = op['key']
        if op['type'] == 'set':
            times[key].append(op['timestamp'])
            store[key].append(op['value'])
            result.append(None)
        else:
            i = bisect_right(times[key], op['timestamp'])
            result.append(store[key][i - 1] if i else '')
    return result


def solve_find_first_and_last_position_of_element_in_sorted_array(data):
    a, target = data['values'], data['target']
    i = bisect_left(a, target)
    return [-1, -1] if i == len(a) or a[i] != target else [i, bisect_right(a, target) - 1]


def solve_maximum_number_of_removable_characters(data):
    text, pattern, removable = data['text'], data['pattern'], data['removable']
    order = [len(removable)] * len(text)
    for i, position in enumerate(removable):
        order[position] = i
    def survives(count):
        matched = 0
        for i, char in enumerate(text):
            if order[i] >= count and matched < len(pattern) and char == pattern[matched]:
                matched += 1
        return matched == len(pattern)
    low, high = 0, len(removable)
    while low < high:
        mid = (low + high + 1) // 2
        if survives(mid):
            low = mid
        else:
            high = mid - 1
    return low


def solve_populating_next_right_pointers_in_each_node(data):
    nodes = {n['id']: n for n in data['nodes']}
    level = [] if data['root'] is None else [data['root']]
    next_nodes = {}
    while level:
        following = []
        for i, node_id in enumerate(level):
            next_nodes[node_id] = level[i + 1] if i + 1 < len(level) else None
            node = nodes[node_id]
            if node['left'] is not None:
                following.extend([node['left'], node['right']])
        level = following
    return [{'id': node_id, 'next': next_nodes[node_id]} for node_id in sorted(nodes)]


def solve_search_suggestions_system(data):
    products, word = sorted(data['products']), data['searchWord']
    result = []
    for size in range(1, len(word) + 1):
        prefix = word[:size]
        i = bisect_left(products, prefix)
        result.append([p for p in products[i:i + 3] if p.startswith(prefix)])
    return result


def solve_split_array_largest_sum(data):
    return capacity_search(data['values'], data['parts'])


def solve_median_of_two_sorted_arrays(data):
    x, y = data['a'], data['b']
    if len(x) > len(y):
        x, y = y, x
    left_count = (len(x) + len(y) + 1) // 2
    low, high = 0, len(x)
    while low <= high:
        i = (low + high) // 2
        j = left_count - i
        xl = x[i - 1] if i else float('-inf')
        xr = x[i] if i < len(x) else float('inf')
        yl = y[j - 1] if j else float('-inf')
        yr = y[j] if j < len(y) else float('inf')
        if xl <= yr and yl <= xr:
            return max(xl, yl) if (len(x) + len(y)) % 2 else (max(xl, yl) + min(xr, yr)) / 2
        if xl > yr:
            high = i - 1
        else:
            low = i + 1
    raise ValueError('invalid sorted input')
