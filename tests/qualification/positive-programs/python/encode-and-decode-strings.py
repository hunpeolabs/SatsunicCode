"""encode-and-decode-strings dsa-028-v1; algorithmic Python json-solve-v1."""
def solve_encode_and_decode_strings(data):
    if data['mode'] == 'encode':
        return ''.join((str(len(value)) + ':' + value for value in data['data']))
    text, index, total, result = (data['data'], 0, 0, [])
    while index < len(text):
        start = index
        while index < len(text) and '0' <= text[index] <= '9':
            index += 1
        digits = text[start:index]
        if not digits or (len(digits) > 1 and digits[0] == '0') or index == len(text) or (text[index] != ':'):
            return None
        length = int(digits)
        index += 1
        if length > 800 or index + length > len(text):
            return None
        result.append(text[index:index + length])
        index += length
        total += length
        if len(result) > 20 or total > 800:
            return None
    return result

def solve(data):
    return solve_encode_and_decode_strings(data)
