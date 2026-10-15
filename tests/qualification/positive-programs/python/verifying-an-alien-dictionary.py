"""verifying-an-alien-dictionary dsa-252-v1; algorithmic Python json-solve-v1."""
def solve_verifying_an_alien_dictionary(data):
    rank = {c: i for i, c in enumerate(data['order'])}
    words = [tuple((rank[c] for c in word)) for word in data['words']]
    return all((words[i - 1] <= words[i] for i in range(1, len(words))))

def solve(data):
    return solve_verifying_an_alien_dictionary(data)
