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
long[]a=arr(d.get("a")),b=arr(d.get("b"));if(a.length>b.length){long[]t=a;a=b;b=t;}int left=(a.length+b.length+1)/2,lo=0,hi=a.length;while(lo<=hi){int i=(lo+hi)/2,j=left-i;long al=i==0?Long.MIN_VALUE:a[i-1],ar=i==a.length?Long.MAX_VALUE:a[i],bl=j==0?Long.MIN_VALUE:b[j-1],br=j==b.length?Long.MAX_VALUE:b[j];if(al<=br&&bl<=ar)return (a.length+b.length)%2==1?Math.max(al,bl):(Math.max(al,bl)+Math.min(ar,br))/2.0;if(al>br)hi=i-1;else lo=i+1;}throw new IllegalArgumentException("INVALID_SORTED_INPUT");
    }
}
