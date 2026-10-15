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
Map<Long,Long> memo=new HashMap<>();memo.put(0L,0L);memo.put(1L,1L);class DP{long go(long n){Long old=memo.get(n);if(old!=null)return old;long x=1+Math.min(n%2+go(n/2),n%3+go(n/3));memo.put(n,x);return x;}}return new DP().go(num(d.get("n")));
    }
}
