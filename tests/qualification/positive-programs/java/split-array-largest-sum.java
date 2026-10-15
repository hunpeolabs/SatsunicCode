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
long[]a=arr(d.get("values"));long lo=0,hi=0;for(long v:a){lo=Math.max(lo,v);hi+=v;}long groups=num(d.get("parts"));while(lo<hi){long m=(lo+hi)/2,sum=0;int used=1;for(long v:a){if(sum+v>m){used++;sum=0;}sum+=v;}if(used<=groups)hi=m;else lo=m+1;}return lo;
    }
}
