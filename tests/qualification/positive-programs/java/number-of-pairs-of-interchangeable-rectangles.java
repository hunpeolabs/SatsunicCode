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
Map<String,Long>counts=new HashMap<>();long out=0;for(Object o:list(d.get("rectangles"))){long[]r=arr(o);long a=r[0],b=r[1];while(b!=0){long t=a%b;a=b;b=t;}String k=(r[0]/a)+"/"+(r[1]/a);long n=counts.getOrDefault(k,0L);out+=n;counts.put(k,n+1);}return out;
    }
}
