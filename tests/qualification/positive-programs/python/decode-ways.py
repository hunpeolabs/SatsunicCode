"""decode-ways dsa-306-v1; algorithmic Python json-solve-v1."""
def solve_decode_ways(data):
    digits, two, one = (data['digits'], 1, int(data['digits'][0] != '0'))
    for i in range(1, len(digits)):
        following = one if digits[i] != '0' else 0
        if 10 <= int(digits[i - 1:i + 1]) <= 26:
            following += two
        two, one = (one, following)
    return str(one)

def solve(data):
    return solve_decode_ways(data)
