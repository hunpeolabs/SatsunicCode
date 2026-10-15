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
int cap=(int)num(d.get("capacity"));LinkedHashMap<Long,Long>m=new LinkedHashMap<>(16,0.75f,true);List<Object>out=new ArrayList<>();for(Object raw:list(d.get("operations"))){Map<String,Object>o=obj(raw);long key=num(o.get("key"));if(str(o.get("op")).equals("get"))out.add(m.getOrDefault(key,-1L));else{if(cap>0){m.put(key,num(o.get("value")));if(m.size()>cap)m.remove(m.keySet().iterator().next());}out.add(null);}}return out;
    }
}
