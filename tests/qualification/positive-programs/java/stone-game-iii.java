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
long[] a=arr(d.get("values")),diff=new long[a.length+1];for(int i=a.length-1;i>=0;i--){long best=Long.MIN_VALUE,sum=0;for(int take=1;take<=3&&i+take<=a.length;take++){sum+=a[i+take-1];best=Math.max(best,sum-diff[i+take]);}diff[i]=best;}return diff[0]>0?"Alice":diff[0]<0?"Bob":"Tie";
    }
}
