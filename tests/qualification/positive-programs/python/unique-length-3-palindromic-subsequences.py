"""unique-length-3-palindromic-subsequences dsa-035-v1; algorithmic Python json-solve-v1."""
def solve_unique_length_3_palindromic_subsequences(data):
    text, result = (data['text'], 0)
    for letter in set(text):
        left, right = (text.find(letter), text.rfind(letter))
        if left < right:
            result += len(set(text[left + 1:right]))
    return result

def solve(data):
    return solve_unique_length_3_palindromic_subsequences(data)
