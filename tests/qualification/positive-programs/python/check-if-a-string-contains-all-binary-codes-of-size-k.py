"""check-if-a-string-contains-all-binary-codes-of-size-k dsa-048-v1; algorithmic Python json-solve-v1."""
def solve_check_if_a_string_contains_all_binary_codes_of_size_k(data):
    bits, width = (data['bits'], data['k'])
    count = 1 << width
    if len(bits) - width + 1 < count:
        return False
    seen, mask = (set(), 0)
    for index, bit in enumerate(bits):
        mask = (mask << 1 | int(bit)) & count - 1
        if index >= width - 1:
            seen.add(mask)
    return len(seen) == count

def solve(data):
    return solve_check_if_a_string_contains_all_binary_codes_of_size_k(data)
