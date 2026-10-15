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
long[] scores=arr(d.get("scores")),ages=arr(d.get("ages"));Integer[] order=new Integer[scores.length];for(int i=0;i<order.length;i++)order[i]=i;Arrays.sort(order,(i,j)->ages[i]==ages[j]?Long.compare(scores[i],scores[j]):Long.compare(ages[i],ages[j]));long[] dp=new long[order.length];long best=0;for(int i=0;i<order.length;i++){dp[i]=scores[order[i]];for(int j=0;j<i;j++)if(scores[order[j]]<=scores[order[i]])dp[i]=Math.max(dp[i],dp[j]+scores[order[i]]);best=Math.max(best,dp[i]);}return best;
    }
}
