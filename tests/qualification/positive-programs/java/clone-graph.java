import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
Map<String,Object> out=new LinkedHashMap<>();out.put("start",d.get("start"));List<Object> nodes=new ArrayList<>();out.put("nodes",nodes);if(d.get("start")==null)return out;Map<Long,Map<String,Object>> source=new HashMap<>();for(Object raw:list(d.get("nodes")))source.put(num(obj(raw).get("id")),obj(raw));Set<Long> seen=new TreeSet<>();List<Long> q=new ArrayList<>();long start=num(d.get("start"));seen.add(start);q.add(start);for(int i=0;i<q.size();i++)for(long next:arr(source.get(q.get(i)).get("neighbors")))if(seen.add(next))q.add(next);for(long id:seen){Map<String,Object> s=source.get(id);nodes.add(Map.of("id",id,"value",s.get("value"),"neighbors",new ArrayList<>(list(s.get("neighbors")))));}return out;
    }
}
