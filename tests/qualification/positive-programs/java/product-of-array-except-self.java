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
long[] a=arr(d.get("values")),out=new long[a.length];int zeros=0;long product=1;for(long x:a)if(x==0)zeros++;if(zeros>1)return boxed(out);for(long x:a)if(x!=0)product*=x;for(int i=0;i<a.length;i++)out[i]=zeros==1?(a[i]==0?product:0):product/a[i];return boxed(out);
    }
}
