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
long[] a=arr(d.get("piles")),suffix=new long[a.length+1];for(int i=a.length-1;i>=0;i--)suffix[i]=suffix[i+1]+a[i];Map<String,Long> memo=new HashMap<>();class DP{long gain(int i,int m){if(i>=a.length)return 0;if(a.length-i<=2*m)return suffix[i];String key=i+","+m;if(memo.containsKey(key))return memo.get(key);long best=0;for(int x=1;x<=2*m;x++)best=Math.max(best,suffix[i]-gain(i+x,Math.max(m,x)));memo.put(key,best);return best;}}return new DP().gain(0,1);
    }
}
