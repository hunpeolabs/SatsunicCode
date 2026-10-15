"""palindromic-substrings dsa-305-v1; algorithmic Python json-solve-v1."""
def solve_palindromic_substrings(data):
    text, count = (data['text'], 0)
    for center in range(len(text)):
        for offset in (0, 1):
            left, right = (center, center + offset)
            while left >= 0 and right < len(text) and (text[left] == text[right]):
                count += 1
                left -= 1
                right += 1
    return count

def solve(data):
    return solve_palindromic_substrings(data)
