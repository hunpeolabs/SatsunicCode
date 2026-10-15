"""best-time-to-buy-and-sell-stock-ii dsa-033-v1; algorithmic Python json-solve-v1."""
def solve_best_time_to_buy_and_sell_stock_ii(data):
    prices = data['prices']
    return sum((max(0, right - left) for left, right in zip(prices, prices[1:])))

def solve(data):
    return solve_best_time_to_buy_and_sell_stock_ii(data)
