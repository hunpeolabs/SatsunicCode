"""Array/string/stateful algorithm implementations for arrays-c."""

from collections import Counter, defaultdict
from functools import cmp_to_key


def solve_find_the_index_of_the_first_occurrence_in_a_string(data):
    return data["text"].find(data["needle"])


def solve_wiggle_sort(data):
    values = data["values"][:]
    for index in range(1, len(values)):
        if index % 2 and values[index - 1] > values[index] or not index % 2 and values[index - 1] < values[index]:
            values[index - 1], values[index] = values[index], values[index - 1]
    return values


def solve_largest_number(data):
    def compare(left, right):
        return -1 if left + right > right + left else 1 if left + right < right + left else 0
    result = "".join(sorted(map(str, data["values"]), key=cmp_to_key(compare)))
    return "0" if result.startswith("0") else result


def solve_continuous_subarray_sum(data):
    first, total, divisor = {0: -1}, 0, abs(data["k"])
    for index, value in enumerate(data["values"]):
        total += value
        remainder = total % divisor if divisor else total
        if remainder in first:
            if index - first[remainder] >= 2:
                return True
        else:
            first[remainder] = index
    return False


def solve_push_dominoes(data):
    dominoes = list("L" + data["dominoes"] + "R")
    left = 0
    for right in range(1, len(dominoes)):
        if dominoes[right] == ".":
            continue
        if dominoes[left] == dominoes[right]:
            for index in range(left + 1, right):
                dominoes[index] = dominoes[left]
        elif dominoes[left] == "R" and dominoes[right] == "L":
            a, b = left + 1, right - 1
            while a < b:
                dominoes[a], dominoes[b] = "R", "L"
                a, b = a + 1, b - 1
        left = right
    return "".join(dominoes[1:-1])


def solve_repeated_dna_sequences(data):
    dna, seen, repeated = data["dna"], set(), set()
    for index in range(len(dna) - 9):
        sequence = dna[index:index + 10]
        if sequence in seen:
            repeated.add(sequence)
        seen.add(sequence)
    return sorted(repeated)


def solve_insert_delete_getrandom_o1(data):
    values, indices, output = [], {}, []
    for operation in data["operations"]:
        if operation["op"] == "random":
            output.append(values[int(operation["draw"] * len(values))] if values else None)
            continue
        value = operation["value"]
        if operation["op"] == "insert":
            if value in indices:
                output.append(False)
            else:
                indices[value] = len(values)
                values.append(value)
                output.append(True)
        elif value not in indices:
            output.append(False)
        else:
            index = indices[value]
            tail = values[-1]
            values[index], indices[tail] = tail, index
            values.pop()
            del indices[value]
            output.append(True)
    return output


def solve_check_if_a_string_contains_all_binary_codes_of_size_k(data):
    bits, width = data["bits"], data["k"]
    count = 1 << width
    if len(bits) - width + 1 < count:
        return False
    seen, mask = set(), 0
    for index, bit in enumerate(bits):
        mask = ((mask << 1) | int(bit)) & (count - 1)
        if index >= width - 1:
            seen.add(mask)
    return len(seen) == count


def solve_range_sum_query_2d_immutable(data):
    matrix = data["matrix"]
    rows, columns = len(matrix), len(matrix[0]) if matrix else 0
    prefix = [[0] * (columns + 1) for _ in range(rows + 1)]
    for row in range(rows):
        for column in range(columns):
            prefix[row + 1][column + 1] = matrix[row][column] + prefix[row][column + 1] + prefix[row + 1][column] - prefix[row][column]
    return [prefix[c + 1][d + 1] - prefix[a][d + 1] - prefix[c + 1][b] + prefix[a][b] for a, b, c, d in data["queries"]]


def solve_non_decreasing_array(data):
    values, repairs = data["values"][:], 0
    for index in range(1, len(values)):
        if values[index - 1] <= values[index]:
            continue
        repairs += 1
        if repairs > 1:
            return False
        if index < 2 or values[index - 2] <= values[index]:
            values[index - 1] = values[index]
        else:
            values[index] = values[index - 1]
    return True


def solve_first_missing_positive(data):
    positive = set(data["values"])
    missing = 1
    while missing in positive:
        missing += 1
    return missing


def solve_sign_of_the_product_of_an_array(data):
    result = 1
    for value in data["values"]:
        if value == 0:
            return 0
        if value < 0:
            result = -result
    return result


def solve_find_the_difference_of_two_arrays(data):
    left, right = set(data["a"]), set(data["b"])
    return [sorted(left - right), sorted(right - left)]


def solve_design_parking_system(data):
    capacity = data["capacity"]
    remaining = [capacity["big"], capacity["medium"], capacity["small"]]
    result = []
    for size in data["cars"]:
        index = size - 1
        if remaining[index] == 0:
            result.append(False)
        else:
            remaining[index] -= 1
            result.append(True)
    return result


def solve_number_of_zero_filled_subarrays(data):
    run = total = 0
    for value in data["values"]:
        run = run + 1 if value == 0 else 0
        total += run
    return total


def solve_optimal_partition_of_string(data):
    seen, count = set(), 0
    for letter in data["text"]:
        if not seen or letter in seen:
            count += 1
            seen.clear()
        seen.add(letter)
    return count


def solve_design_underground_system(data):
    active, routes, result = {}, {}, []
    for operation in data["operations"]:
        if operation["op"] == "checkIn":
            active[operation["id"]] = (operation["station"], operation["time"])
            result.append(None)
        elif operation["op"] == "checkOut":
            station, start = active.pop(operation["id"])
            route = (station, operation["station"])
            previous = routes.get(route, {"totalTime": 0, "tripCount": 0})
            routes[route] = {"totalTime": previous["totalTime"] + operation["time"] - start, "tripCount": previous["tripCount"] + 1}
            result.append(None)
        else:
            route = routes.get((operation["from"], operation["to"]))
            result.append(dict(route) if route else None)
    return result


def solve_minimum_penalty_for_a_shop(data):
    customers = data["customers"]
    penalty = best = customers.count("Y")
    hour = 0
    for index, customer in enumerate(customers):
        penalty += 1 if customer == "N" else -1
        if penalty < best:
            best, hour = penalty, index + 1
    return hour


def solve_text_justification(data):
    words, width, result = data["words"], data["width"], []
    start = 0
    while start < len(words):
        end, letters = start + 1, len(words[start])
        while end < len(words) and letters + len(words[end]) + end - start <= width:
            letters += len(words[end])
            end += 1
        count = end - start
        if end == len(words) or count == 1:
            line = " ".join(words[start:end]).ljust(width)
        else:
            gap, extra = divmod(width - letters, count - 1)
            line = words[start]
            for index in range(1, count):
                line += " " * (gap + (1 if index <= extra else 0)) + words[start + index]
        result.append(line)
        start = end
    return result


def solve_naming_a_company(data):
    groups = defaultdict(set)
    for idea in data["ideas"]:
        groups[idea[0]].add(idea[1:])
    prefixes, count = list(groups), 0
    for index, left in enumerate(prefixes):
        for right in prefixes[index + 1:]:
            common = len(groups[left] & groups[right])
            count += 2 * (len(groups[left]) - common) * (len(groups[right]) - common)
    return count
