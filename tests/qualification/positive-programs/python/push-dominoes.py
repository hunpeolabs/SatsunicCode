"""push-dominoes dsa-045-v1; algorithmic Python json-solve-v1."""
def solve_push_dominoes(data):
    dominoes = list('L' + data['dominoes'] + 'R')
    left = 0
    for right in range(1, len(dominoes)):
        if dominoes[right] == '.':
            continue
        if dominoes[left] == dominoes[right]:
            for index in range(left + 1, right):
                dominoes[index] = dominoes[left]
        elif dominoes[left] == 'R' and dominoes[right] == 'L':
            a, b = (left + 1, right - 1)
            while a < b:
                dominoes[a], dominoes[b] = ('R', 'L')
                a, b = (a + 1, b - 1)
        left = right
    return ''.join(dominoes[1:-1])

def solve(data):
    return solve_push_dominoes(data)
