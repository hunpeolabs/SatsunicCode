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
long[] coins=arr(d.get("coins"));int amount=(int)num(d.get("amount"));int[] dp=new int[amount+1];Arrays.fill(dp,amount+1);dp[0]=0;for(int s=1;s<=amount;s++)for(long coin:coins)if(coin<=s)dp[s]=Math.min(dp[s],dp[s-(int)coin]+1);return dp[amount]>amount?-1:dp[amount];
    }
}
