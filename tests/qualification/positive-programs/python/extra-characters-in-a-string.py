"""extra-characters-in-a-string dsa-213-v1; algorithmic Python json-solve-v1."""
def trie_insert(root, word):
    node = root
    for char in word:
        node = node.setdefault(char, {})
    node[''] = word

def solve_extra_characters_in_a_string(data):
    root, text = ({}, data['text'])
    for word in data['dictionary']:
        trie_insert(root, word)
    dp = [0] * (len(text) + 1)
    for i in range(len(text) - 1, -1, -1):
        dp[i] = 1 + dp[i + 1]
        node = root
        for j in range(i, len(text)):
            if text[j] not in node:
                break
            node = node[text[j]]
            if '' in node:
                dp[i] = min(dp[i], dp[j + 1])
    return dp[0]

def solve(data):
    return solve_extra_characters_in_a_string(data)
