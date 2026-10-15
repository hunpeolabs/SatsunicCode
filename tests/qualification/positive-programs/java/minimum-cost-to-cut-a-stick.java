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
long[] cuts=arr(d.get("cuts"));int n=cuts.length+2;long[] points=new long[n];System.arraycopy(cuts,0,points,1,cuts.length);points[n-1]=num(d.get("length"));Arrays.sort(points);long[][] dp=new long[n][n];for(int width=2;width<n;width++)for(int l=0;l+width<n;l++){int r=l+width;long best=Long.MAX_VALUE;for(int first=l+1;first<r;first++)best=Math.min(best,dp[l][first]+dp[first][r]);dp[l][r]=points[r]-points[l]+best;}return dp[0][n-1];
    }
}
