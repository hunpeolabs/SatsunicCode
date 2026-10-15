"""stone-game dsa-343-v1; algorithmic Python json-solve-v1."""
def solve_stone_game(data):
    piles = data['piles']
    if not piles:
        return False
    dp = [[0] * len(piles) for _ in piles]
    for i in range(len(piles) - 1, -1, -1):
        dp[i][i] = piles[i]
        for j in range(i + 1, len(piles)):
            dp[i][j] = max(piles[i] - dp[i + 1][j], piles[j] - dp[i][j - 1])
    return dp[0][-1] > 0

def solve(data):
    return solve_stone_game(data)
