"""minimum-penalty-for-a-shop dsa-058-v1; algorithmic Python json-solve-v1."""
def solve_minimum_penalty_for_a_shop(data):
    customers = data['customers']
    penalty = best = customers.count('Y')
    hour = 0
    for index, customer in enumerate(customers):
        penalty += 1 if customer == 'N' else -1
        if penalty < best:
            best, hour = (penalty, index + 1)
    return hour

def solve(data):
    return solve_minimum_penalty_for_a_shop(data)
