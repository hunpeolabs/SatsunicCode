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
PriorityQueue<Long> q=new PriorityQueue<>(Comparator.reverseOrder());long low=Long.MAX_VALUE,best=Long.MAX_VALUE;for(long x:arr(d.get("values"))){if(x%2!=0)x*=2;q.add(x);low=Math.min(low,x);}while(!q.isEmpty()){long x=q.remove();best=Math.min(best,x-low);if(x%2!=0)break;x/=2;low=Math.min(low,x);q.add(x);}return best;
    }
}
