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
List<Object> rows=list(d.get("triangle"));if(rows.isEmpty())return 0;long[] dp=arr(rows.get(rows.size()-1));for(int r=rows.size()-2;r>=0;r--){long[] a=arr(rows.get(r));for(int c=0;c<a.length;c++)dp[c]=a[c]+Math.min(dp[c],dp[c+1]);}return dp[0];
    }
}
