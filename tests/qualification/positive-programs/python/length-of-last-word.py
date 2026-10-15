"""length-of-last-word dsa-006-v1; algorithmic Python json-solve-v1."""
def solve_length_of_last_word(data):
    words = data['text'].split()
    return len(words[-1]) if words else 0

def solve(data):
    return solve_length_of_last_word(data)
