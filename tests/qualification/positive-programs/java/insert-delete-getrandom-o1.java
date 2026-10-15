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
List<Long>a=new ArrayList<>();Map<Long,Integer>pos=new HashMap<>();List<Object>out=new ArrayList<>();for(Object raw:list(d.get("operations"))){Map<String,Object>o=obj(raw);String op=str(o.get("op"));if(op.equals("random")){out.add(a.isEmpty()?null:a.get((int)(((Number)o.get("draw")).doubleValue()*a.size())));continue;}long v=num(o.get("value"));Integer at=pos.get(v);if(op.equals("insert")){out.add(at==null);if(at==null){pos.put(v,a.size());a.add(v);}}else{out.add(at!=null);if(at!=null){long last=a.get(a.size()-1);a.set(at,last);pos.put(last,at);a.remove(a.size()-1);pos.remove(v);}}}return out;
    }
}
