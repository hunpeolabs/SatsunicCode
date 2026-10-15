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
List<Object> qs=list(d.get("questions"));long[] dp=new long[qs.size()+1];for(int i=qs.size()-1;i>=0;i--){long[] q=arr(qs.get(i));long next=i+q[1]+1;dp[i]=Math.max(dp[i+1],q[0]+(next<dp.length?dp[(int)next]:0));}return dp[0];
    }
}
