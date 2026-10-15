import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static java.math.BigInteger bi(long x){return java.math.BigInteger.valueOf(x);}
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
int target=(int)num(d.get("target"));long[] a=arr(d.get("numbers"));java.math.BigInteger[] dp=new java.math.BigInteger[target+1];Arrays.fill(dp,bi(0));dp[0]=bi(1);for(int s=1;s<=target;s++)for(long x:a)if(x<=s)dp[s]=dp[s].add(dp[s-(int)x]);return dp[target].toString();
    }
}
