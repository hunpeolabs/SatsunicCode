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
Map<String,Object>c=obj(d.get("capacity"));long[]left={num(c.get("big")),num(c.get("medium")),num(c.get("small"))};List<Boolean>out=new ArrayList<>();for(long car:arr(d.get("cars"))){int i=(int)car-1;out.add(left[i]>0);if(left[i]>0)left[i]--;}return out;
    }
}
