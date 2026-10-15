"""restore-ip-addresses dsa-242-v1; algorithmic Python json-solve-v1."""
def solve_restore_ip_addresses(data):
    digits, result, parts = (data['digits'], [], [])

    def visit(start):
        remaining = 4 - len(parts)
        if not remaining <= len(digits) - start <= 3 * remaining:
            return
        if not remaining:
            result.append('.'.join(parts))
            return
        for size in range(1, 4):
            piece = digits[start:start + size]
            if len(piece) != size or (size > 1 and piece[0] == '0') or int(piece) > 255:
                continue
            parts.append(piece)
            visit(start + size)
            parts.pop()
    visit(0)
    return result

def solve(data):
    return solve_restore_ip_addresses(data)
