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
int lo=(int)num(d.get("low")),hi=(int)num(d.get("high")),zero=(int)num(d.get("zero")),one=(int)num(d.get("one"));long mod=1000000007L;long[] dp=new long[hi+1];dp[0]=1;long answer=lo==0?1:0;for(int len=1;len<=hi;len++){if(len>=zero)dp[len]+=dp[len-zero];if(len>=one)dp[len]+=dp[len-one];dp[len]%=mod;if(len>=lo)answer=(answer+dp[len])%mod;}return answer;
    }
}
