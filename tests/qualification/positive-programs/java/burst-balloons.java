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
long[] values=arr(d.get("values"));int n=values.length+2;long[] a=new long[n];a[0]=a[n-1]=1;System.arraycopy(values,0,a,1,values.length);long[][] dp=new long[n][n];for(int width=2;width<n;width++)for(int l=0;l+width<n;l++){int r=l+width;for(int last=l+1;last<r;last++)dp[l][r]=Math.max(dp[l][r],dp[l][last]+dp[last][r]+a[l]*a[last]*a[r]);}return dp[0][n-1];
    }
}
