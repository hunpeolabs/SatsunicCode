"""longest-substring-without-repeating-characters dsa-082-v1; algorithmic Python json-solve-v1."""
def solve_longest_substring_without_repeating_characters(data):
    last = {}
    left = best = 0
    for i, char in enumerate(data['text']):
        left = max(left, last.get(char, -1) + 1)
        last[char] = i
        best = max(best, i - left + 1)
    return best

def solve(data):
    return solve_longest_substring_without_repeating_characters(data)
