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
long[] a=arr(d.get("values"));boolean[] dp=new boolean[a.length+1];dp[0]=true;for(int n=2;n<=a.length;n++){if(a[n-1]==a[n-2]&&dp[n-2])dp[n]=true;if(n>=3&&dp[n-3]&&(a[n-1]==a[n-2]&&a[n-2]==a[n-3]||a[n-3]+1==a[n-2]&&a[n-2]+1==a[n-1]))dp[n]=true;}return dp[a.length];
    }
}
