"""concatenated-words dsa-330-v1; algorithmic Python json-solve-v1."""
def word_parts(text, words):
    dictionary = set(words)
    dp = [-1] * (len(text) + 1)
    dp[0] = 0
    for end in range(1, len(text) + 1):
        for start in range(end):
            if dp[start] >= 0 and text[start:end] in dictionary:
                dp[end] = max(dp[end], dp[start] + 1)
    return dp[-1]

def solve_concatenated_words(data):
    return [word for word in data['words'] if word_parts(word, data['words']) >= 2]

def solve(data):
    return solve_concatenated_words(data)
