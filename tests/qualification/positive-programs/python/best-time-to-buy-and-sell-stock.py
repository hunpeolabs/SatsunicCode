"""best-time-to-buy-and-sell-stock dsa-079-v1; algorithmic Python json-solve-v1."""
def solve_best_time_to_buy_and_sell_stock(data):
    low, best = (float('inf'), 0)
    for price in data['prices']:
        best, low = (max(best, price - low), min(low, price))
    return best

def solve(data):
    return solve_best_time_to_buy_and_sell_stock(data)
