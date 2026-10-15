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
long[] a=arr(d.get("values"));long maxEnd=a[0],minEnd=a[0],max=a[0],min=a[0],total=a[0];for(int i=1;i<a.length;i++){maxEnd=Math.max(a[i],maxEnd+a[i]);minEnd=Math.min(a[i],minEnd+a[i]);max=Math.max(max,maxEnd);min=Math.min(min,minEnd);total+=a[i];}return min==total?max:Math.max(max,total-min);
    }
}
