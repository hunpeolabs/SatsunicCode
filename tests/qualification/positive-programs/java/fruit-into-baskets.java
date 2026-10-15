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
long[]a=arr(d.get("fruits"));Map<Long,Integer>c=new HashMap<>();int l=0,best=0;for(int r=0;r<a.length;r++){c.put(a[r],c.getOrDefault(a[r],0)+1);while(c.size()>2){long v=a[l++];int n=c.get(v)-1;if(n==0)c.remove(v);else c.put(v,n);}best=Math.max(best,r-l+1);}return best;
    }
}
