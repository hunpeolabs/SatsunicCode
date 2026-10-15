"""longest-palindromic-substring dsa-304-v1; algorithmic Python json-solve-v1."""
def solve_longest_palindromic_substring(data):
    text, best = (data['text'], '')
    for center in range(len(text)):
        for offset in (0, 1):
            left, right = (center, center + offset)
            while left >= 0 and right < len(text) and (text[left] == text[right]):
                if right - left + 1 > len(best):
                    best = text[left:right + 1]
                left -= 1
                right += 1
    return best

def solve(data):
    return solve_longest_palindromic_substring(data)
