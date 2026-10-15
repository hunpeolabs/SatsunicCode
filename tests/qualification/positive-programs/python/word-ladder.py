"""word-ladder dsa-288-v1; algorithmic Python json-solve-v1."""
def solve_word_ladder(data):
    if data['begin'] == data['end']:
        return 1
    remaining = set(data['words'])
    if data['end'] not in remaining:
        return 0
    remaining.discard(data['begin'])
    queue = [(data['begin'], 1)]
    for word, length in queue:
        for position in range(len(word)):
            for char in 'abcdefghijklmnopqrstuvwxyz':
                child = word[:position] + char + word[position + 1:]
                if child in remaining:
                    if child == data['end']:
                        return length + 1
                    remaining.remove(child)
                    queue.append((child, length + 1))
    return 0

def solve(data):
    return solve_word_ladder(data)
