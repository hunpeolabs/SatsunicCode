"""n-queens-ii dsa-250-v1; algorithmic Python json-solve-v1."""
def queen_solutions(n, boards):
    all_bits, count, path, result = ((1 << n) - 1, 0, [], [])

    def visit(columns, left, right):
        nonlocal count
        if columns == all_bits:
            count += 1
            if boards:
                result.append(['.' * c + 'Q' + '.' * (n - c - 1) for c in path])
            return
        choices = all_bits & ~(columns | left | right)
        while choices:
            bit = choices & -choices
            choices -= bit
            path.append(bit.bit_length() - 1)
            visit(columns | bit, (left | bit) << 1, (right | bit) >> 1)
            path.pop()
    visit(0, 0, 0)
    return result if boards else count

def solve_n_queens_ii(data):
    return queen_solutions(data['n'], False)

def solve(data):
    return solve_n_queens_ii(data)
