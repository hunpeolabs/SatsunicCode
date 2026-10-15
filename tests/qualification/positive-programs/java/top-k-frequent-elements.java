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
Map<Long,Integer>c=new HashMap<>();for(long v:arr(d.get("values")))c.put(v,c.getOrDefault(v,0)+1);List<Long>a=new ArrayList<>(c.keySet());a.sort((x,y)->{int z=Integer.compare(c.get(y),c.get(x));return z!=0?z:Long.compare(x,y);});return new ArrayList<>(a.subList(0,(int)num(d.get("k"))));
    }
}
