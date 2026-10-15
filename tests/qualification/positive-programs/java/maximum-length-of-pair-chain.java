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
List<long[]> a=new ArrayList<>();for(Object raw:list(d.get("pairs")))a.add(arr(raw));a.sort((x,y)->x[1]==y[1]?Long.compare(x[0],y[0]):Long.compare(x[1],y[1]));long end=Long.MIN_VALUE;int count=0;for(long[] pair:a)if(pair[0]>end){count++;end=pair[1];}return count;
    }
}
