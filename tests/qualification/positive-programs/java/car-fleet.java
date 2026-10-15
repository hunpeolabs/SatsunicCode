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
List<Object>a=new ArrayList<>(list(d.get("cars")));a.sort((x,y)->Long.compare(num(obj(y).get("position")),num(obj(x).get("position"))));long target=num(d.get("target")),distance=0,speed=1;int fleets=0;for(Object raw:a){Map<String,Object>c=obj(raw);long dist=target-num(c.get("position")),v=num(c.get("speed"));if(fleets==0||dist*speed>distance*v){fleets++;distance=dist;speed=v;}}return fleets;
    }
}
