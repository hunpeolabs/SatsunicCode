"""Assemble standalone, input-driven Java algorithms. No expected answers here."""
import json, pathlib, hashlib
ROOT=pathlib.Path(__file__).resolve().parents[4]
OUT=pathlib.Path(__file__).resolve().parent
HELPERS='''import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
BODY
    }
}
'''
programs = {}
for path in sorted(OUT.glob('bodies-*.json')):
    batch = json.loads(path.read_text())
    duplicates = programs.keys() & batch.keys()
    if duplicates:
        raise ValueError(f'Duplicate algorithm bodies: {sorted(duplicates)}')
    programs.update(batch)
catalog = ROOT / 'content/original/dsa/public-index.generated.json'
entries = [entry for entry in json.loads(catalog.read_text())['entries']
           if entry['interface'] == 'json-solve-v1' and 'java' in entry['languages']]
unknown = programs.keys() - {entry['slug'] for entry in entries}
if unknown:
    raise ValueError(f'Algorithm bodies absent from current Java catalog: {sorted(unknown)}')
rows = []
for entry in entries:
    row = {key: entry[key] for key in
           ['slug', 'revision', 'interface', 'hashFormat', 'publicArtifactHash', 'chunk']}
    row['language'] = 'java'
    if entry['slug'] in programs:
        path = OUT / (entry['slug'] + '.java')
        spec = programs[entry['slug']]
        body = spec if isinstance(spec, str) else spec['body']
        source = HELPERS.replace('BODY', body)
        if isinstance(spec, dict):
            source = source.replace('    public static Object solve',
                                    spec.get('helpers', '') + '\n    public static Object solve')
        path.write_text(source)
        row.update(source=str(path.relative_to(ROOT)),
                   sourceSha256=hashlib.sha256(path.read_bytes()).hexdigest(),
                   status='IMPLEMENTED_NOT_QUALIFIED')
    else:
        row['status'] = 'MISSING'
    rows.append(row)
manifest = {
    'scope': 'JAVA_JSON_POSITIVE_ALGORITHMS_LOCAL_PREPARATION',
    'catalogSha256': hashlib.sha256(catalog.read_bytes()).hexdigest(),
    'total': len(rows), 'implemented': len(programs), 'entries': rows,
}
(OUT / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
print('Java programs', len(programs), 'of', len(rows))
