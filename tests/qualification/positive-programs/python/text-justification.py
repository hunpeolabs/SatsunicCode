"""text-justification dsa-059-v1; algorithmic Python json-solve-v1."""
def solve_text_justification(data):
    words, width, result = (data['words'], data['width'], [])
    start = 0
    while start < len(words):
        end, letters = (start + 1, len(words[start]))
        while end < len(words) and letters + len(words[end]) + end - start <= width:
            letters += len(words[end])
            end += 1
        count = end - start
        if end == len(words) or count == 1:
            line = ' '.join(words[start:end]).ljust(width)
        else:
            gap, extra = divmod(width - letters, count - 1)
            line = words[start]
            for index in range(1, count):
                line += ' ' * (gap + (1 if index <= extra else 0)) + words[start + index]
        result.append(line)
        start = end
    return result

def solve(data):
    return solve_text_justification(data)
