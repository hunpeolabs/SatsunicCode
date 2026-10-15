"""best-team-with-no-conflicts dsa-328-v1; algorithmic Python json-solve-v1."""
def solve_best_team_with_no_conflicts(data):
    players = sorted(zip(data['ages'], data['scores']))
    dp = [score for age, score in players]
    for i, (age, score) in enumerate(players):
        for j in range(i):
            if players[j][1] <= score:
                dp[i] = max(dp[i], dp[j] + score)
    return max(dp, default=0)

def solve(data):
    return solve_best_team_with_no_conflicts(data)
