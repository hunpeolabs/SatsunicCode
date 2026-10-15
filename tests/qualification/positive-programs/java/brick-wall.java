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
Map<Long,Integer>m=new HashMap<>();int best=0;List<Object>w=list(d.get("wall"));for(Object row:w){long sum=0;long[]a=arr(row);for(int i=0;i+1<a.length;i++){sum+=a[i];int n=m.getOrDefault(sum,0)+1;m.put(sum,n);best=Math.max(best,n);}}return w.size()-best;
    }
}
