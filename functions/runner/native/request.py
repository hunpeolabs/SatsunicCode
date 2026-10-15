"""Native PUBLIC input validation only; never executes source or authenticates a verdict."""
import hashlib
import json
import re

class NativeRequestFailure(Exception):
    pass

def unique(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise NativeRequestFailure('INVALID_NATIVE_INPUT')
        result[key] = value
    return result

def invalid_number(_):
    raise NativeRequestFailure('INVALID_NATIVE_INPUT')

def canonical(value):
    return json.dumps(value, ensure_ascii=False, allow_nan=False, separators=(',', ':')).encode('utf-8', 'strict')

def decode_public_request(raw, programs):
    if type(raw) is not bytes or not 1 <= len(raw) <= 200000 or type(programs) is not list or len(programs) != 90:
        raise NativeRequestFailure('INVALID_NATIVE_INPUT')
    try:
        data = json.loads(raw.decode('utf-8', 'strict'), object_pairs_hook=unique, parse_constant=invalid_number)
        fields = {'format','requestId','language','source','sourceHash','programHash','program'}
        if type(data) is not dict or set(data) != fields or data['format'] != 'feedcode-native-public-input-v1':
            raise NativeRequestFailure('INVALID_NATIVE_INPUT')
        if data['language'] not in ('javascript','typescript') or type(data['source']) is not str:
            raise NativeRequestFailure('INVALID_NATIVE_INPUT')
        source = data['source'].encode('utf-8','strict')
        if not 1 <= len(source) <= 100000 or type(data['requestId']) is not str or not re.fullmatch(r'[a-fA-F0-9]{8}(?:-[a-fA-F0-9]{4}){3}-[a-fA-F0-9]{12}',data['requestId']):
            raise NativeRequestFailure('INVALID_NATIVE_INPUT')
        for name in ('sourceHash','programHash'):
            if type(data[name]) is not str or not re.fullmatch(r'[a-f0-9]{64}',data[name]):
                raise NativeRequestFailure('INVALID_NATIVE_INPUT')
        program = data['program']
        if type(program) is not dict or 'witness' in program or 'expected' in program:
            raise NativeRequestFailure('INVALID_NATIVE_INPUT')
        found = [p for p in programs if p.get('caseId') == program.get('caseId')]
        # Exact typed comparison: False/0 and1/1.0 must not compare equal as Python values.
        if len(found) != 1 or json.dumps(found[0],sort_keys=True,ensure_ascii=False,separators=(',',':')) != json.dumps(program,sort_keys=True,ensure_ascii=False,separators=(',',':')):
            raise NativeRequestFailure('UNREGISTERED_NATIVE_PROGRAM')
        if hashlib.sha256(source).hexdigest() != data['sourceHash'] or hashlib.sha256(canonical(program)).hexdigest() != data['programHash']:
            raise NativeRequestFailure('INVALID_NATIVE_INPUT')
        return data
    except (ValueError,UnicodeError,RecursionError,TypeError,KeyError) as error:
        raise NativeRequestFailure('INVALID_NATIVE_INPUT') from error

def decode_private_request(raw, programs):
    """Input-only private cases. The image owns driver source; expected observations never enter."""
    if type(raw) is not bytes or not 1 <= len(raw) <= 2097152 or type(programs) is not list or len(programs) != 30:
        raise NativeRequestFailure('INVALID_NATIVE_INPUT')
    try:
        data=json.loads(raw.decode('utf-8','strict'),object_pairs_hook=unique,parse_constant=invalid_number)
        fields={'format','requestId','language','source','sourceHash','binding','programHash','cases'}
        if type(data) is not dict or set(data)!=fields or data['format']!='feedcode-native-private-input-v1':
            raise NativeRequestFailure('INVALID_NATIVE_INPUT')
        if data['language'] not in ('javascript','typescript') or type(data['source']) is not str:
            raise NativeRequestFailure('INVALID_NATIVE_INPUT')
        source=data['source'].encode('utf-8','strict')
        if not 1<=len(source)<=100000 or type(data['requestId']) is not str or not re.fullmatch(r'[a-fA-F0-9]{8}(?:-[a-fA-F0-9]{4}){3}-[a-fA-F0-9]{12}',data['requestId']):
            raise NativeRequestFailure('INVALID_NATIVE_INPUT')
        found=[p for p in programs if p['binding']==data['binding'] and p['programHash']==data['programHash']]
        if len(found)!=1 or hashlib.sha256(source).hexdigest()!=data['sourceHash']:
            raise NativeRequestFailure('UNREGISTERED_NATIVE_PROGRAM')
        if hashlib.sha256(found[0]['driverFactory'].encode('utf-8')).hexdigest()!=data['programHash']:
            raise NativeRequestFailure('UNREGISTERED_NATIVE_PROGRAM')
        cases=data['cases']
        if type(cases) is not list or not 1<=len(cases)<=256:
            raise NativeRequestFailure('INVALID_NATIVE_INPUT')
        nodes=0
        for i,row in enumerate(cases):
            if type(row) is not dict or set(row)!={'caseId','scenario'} or row['caseId']!=f'case-{i+1:04d}':
                raise NativeRequestFailure('INVALID_NATIVE_INPUT')
            stack=[(row['scenario'],0)]
            while stack:
                value,depth=stack.pop();nodes+=1
                if nodes>65536 or depth>32:raise NativeRequestFailure('INVALID_NATIVE_INPUT')
                if type(value) is dict:
                    for key,child in value.items():
                        if type(key) is not str or len(key)>256:raise NativeRequestFailure('INVALID_NATIVE_INPUT')
                        stack.append((child,depth+1))
                elif type(value) is list:
                    if len(value)>256:raise NativeRequestFailure('INVALID_NATIVE_INPUT')
                    stack.extend((child,depth+1) for child in value)
                elif type(value) is str:
                    if len(value)>65536:raise NativeRequestFailure('INVALID_NATIVE_INPUT')
                    value.encode('utf-8','strict')
                elif type(value) is int:
                    if abs(value)>9007199254740991:raise NativeRequestFailure('INVALID_NATIVE_INPUT')
                elif value is not None and type(value) is not bool:
                    raise NativeRequestFailure('INVALID_NATIVE_INPUT')
        return {**data,'program':found[0]}
    except (ValueError,UnicodeError,RecursionError,TypeError,KeyError) as error:
        raise NativeRequestFailure('INVALID_NATIVE_INPUT') from error
