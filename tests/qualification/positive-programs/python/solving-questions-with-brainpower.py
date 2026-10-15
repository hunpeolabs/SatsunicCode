"""solving-questions-with-brainpower dsa-325-v1; algorithmic Python json-solve-v1."""
def solve_solving_questions_with_brainpower(data):
    questions = data['questions']
    dp = [0] * (len(questions) + 1)
    for i in range(len(questions) - 1, -1, -1):
        points, skip = questions[i]
        dp[i] = max(dp[i + 1], points + (dp[i + skip + 1] if i + skip + 1 < len(dp) else 0))
    return dp[0]

def solve(data):
    return solve_solving_questions_with_brainpower(data)
