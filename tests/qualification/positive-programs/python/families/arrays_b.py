"""Actual arrays-b algorithms, including stateful JSON operation interfaces."""

from collections import Counter, defaultdict
from math import gcd


def solve_word_pattern(data):
    pattern, words = data["pattern"], data["words"]
    if len(pattern) != len(words):
        return False
    forward, backward = {}, {}
    for letter, word in zip(pattern, words):
        if letter in forward and forward[letter] != word or word in backward and backward[word] != letter:
            return False
        forward[letter], backward[word] = word, letter
    return True


def solve_design_hashset(data):
    stored, result = set(), []
    for operation in data["operations"]:
        value = operation["value"]
        if operation["op"] == "contains":
            result.append(value in stored)
        else:
            if operation["op"] == "add":
                stored.add(value)
            else:
                stored.discard(value)
            result.append(None)
    return result


def solve_design_hashmap(data):
    stored, result = {}, []
    for operation in data["operations"]:
        key = operation["key"]
        if operation["op"] == "get":
            result.append(stored.get(key))
        else:
            if operation["op"] == "put":
                stored[key] = operation["value"]
            else:
                stored.pop(key, None)
            result.append(None)
    return result


def solve_sort_an_array(data):
    return sorted(data["values"])


def solve_top_k_frequent_elements(data):
    counts = Counter(data["values"])
    return sorted(counts, key=lambda value: (-counts[value], value))[:data["k"]]


def solve_product_of_array_except_self(data):
    values = data["values"]
    result = [1] * len(values)
    product = 1
    for index, value in enumerate(values):
        result[index] = product
        product *= value
    product = 1
    for index in range(len(values) - 1, -1, -1):
        result[index] *= product
        product *= values[index]
    return result


def solve_valid_sudoku(data):
    rows, columns, boxes = [set() for _ in range(9)], [set() for _ in range(9)], [set() for _ in range(9)]
    for row, values in enumerate(data["board"]):
        for column, value in enumerate(values):
            if value == ".":
                continue
            box = row // 3 * 3 + column // 3
            if value in rows[row] or value in columns[column] or value in boxes[box]:
                return False
            rows[row].add(value)
            columns[column].add(value)
            boxes[box].add(value)
    return True


def solve_encode_and_decode_strings(data):
    if data["mode"] == "encode":
        return "".join(str(len(value)) + ":" + value for value in data["data"])
    text, index, total, result = data["data"], 0, 0, []
    while index < len(text):
        start = index
        while index < len(text) and "0" <= text[index] <= "9":
            index += 1
        digits = text[start:index]
        if not digits or len(digits) > 1 and digits[0] == "0" or index == len(text) or text[index] != ":":
            return None
        length = int(digits)
        index += 1
        if length > 800 or index + length > len(text):
            return None
        result.append(text[index:index + length])
        index += length
        total += length
        if len(result) > 20 or total > 800:
            return None
    return result


def solve_longest_consecutive_sequence(data):
    values, best = set(data["values"]), 0
    for value in values:
        if value - 1 not in values:
            end = value
            while end in values:
                end += 1
            best = max(best, end - value)
    return best


def solve_sort_colors(data):
    counts = Counter(data["colors"])
    return [color for color in range(3) for _ in range(counts[color])]


def _base36(value):
    digits = "0123456789abcdefghijklmnopqrstuvwxyz"
    result = ""
    while value:
        value, digit = divmod(value, 36)
        result = digits[digit] + result
    return result or "0"


def solve_encode_and_decode_tinyurl(data):
    urls, codes, result = {}, {}, []
    for operation in data["operations"]:
        if operation["op"] == "decode":
            result.append(codes.get(operation["code"]))
        else:
            url = operation["url"]
            if url not in urls:
                code = "u/" + _base36(len(urls) + 1)
                urls[url], codes[code] = code, url
            result.append(urls[url])
    return result


def solve_brick_wall(data):
    counts, best = Counter(), 0
    for row in data["wall"]:
        position = 0
        for width in row[:-1]:
            position += width
            counts[position] += 1
            best = max(best, counts[position])
    return len(data["wall"]) - best


def solve_best_time_to_buy_and_sell_stock_ii(data):
    prices = data["prices"]
    return sum(max(0, right - left) for left, right in zip(prices, prices[1:]))


def solve_subarray_sum_equals_k(data):
    seen, total, count = Counter({0: 1}), 0, 0
    for value in data["values"]:
        total += value
        count += seen[total - data["k"]]
        seen[total] += 1
    return count


def solve_unique_length_3_palindromic_subsequences(data):
    text, result = data["text"], 0
    for letter in set(text):
        left, right = text.find(letter), text.rfind(letter)
        if left < right:
            result += len(set(text[left + 1:right]))
    return result


def solve_minimum_number_of_swaps_to_make_the_string_balanced(data):
    balance = minimum = 0
    for bracket in data["brackets"]:
        balance += 1 if bracket == "[" else -1
        minimum = min(minimum, balance)
    return (-minimum + 1) // 2


def solve_number_of_pairs_of_interchangeable_rectangles(data):
    counts, pairs = Counter(), 0
    for width, height in data["rectangles"]:
        divisor = gcd(width, height)
        ratio = (width // divisor, height // divisor)
        pairs += counts[ratio]
        counts[ratio] += 1
    return pairs


def solve_maximum_product_of_the_length_of_two_palindromic_subsequences(data):
    text = data["text"]
    size = 1 << len(text)
    best = [0] * size
    for mask in range(1, size):
        subsequence = "".join(letter for index, letter in enumerate(text) if mask & (1 << index))
        if subsequence == subsequence[::-1]:
            best[mask] = len(subsequence)
        for index in range(len(text)):
            if mask & (1 << index):
                best[mask] = max(best[mask], best[mask ^ (1 << index)])
    return max((best[mask] * best[(size - 1) ^ mask] for mask in range(size)), default=0)


def solve_grid_game(data):
    top, bottom = data["grid"]
    remaining, prefix, best = sum(top), 0, None
    for index, value in enumerate(top):
        remaining -= value
        score = max(remaining, prefix)
        best = score if best is None else min(best, score)
        prefix += bottom[index]
    return best


def solve_find_all_anagrams_in_a_string(data):
    text, pattern = data["text"], data["pattern"]
    need, missing, result = Counter(pattern), len(pattern), []
    for right, letter in enumerate(text):
        if need[letter] > 0:
            missing -= 1
        need[letter] -= 1
        if right >= len(pattern):
            previous = text[right - len(pattern)]
            need[previous] += 1
            if need[previous] > 0:
                missing += 1
        if right >= len(pattern) - 1 and missing == 0:
            result.append(right - len(pattern) + 1)
    return result
