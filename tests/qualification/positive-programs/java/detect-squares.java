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
Map<String,Long> counts=new HashMap<>();Map<String,long[]> points=new HashMap<>();List<Object> out=new ArrayList<>();for(Object raw:list(d.get("operations"))){Map<String,Object> o=obj(raw);long[] p=arr(o.get("point"));long x=p[0],y=p[1];String key=x+","+y;if(str(o.get("op")).equals("add")){counts.merge(key,1L,Long::sum);points.put(key,p);out.add(null);}else{long total=0;for(var e:points.entrySet()){long px=e.getValue()[0],py=e.getValue()[1];if(px!=x&&Math.abs(px-x)==Math.abs(py-y))total+=counts.get(e.getKey())*counts.getOrDefault(x+","+py,0L)*counts.getOrDefault(px+","+y,0L);}out.add(total);}}return out;
    }
}
