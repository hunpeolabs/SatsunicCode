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
String s=str(d.get("source")),t=str(d.get("target"));java.math.BigInteger[] dp=new java.math.BigInteger[t.length()+1];Arrays.fill(dp,bi(0));dp[0]=bi(1);for(char c:s.toCharArray())for(int j=t.length();j>=1;j--)if(c==t.charAt(j-1))dp[j]=dp[j].add(dp[j-1]);return dp[t.length()].toString();
    }
}
