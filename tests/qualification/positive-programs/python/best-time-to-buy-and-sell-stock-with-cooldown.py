"""best-time-to-buy-and-sell-stock-with-cooldown dsa-339-v1; algorithmic Python json-solve-v1."""
def solve_best_time_to_buy_and_sell_stock_with_cooldown(data):
    hold, sold, rest = (float('-inf'), float('-inf'), 0)
    for price in data['prices']:
        hold, sold, rest = (max(hold, rest - price), hold + price, max(rest, sold))
    return max(rest, sold)

def solve(data):
    return solve_best_time_to_buy_and_sell_stock_with_cooldown(data)
