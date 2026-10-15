"""Algorithmic implementations for the current arrays-a JSON interfaces."""

from collections import Counter, defaultdict


def solve_contains_duplicate(data):
    return len(set(data["values"])) != len(data["values"])


def solve_valid_anagram(data):
    return Counter(data["a"]) == Counter(data["b"])


def solve_concatenation_of_array(data):
    return data["values"] + data["values"]


def solve_replace_elements_with_greatest_element_on_right_side(data):
    values = data["values"]
    result = [None] * len(values)
    maximum = None
    for index in range(len(values) - 1, -1, -1):
        result[index] = maximum
        maximum = values[index] if maximum is None else max(maximum, values[index])
    return result


def solve_is_subsequence(data):
    small = data["small"]
    index = 0
    for letter in data["large"]:
        if index < len(small) and small[index] == letter:
            index += 1
    return index == len(small)


def solve_length_of_last_word(data):
    words = data["text"].split()
    return len(words[-1]) if words else 0


def solve_two_sum(data):
    first = {}
    best = None
    for right, value in enumerate(data["values"]):
        left = first.get(data["target"] - value)
        if left is not None:
            pair = [left, right]
            if best is None or pair < best:
                best = pair
        first.setdefault(value, right)
    return best


def solve_longest_common_prefix(data):
    words = data["words"]
    if not words:
        return ""
    first, last = min(words), max(words)
    index = 0
    while index < len(first) and first[index] == last[index]:
        index += 1
    return first[:index]


def solve_group_anagrams(data):
    groups = defaultdict(list)
    for word in data["words"]:
        groups[tuple(sorted(word))].append(word)
    return sorted(sorted(group) for group in groups.values())


def solve_pascals_triangle(data):
    result = []
    for index in range(data["rows"]):
        row = [1] * (index + 1)
        for column in range(1, index):
            row[column] = result[-1][column - 1] + result[-1][column]
        result.append(row)
    return result


def solve_remove_element(data):
    return [value for value in data["values"] if value != data["remove"]]


def solve_unique_email_addresses(data):
    normalized = set()
    for email in data["emails"]:
        local, domain = email.split("@")
        normalized.add(local.split("+", 1)[0].replace(".", "") + "@" + domain)
    return len(normalized)


def solve_isomorphic_strings(data):
    left, right = data["a"], data["b"]
    if len(left) != len(right):
        return False
    forward, backward = {}, {}
    for a, b in zip(left, right):
        if a in forward and forward[a] != b or b in backward and backward[b] != a:
            return False
        forward[a], backward[b] = b, a
    return True


def solve_can_place_flowers(data):
    bed = data["bed"]
    last, count = -2, 0
    for index, planted in enumerate(bed):
        if planted:
            last = index
        elif index - last > 1 and (index + 1 == len(bed) or bed[index + 1] == 0):
            count += 1
            last = index
    return count >= data["count"]


def solve_majority_element(data):
    values = data["values"]
    candidate, balance = None, 0
    for value in values:
        if balance == 0:
            candidate = value
        balance += 1 if value == candidate else -1
    return candidate if values.count(candidate) > len(values) / 2 else None


def solve_next_greater_element_i(data):
    stack, following = [], {}
    for value in data["values"]:
        while stack and stack[-1] < value:
            following[stack.pop()] = value
        stack.append(value)
    return [following.get(value) for value in data["queries"]]


def solve_find_pivot_index(data):
    values = data["values"]
    total, left = sum(values), 0
    for index, value in enumerate(values):
        if left == total - left - value:
            return index
        left += value
    return -1


def solve_range_sum_query_immutable(data):
    prefix = [0]
    for value in data["values"]:
        prefix.append(prefix[-1] + value)
    return [prefix[right + 1] - prefix[left] for left, right in data["queries"]]


def solve_find_all_numbers_disappeared_in_an_array(data):
    values = data["values"]
    present = set(values)
    return [value for value in range(1, len(values) + 1) if value not in present]


def solve_maximum_number_of_balloons(data):
    counts = Counter(data["text"])
    return min(counts["b"], counts["a"], counts["n"], counts["l"] // 2, counts["o"] // 2)
