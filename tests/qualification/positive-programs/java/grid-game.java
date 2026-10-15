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
List<Object>g=list(d.get("grid"));long[]a=arr(g.get(0)),b=arr(g.get(1));long top=0,bottom=0,result=Long.MAX_VALUE;for(long x:a)top+=x;for(int i=0;i<a.length;i++){top-=a[i];result=Math.min(result,Math.max(top,bottom));bottom+=b[i];}return result;
    }
}
