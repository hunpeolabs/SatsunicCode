"""word-pattern dsa-021-v1; algorithmic Python json-solve-v1."""
def solve_word_pattern(data):
    pattern, words = (data['pattern'], data['words'])
    if len(pattern) != len(words):
        return False
    forward, backward = ({}, {})
    for letter, word in zip(pattern, words):
        if letter in forward and forward[letter] != word or (word in backward and backward[word] != letter):
            return False
        forward[letter], backward[word] = (word, letter)
    return True

def solve(data):
    return solve_word_pattern(data)
