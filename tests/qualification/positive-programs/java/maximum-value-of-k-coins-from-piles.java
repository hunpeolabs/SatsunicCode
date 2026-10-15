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
int k=(int)num(d.get("k"));long neg=Long.MIN_VALUE/4;long[] dp=new long[k+1];Arrays.fill(dp,neg);dp[0]=0;for(Object raw:list(d.get("piles"))){long[] pile=arr(raw),prefix=new long[pile.length+1];for(int i=0;i<pile.length;i++)prefix[i+1]=prefix[i]+pile[i];long[] next=new long[k+1];Arrays.fill(next,neg);for(int used=0;used<=k;used++)if(dp[used]!=neg)for(int take=0;take<prefix.length&&used+take<=k;take++)next[used+take]=Math.max(next[used+take],dp[used]+prefix[take]);dp=next;}return dp[k];
    }
}
