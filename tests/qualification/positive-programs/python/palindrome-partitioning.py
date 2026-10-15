"""palindrome-partitioning dsa-241-v1; algorithmic Python json-solve-v1."""
def solve_palindrome_partitioning(data):
    text, result, path = (data['text'], [], [])

    def visit(start):
        if start == len(text):
            result.append(path[:])
        for end in range(start + 1, len(text) + 1):
            piece = text[start:end]
            if piece == piece[::-1]:
                path.append(piece)
                visit(end)
                path.pop()
    visit(0)
    return result

def solve(data):
    return solve_palindrome_partitioning(data)
