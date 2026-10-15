"""stone-game-iii dsa-329-v2; algorithmic Python json-solve-v1."""
def solve_stone_game_iii(data):
    a = data['values']
    dp = [0] * (len(a) + 1)
    for i in range(len(a) - 1, -1, -1):
        dp[i] = max((sum(a[i:i + count]) - dp[i + count] for count in range(1, min(3, len(a) - i) + 1)))
    return 'Alice' if dp[0] > 0 else 'Bob' if dp[0] < 0 else 'Tie'

def solve(data):
    return solve_stone_game_iii(data)
