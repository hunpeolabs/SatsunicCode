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
long[] a=arr(d.get("values"));int[] count=new int[a.length];Arrays.fill(count,1);for(int i=1;i<a.length;i++)if(a[i]>a[i-1])count[i]=count[i-1]+1;for(int i=a.length-2;i>=0;i--)if(a[i]>a[i+1])count[i]=Math.max(count[i],count[i+1]+1);long total=0;for(int x:count)total+=x;return total;
    }
}
