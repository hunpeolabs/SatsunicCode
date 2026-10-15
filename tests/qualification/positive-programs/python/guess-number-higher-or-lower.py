"""guess-number-higher-or-lower dsa-115-v1; algorithmic Python json-solve-v1."""
def solve_guess_number_higher_or_lower(data):
    low, high, secret, trace = (1, data['n'], data['secret'], [])
    while low <= high:
        guess = (low + high) // 2
        reply = 0 if guess == secret else -1 if secret < guess else 1
        trace.append({'guess': guess, 'reply': reply})
        if reply == 0:
            break
        if reply < 0:
            high = guess - 1
        else:
            low = guess + 1
    return trace

def solve(data):
    return solve_guess_number_higher_or_lower(data)
