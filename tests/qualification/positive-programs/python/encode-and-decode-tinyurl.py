"""encode-and-decode-tinyurl dsa-031-v1; algorithmic Python json-solve-v1."""
def _base36(value):
    digits = '0123456789abcdefghijklmnopqrstuvwxyz'
    result = ''
    while value:
        value, digit = divmod(value, 36)
        result = digits[digit] + result
    return result or '0'

def solve_encode_and_decode_tinyurl(data):
    urls, codes, result = ({}, {}, [])
    for operation in data['operations']:
        if operation['op'] == 'decode':
            result.append(codes.get(operation['code']))
        else:
            url = operation['url']
            if url not in urls:
                code = 'u/' + _base36(len(urls) + 1)
                urls[url], codes[code] = (code, url)
            result.append(urls[url])
    return result

def solve(data):
    return solve_encode_and_decode_tinyurl(data)
