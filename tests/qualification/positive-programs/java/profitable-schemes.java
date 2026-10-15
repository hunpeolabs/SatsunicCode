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
int workers=(int)num(d.get("workers")),min=(int)num(d.get("minProfit"));long[] groups=arr(d.get("groups")),profits=arr(d.get("profits"));long[][] dp=new long[workers+1][min+1];dp[0][0]=1;long mod=1000000007L;for(int i=0;i<groups.length;i++){long[][] next=new long[workers+1][];for(int u=0;u<=workers;u++)next[u]=dp[u].clone();for(int u=0;u+groups[i]<=workers;u++)for(int profit=0;profit<=min;profit++){int cap=(int)Math.min(min,profit+profits[i]),nu=u+(int)groups[i];next[nu][cap]=(next[nu][cap]+dp[u][profit])%mod;}dp=next;}long answer=0;for(long[] row:dp)answer=(answer+row[min])%mod;return answer;
    }
}
