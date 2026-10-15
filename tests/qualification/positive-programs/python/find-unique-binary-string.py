"""find-unique-binary-string dsa-246-v1; algorithmic Python json-solve-v1."""
def solve_find_unique_binary_string(data):
    return ''.join(('1' if word[i] == '0' else '0' for i, word in enumerate(data['words'])))

def solve(data):
    return solve_find_unique_binary_string(data)
