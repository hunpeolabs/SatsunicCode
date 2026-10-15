"""maximum-number-of-vowels-in-a-substring-of-given-length dsa-087-v1; algorithmic Python json-solve-v1."""
def solve_maximum_number_of_vowels_in_a_substring_of_given_length(data):
    text, k = (data['text'], data['k'])
    count = best = 0
    for i, char in enumerate(text):
        count += char in 'aeiou'
        if i >= k:
            count -= text[i - k] in 'aeiou'
        if i >= k - 1:
            best = max(best, count)
    return best

def solve(data):
    return solve_maximum_number_of_vowels_in_a_substring_of_given_length(data)
